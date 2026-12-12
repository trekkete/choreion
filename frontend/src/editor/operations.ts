// Editing operations: each returns a Command (undoable) that keeps movements continuous (D17).
import type { Athlete, ChoreographyDoc, PieceDoc, Position, ProjectDocument } from '../api/types'
import { samePoint, translatePath, resample, type Point } from '../domain/geometry'
import { paceFor, positionsFor } from '../domain/rules'
import {
  buildTracks,
  nextTrack,
  positionAt,
  previousTrack,
  startBeat,
  type Track,
} from '../domain/timeline'
import {
  movementKey,
  movementOf,
  type Change,
  type Command,
  type MovementValue,
} from './editorStore'

/** Where the editor is working: a choreography of a piece, on the effective document. */
export interface EditContext {
  doc: ProjectDocument
  piece: PieceDoc
  pieceIndex: number
  choreography: ChoreographyDoc
  tracks: Map<string, Track[]>
}

export function editContext(
  doc: ProjectDocument,
  pieceId: string,
  choreographyId: string,
): EditContext | null {
  const pieces = [...doc.pieces].sort((a, b) => a.sortOrder - b.sortOrder)
  const pieceIndex = pieces.findIndex((p) => p.id === pieceId)
  const piece = pieces[pieceIndex]
  const choreography = piece?.choreographies.find((c) => c.id === choreographyId)
  if (!piece || !choreography) return null
  return { doc, piece, pieceIndex, choreography, tracks: buildTracks(doc) }
}

export function athleteById(ctx: EditContext, id: string): Athlete | undefined {
  return ctx.doc.athletes.find((a) => a.id === id)
}

/** Number of positions a movement of the athlete needs in this choreography. */
export function positionCount(ctx: EditContext, athlete: Athlete): number {
  return positionsFor(paceFor(ctx.choreography, athlete.category), ctx.choreography.lengthSteps)
}

export interface StartInfo {
  point: Point
  /** Locked: it is the end of the previous movement and cannot be moved here. */
  locked: boolean
}

/**
 * Start position of the athlete in the choreography: the end of the previous movement (locked),
 * otherwise the current start of its movement, otherwise where the athlete stands at that time.
 */
export function startOf(ctx: EditContext, athleteId: string): StartInfo | null {
  const tracks = ctx.tracks.get(athleteId)
  const prev = previousTrack(tracks, ctx.pieceIndex, ctx.choreography)
  if (prev) return { point: prev.positions[prev.positions.length - 1], locked: true }
  const own = movementOf(ctx.doc, ctx.choreography.id, athleteId)
  if (own) return { point: own[0], locked: false }
  const at = positionAt(tracks, ctx.pieceIndex, startBeat(ctx.choreography))
  return at ? { point: at, locked: false } : null
}

/**
 * Sets (or deletes, with null) the movements of several athletes in the current choreography,
 * reconnecting the start of each athlete's following movement to the new end.
 */
export function setMovements(
  ctx: EditContext,
  entries: Array<{ athleteId: string; positions: MovementValue }>,
  label: string,
): Command {
  const changes: Change[] = []
  const touched = new Set<string>()
  const add = (key: string, before: MovementValue, after: MovementValue) => {
    if (touched.has(key)) return
    touched.add(key)
    changes.push({ key, before, after })
  }
  for (const { athleteId, positions } of entries) {
    add(
      movementKey(ctx.choreography.id, athleteId),
      movementOf(ctx.doc, ctx.choreography.id, athleteId),
      positions,
    )
  }
  for (const { athleteId, positions } of entries) {
    const tracks = ctx.tracks.get(athleteId)
    const next = nextTrack(tracks, ctx.pieceIndex, ctx.choreography)
    if (!next) continue
    let end: Position | null = null
    if (positions) {
      end = positions[positions.length - 1]
    } else {
      const prev = previousTrack(tracks, ctx.pieceIndex, ctx.choreography)
      end = prev ? prev.positions[prev.positions.length - 1] : null
    }
    if (end && !samePoint(next.positions[0], end, 1e-6)) {
      const reconnected = [
        { x: end.x, y: end.y, facing: next.positions[0].facing ?? null },
        ...next.positions.slice(1),
      ]
      add(
        movementKey(next.choreography.id, athleteId),
        next.positions,
        stripNullFacing(reconnected),
      )
    }
  }
  return { label, changes }
}

function stripNullFacing(path: Position[]): Position[] {
  return path.map((p) => (p.facing === null || p.facing === undefined ? { x: p.x, y: p.y } : p))
}

/**
 * Applies the primary athlete's path to the group: every other athlete gets the same shape
 * translated to its own start, resampled to its own number of steps.
 */
export function groupEntries(
  ctx: EditContext,
  primaryId: string,
  primaryPath: Position[],
  groupIds: string[],
): Array<{ athleteId: string; positions: Position[] }> {
  const result = [{ athleteId: primaryId, positions: primaryPath }]
  const origin = primaryPath[0]
  for (const id of groupIds) {
    if (id === primaryId) continue
    const athlete = athleteById(ctx, id)
    const start = startOf(ctx, id)
    if (!athlete || !start) continue
    const moved = translatePath(primaryPath, start.point.x - origin.x, start.point.y - origin.y)
    result.push({ athleteId: id, positions: resample(moved, positionCount(ctx, athlete)) })
  }
  return result
}

/** Fits an arbitrary path to the athlete: starts at its locked start and has the right length. */
export function fitPath(ctx: EditContext, athleteId: string, path: Position[]): Position[] | null {
  const athlete = athleteById(ctx, athleteId)
  if (!athlete || path.length === 0) return null
  const start = startOf(ctx, athleteId)
  let adjusted = path
  if (start?.locked && !samePoint(path[0], start.point, 1e-6)) {
    adjusted = translatePath(path, start.point.x - path[0].x, start.point.y - path[0].y)
  }
  return stripNullFacing(resample(adjusted, positionCount(ctx, athlete)))
}
