// Playback time: absolute fast beats inside a piece (see domain/timeline.ts).
import type { ChoreographyDoc, PieceDoc } from '../api/types'
import { orderedChoreographies, pieceSlowSteps } from '../domain/rules'
import { beatToSeconds, secondsToBeat, type TempoSource } from '../domain/tempo'
import { endBeat, startBeat } from '../domain/timeline'

export type Scope = 'piece' | 'choreography'

/**
 * Last beat of the piece: the beat of its last slow step (slow step k falls on beat 2k - 1), or the
 * end of the last choreography if it goes beyond the music.
 */
export function pieceEndBeat(piece: PieceDoc): number {
  const music = 2 * pieceSlowSteps(piece) - 1
  return Math.max(music, ...piece.choreographies.map(endBeat), 0)
}

/** Beats played for the scope: the whole piece or the selected choreography only. */
export function scopeRange(
  piece: PieceDoc,
  choreography: ChoreographyDoc | null,
  scope: Scope,
): [number, number] {
  if (scope === 'choreography' && choreography)
    return [startBeat(choreography), endBeat(choreography)]
  return [0, pieceEndBeat(piece)]
}

/** Advances the playhead by `seconds` of wall-clock time, following the tempo map (D40, D72). */
export function advance(
  beat: number,
  seconds: number,
  piece: TempoSource,
  speed: number,
  end: number,
): { beat: number; finished: boolean } {
  const next = secondsToBeat(piece, beatToSeconds(piece, beat) + seconds * speed)
  return next >= end ? { beat: end, finished: true } : { beat: next, finished: false }
}

/** Choreography running at `beat` (with its 1-based number), or null during a pause. */
export function choreographyAt(
  piece: PieceDoc,
  beat: number,
): { choreography: ChoreographyDoc; number: number } | null {
  const ordered = orderedChoreographies(piece)
  for (let i = ordered.length - 1; i >= 0; i--) {
    const c = ordered[i]
    if (startBeat(c) <= beat && beat <= endBeat(c)) return { choreography: c, number: i + 1 }
  }
  return null
}

/** Slow step of the piece reached at `beat` (slow step k falls on beat 2k - 1); 0 before the first. */
export function slowStepAt(beat: number): number {
  return beat < 1 ? 0 : Math.floor((beat + 1) / 2)
}

export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds - m * 60
  return `${m}:${s.toFixed(1).padStart(4, '0')}`
}
