import type { QueryClient } from '@tanstack/react-query'
import { contentApi } from '../api/endpoints'
import type { ProjectDocument } from '../api/types'
import {
  effectiveDocument,
  parseKey,
  useEditor,
  type MovementKey,
  type MovementValue,
} from './editorStore'

let inFlight: Promise<void> | null = null

/**
 * Sends the pending movement changes to the server, deletions first (they can free a time slot
 * for another movement). On success the cached document is patched instead of refetched; values
 * refused by the server are dropped and `onError` is called.
 */
export async function flushPending(
  projectId: string,
  queryClient: QueryClient,
  onError: (error: unknown) => void,
): Promise<void> {
  while (inFlight) await inFlight
  const { pending, dirty } = useEditor.getState()
  if (dirty.length === 0) return
  const sent: Record<MovementKey, MovementValue> = {}
  for (const key of dirty) sent[key] = pending[key] ?? null

  const run = async () => {
    const byChoreography = new Map<string, MovementKey[]>()
    for (const key of dirty) {
      const { choreographyId } = parseKey(key)
      byChoreography.set(choreographyId, [...(byChoreography.get(choreographyId) ?? []), key])
    }
    const deletions = dirty.filter((k) => sent[k] === null)
    const upserts = dirty.filter((k) => sent[k] !== null)
    const done: Record<MovementKey, MovementValue> = {}
    const failed: MovementKey[] = []
    for (const key of deletions) {
      const { choreographyId, athleteId } = parseKey(key)
      try {
        await contentApi.deleteMovement(projectId, choreographyId, athleteId)
        done[key] = null
      } catch (error) {
        failed.push(key)
        onError(error)
      }
    }
    for (const [choreographyId, keys] of byChoreography) {
      const toSend = keys.filter((k) => upserts.includes(k))
      if (toSend.length === 0) continue
      try {
        await contentApi.putMovements(
          projectId,
          choreographyId,
          toSend.map((k) => ({ athleteId: parseKey(k).athleteId, positions: sent[k]! })),
        )
        for (const k of toSend) done[k] = sent[k]
      } catch (error) {
        failed.push(...toSend)
        onError(error)
      }
    }
    queryClient.setQueryData<ProjectDocument>(['document', projectId], (doc) =>
      doc ? effectiveDocument(doc, done) : doc,
    )
    useEditor.getState().confirm(done)
    if (failed.length > 0) useEditor.getState().discard(failed)
  }

  inFlight = run().finally(() => {
    inFlight = null
  })
  await inFlight
}
