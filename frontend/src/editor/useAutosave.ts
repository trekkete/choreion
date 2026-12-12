import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from '../app/errors'
import { notify } from '../components/notifyStore'
import { flushPending } from './autosave'
import { useEditor } from './editorStore'

export const AUTOSAVE_DELAY_MS = 700

/**
 * Saves movement changes shortly after the last edit while `enabled` (edit mode with the lock),
 * and returns a function that saves immediately (before leaving edit mode).
 */
export function useAutosave(projectId: string, enabled: boolean): () => Promise<void> {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const dirty = useEditor((s) => s.dirty)

  const flush = useCallback(
    () => flushPending(projectId, queryClient, (error) => notify(errorMessage(t, error), 'error')),
    [projectId, queryClient, t],
  )

  useEffect(() => {
    if (!enabled || dirty.length === 0) return
    const timer = window.setTimeout(() => void flush(), AUTOSAVE_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [enabled, dirty, flush])

  // Warn before closing the page with unsaved changes.
  useEffect(() => {
    if (dirty.length === 0) return
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty.length])

  return flush
}
