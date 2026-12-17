// Drafts (#108): what athletes skip and what is new for them.
import type { PieceDoc } from '../api/types'

/** First published piece after `index` (wrapping to the ones before), or null. */
export function nextPublished(pieces: PieceDoc[], index: number): PieceDoc | null {
  for (let i = index + 1; i < pieces.length; i++) if (!pieces[i].inProgress) return pieces[i]
  for (let i = index - 1; i >= 0; i--) if (!pieces[i].inProgress) return pieces[i]
  return null
}

/** What was published after `since`: piece names, and "piece · choreography" names. */
export function publishedSince(pieces: PieceDoc[], since: string): string[] {
  const out: string[] = []
  for (const p of pieces) {
    if (p.inProgress) continue
    if (p.publishedAt && p.publishedAt > since) {
      out.push(p.name)
      continue
    }
    for (const c of p.choreographies)
      if (c.publishedAt && c.publishedAt > since) out.push(`${p.name} · ${c.name}`)
  }
  return out
}
