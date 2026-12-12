// Beat ↔ seconds conversion with tempo changes (D72); mirrors backend TempoMap.java.
// Beats are timeline beats: 0 = start position, slow step k on beat 2k − 1. Negative beats (the
// "stacco" before the start position) run at the piece BPM.
import type { TempoChange } from '../api/types'

export interface TempoSource {
  bpm: number
  tempoChanges?: TempoChange[]
}

function changesOf(piece: TempoSource): TempoChange[] {
  return piece.tempoChanges ?? []
}

/** BPM in force at `beat`. */
export function bpmAt(piece: TempoSource, beat: number): number {
  let bpm = piece.bpm
  for (const change of changesOf(piece)) {
    if (change.beat > beat) break
    bpm = change.bpm
  }
  return bpm
}

/** Seconds from timeline beat 0 to `beat`. */
export function beatToSeconds(piece: TempoSource, beat: number): number {
  if (beat <= 0) return (beat * 60) / piece.bpm
  let total = 0
  let from = 0
  let bpm = piece.bpm
  for (const change of changesOf(piece)) {
    if (change.beat >= beat) break
    total += ((change.beat - from) * 60) / bpm
    from = change.beat
    bpm = change.bpm
  }
  return total + ((beat - from) * 60) / bpm
}

/** Inverse of {@link beatToSeconds}. */
export function secondsToBeat(piece: TempoSource, seconds: number): number {
  if (seconds <= 0) return (seconds * piece.bpm) / 60
  let elapsed = 0
  let from = 0
  let bpm = piece.bpm
  for (const change of changesOf(piece)) {
    const segment = ((change.beat - from) * 60) / bpm
    if (elapsed + segment >= seconds) break
    elapsed += segment
    from = change.beat
    bpm = change.bpm
  }
  return from + ((seconds - elapsed) * bpm) / 60
}

/** Wall-clock duration of a choreography: from its start position to its last step. */
export function choreographySeconds(
  piece: TempoSource,
  choreography: { startStep: number; lengthSteps: number },
): number {
  const start = 2 * choreography.startStep - 2
  const end = start + 2 * choreography.lengthSteps - 1
  return beatToSeconds(piece, end) - beatToSeconds(piece, start)
}

/** "175 BPM", or "175→80 BPM" for a piece with tempo changes (initial → final). */
export function bpmLabel(piece: TempoSource): string {
  const changes = changesOf(piece)
  return changes.length ? `${piece.bpm}→${changes[changes.length - 1].bpm} BPM` : `${piece.bpm} BPM`
}
