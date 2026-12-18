// Domain rules shared with the backend (see CLAUDE.md, decisions D35, D36, D40).
import { beatToSeconds, type TempoSource } from './tempo'
import type {
  AthleteCategory,
  ChoreographyDoc,
  MeritClass,
  Pace,
  PieceDoc,
  PieceSection,
} from '../api/types'

/** Steps an athlete takes in a choreography of `slowSteps` slow steps: N slow = 2N - 1 fast. */
export function stepsFor(pace: Pace, slowSteps: number): number {
  return pace === 'SLOW' ? slowSteps : 2 * slowSteps - 1
}

/** Positions of a movement: start position + one per step. */
export function positionsFor(pace: Pace, slowSteps: number): number {
  return stepsFor(pace, slowSteps) + 1
}

export function paceFor(choreography: ChoreographyDoc, category: AthleteCategory): Pace {
  switch (category) {
    case 'WIND':
      return choreography.windPace
    case 'PERCUSSION':
      return choreography.percussionPace
    case 'FLAG_BEARER':
      return choreography.flagBearerPace
  }
}

/** Default paces (D16): drums fast; winds slow when they play, fast in percussion-only pieces. */
export function defaultPaces(section: PieceSection): {
  windPace: Pace
  percussionPace: Pace
  flagBearerPace: Pace
} {
  return {
    windPace: section === 'PERCUSSION' ? 'FAST' : 'SLOW',
    percussionPace: 'FAST',
    flagBearerPace: 'FAST',
  }
}

/** Merit class by duration (Rev. 34/2026; AA abolished). Null below 6 s (piece not valid). */
export function meritClassOf(durationSeconds: number): MeritClass | null {
  if (durationSeconds < 6) return null
  if (durationSeconds < 9) return 'E'
  if (durationSeconds < 12) return 'D'
  if (durationSeconds < 15.5) return 'C'
  if (durationSeconds < 21.5) return 'B'
  return 'A'
}

/**
 * Duration of a piece in seconds, derived from its slow steps and tempo (D69, D72): the time of
 * 2 × slow steps beats, i.e. slow steps × 120 / BPM at constant tempo (rounded like the backend).
 */
export function pieceDurationSeconds(piece: { lengthSteps: number } & TempoSource): number {
  return Math.round(beatToSeconds(piece, 2 * piece.lengthSteps) * 100) / 100
}

export function effectiveMeritClass(piece: PieceDoc): MeritClass | null {
  return piece.meritClassOverride ?? meritClassOf(pieceDurationSeconds(piece))
}

/** Choreographies ordered by start step: the index + 1 is the "progressivo". */
export function orderedChoreographies(piece: PieceDoc): ChoreographyDoc[] {
  return [...piece.choreographies].sort(
    (a, b) => a.startStep - b.startStep || a.name.localeCompare(b.name),
  )
}

export function endStep(choreography: { startStep: number; lengthSteps: number }): number {
  return choreography.startStep + choreography.lengthSteps - 1
}

/** Length of the piece in slow steps (set by the editor, D69). */
export function pieceSlowSteps(piece: { lengthSteps: number }): number {
  return Math.max(1, piece.lengthSteps)
}

/** Slow steps from `startStep` (included) to the end of the piece; 0 if it starts after the end. */
export function stepsToPieceEnd(piece: { lengthSteps: number }, startStep: number): number {
  return Math.max(0, pieceSlowSteps(piece) - startStep + 1)
}

/** First slow step after the last choreography of the piece: default start for a new one. */
export function nextFreeStep(piece: PieceDoc): number {
  return piece.choreographies.reduce((max, c) => Math.max(max, endStep(c) + 1), 1)
}

/** Whether athletes of the category appear in the piece (D37: hidden flag bearers). */
export function isVisibleIn(category: AthleteCategory, piece: PieceDoc): boolean {
  return category !== 'FLAG_BEARER' || piece.flagBearersInvolved
}

/** A piece with something not published yet: a draft itself or a draft choreography (#108). */
export function hasDrafts(piece: PieceDoc): boolean {
  return !!piece.draft || piece.choreographies.some((c) => c.draft)
}

/** For athletes: the piece is still in progress and is skipped (#108). */
export function isInProgress(piece: PieceDoc): boolean {
  return !!piece.inProgress
}
