// Time model (D35/D36/D40). Inside a piece time is counted in fast beats ("battiti"). A
// choreography starting at slow step S with N slow steps holds its start position at beat 2S - 2
// and ends at beat 2S - 2 + (2N - 1). Slow step k falls on fast step 2k - 1.
import type {
  AthleteCategory,
  ChoreographyDoc,
  Pace,
  Position,
  ProjectDocument,
} from '../api/types'
import { headingOf, lerp } from './geometry'
import { paceFor } from './rules'

export function startBeat(c: { startStep: number }): number {
  return 2 * c.startStep - 2
}

export function beatCount(c: { lengthSteps: number }): number {
  return 2 * c.lengthSteps - 1
}

export function endBeat(c: { startStep: number; lengthSteps: number }): number {
  return startBeat(c) + beatCount(c)
}

/** Fractional index in the positions array after `localBeat` beats of the choreography. */
export function pathIndexAt(pace: Pace, localBeat: number): number {
  if (pace === 'FAST') return localBeat
  return localBeat <= 1 ? localBeat : (localBeat + 1) / 2
}

/** Beat (local to the choreography) at which an athlete of the given pace reaches position `index`. */
export function beatOfIndex(pace: Pace, index: number): number {
  if (pace === 'FAST' || index <= 1) return index
  return 2 * index - 1
}

/** Position along a path at a fractional index; `smooth` false = jumps from step to step. */
export function positionOnPath(positions: Position[], index: number, smooth = true): Position {
  const clamped = Math.max(0, Math.min(index, positions.length - 1))
  // Step by step ("a scatti"): the athlete jumps to a step when its beat is reached.
  const i = Math.floor(clamped + 1e-9)
  if (!smooth || i >= positions.length - 1) return positions[Math.min(i, positions.length - 1)]
  const t = clamped - i
  const p = lerp(positions[i], positions[i + 1], t)
  return { x: p.x, y: p.y, facing: positions[i + 1].facing ?? null }
}

/** One movement placed on the global timeline. */
export interface Track {
  athleteId: string
  pieceIndex: number
  pieceId: string
  choreography: ChoreographyDoc
  pace: Pace
  start: number
  end: number
  positions: Position[]
}

/** Movements of every athlete, ordered globally by piece order then time (D17 continuity). */
export function buildTracks(doc: ProjectDocument): Map<string, Track[]> {
  const category = new Map<string, AthleteCategory>(doc.athletes.map((a) => [a.id, a.category]))
  const tracks = new Map<string, Track[]>()
  const pieces = [...doc.pieces].sort((a, b) => a.sortOrder - b.sortOrder)
  pieces.forEach((piece, pieceIndex) => {
    // A piece in progress for athletes (#108): everyone stands where the piece really ends.
    for (const c of piece.carry ?? []) {
      if (!category.get(c.athleteId)) continue
      const list = tracks.get(c.athleteId) ?? []
      list.push({
        athleteId: c.athleteId,
        pieceIndex,
        pieceId: piece.id,
        choreography: {
          id: `carry-${piece.id}`,
          name: '',
          startStep: 1,
          lengthSteps: 1,
          windPace: 'FAST',
          percussionPace: 'FAST',
          flagBearerPace: 'FAST',
          movements: [],
        },
        pace: 'FAST',
        start: 0,
        end: 0,
        positions: [c.position],
      })
      tracks.set(c.athleteId, list)
    }
    for (const choreography of piece.choreographies) {
      for (const movement of choreography.movements) {
        const cat = category.get(movement.athleteId)
        if (!cat) continue
        const list = tracks.get(movement.athleteId) ?? []
        list.push({
          athleteId: movement.athleteId,
          pieceIndex,
          pieceId: piece.id,
          choreography,
          pace: paceFor(choreography, cat),
          start: startBeat(choreography),
          end: endBeat(choreography),
          positions: movement.positions,
        })
        tracks.set(movement.athleteId, list)
      }
    }
  })
  for (const list of tracks.values())
    list.sort((a, b) => a.pieceIndex - b.pieceIndex || a.start - b.start)
  return tracks
}

function before(t: Track, pieceIndex: number, beat: number): boolean {
  return t.pieceIndex < pieceIndex || (t.pieceIndex === pieceIndex && t.end <= beat)
}

/**
 * Where an athlete is at `beat` of the piece `pieceIndex`: on the movement running at that time,
 * otherwise at the end of the last movement before it, otherwise at the start of the first
 * movement (initial formation). Null if the athlete has never been placed.
 */
export function positionAt(
  tracks: Track[] | undefined,
  pieceIndex: number,
  beat: number,
  smooth = true,
): Position | null {
  if (!tracks || tracks.length === 0) return null
  let last: Track | null = null
  for (const t of tracks) {
    if (t.pieceIndex === pieceIndex && t.start <= beat && beat <= t.end) {
      return positionOnPath(t.positions, pathIndexAt(t.pace, beat - t.start), smooth)
    }
    if (before(t, pieceIndex, beat)) last = t
  }
  if (last) return last.positions[last.positions.length - 1]
  return tracks[0].positions[0]
}

/** Movement of the athlete that ends right before the given choreography starts (or null). */
export function previousTrack(
  tracks: Track[] | undefined,
  pieceIndex: number,
  choreography: ChoreographyDoc,
): Track | null {
  if (!tracks) return null
  let last: Track | null = null
  for (const t of tracks) {
    if (t.choreography.id === choreography.id) continue
    if (before(t, pieceIndex, startBeat(choreography))) last = t
  }
  return last
}

/** Movement of the athlete that starts after the given choreography (or null). */
export function nextTrack(
  tracks: Track[] | undefined,
  pieceIndex: number,
  choreography: ChoreographyDoc,
): Track | null {
  if (!tracks) return null
  const end = endBeat(choreography)
  return (
    tracks.find(
      (t) =>
        t.choreography.id !== choreography.id &&
        (t.pieceIndex > pieceIndex || (t.pieceIndex === pieceIndex && t.start >= end)),
    ) ?? null
  )
}

/** Facing within a track up to fractional index `index`, or null if not determined there. */
function facingInTrack(t: Track, index: number): number | null {
  for (let j = Math.min(Math.ceil(index), t.positions.length - 1); j >= 0; j--) {
    const explicit = t.positions[j].facing
    if (explicit !== undefined && explicit !== null) return explicit
    if (j > 0) {
      const a = t.positions[j - 1]
      const b = t.positions[j]
      if (Math.hypot(b.x - a.x, b.y - a.y) > 1e-6) return headingOf(b.x - a.x, b.y - a.y)
    }
  }
  return null
}

/**
 * Orientation of an athlete (D21): the explicit facing of the last step reached, otherwise the
 * direction of travel; standing still keeps the last orientation. Defaults to facing the jury.
 */
export function facingAt(tracks: Track[] | undefined, pieceIndex: number, beat: number): number {
  if (!tracks || tracks.length === 0) return 0
  const relevant: Array<{ track: Track; index: number }> = []
  for (const t of tracks) {
    if (t.pieceIndex === pieceIndex && t.start <= beat && beat <= t.end) {
      relevant.push({ track: t, index: pathIndexAt(t.pace, beat - t.start) })
      break
    }
    if (before(t, pieceIndex, beat)) relevant.push({ track: t, index: t.positions.length - 1 })
  }
  for (let i = relevant.length - 1; i >= 0; i--) {
    const facing = facingInTrack(relevant[i].track, relevant[i].index)
    if (facing !== null) return facing
  }
  return 0
}
