// Editing operations: each returns a Command (undoable) that keeps movements continuous (D17).
import type { Athlete, ChoreographyDoc, PieceDoc, Position, ProjectDocument } from '../api/types'
import {
  concentrate,
  pathLength,
  samePoint,
  translatePath,
  resample,
  type Point,
} from '../domain/geometry'
import { paceFor, positionsFor } from '../domain/rules'
import {
  buildTracks,
  nextTrack,
  positionAt,
  previousTrack,
  startBeat,
  type Track,
} from '../domain/timeline'
import { planPaths, type PlanIssue, type PlanRequest } from '../domain/pathPlanner'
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

/** Natural stride for a decisive movement, per step of the pace (D74). */
export const NATURAL_STRIDE_M = { FAST: 0.65, SLOW: 1 } as const

/**
 * Position index reached after `slowStep` slow steps of the choreography (0 = start), for a movement
 * with `count` positions: slow pace has one position per slow step, fast pace one per beat (the
 * slow step k ends on beat 2k - 1).
 */
export function indexAfterSlowSteps(count: number, lengthSteps: number, slowStep: number): number {
  const s = Math.max(0, Math.min(slowStep, lengthSteps))
  if (count === lengthSteps + 1) return s
  return s === 0 ? 0 : Math.min(count - 1, 2 * s - 1)
}

/** Steps needed to cover the path at a natural stride, centred in the choreography (D74). */
export function decisiveRange(path: Position[], stride: number): { from: number; to: number } {
  const last = path.length - 1
  const steps = Math.max(1, Math.min(last, Math.ceil(pathLength(path) / stride - 1e-9)))
  const from = Math.floor((last - steps) / 2)
  return { from, to: from + steps }
}

export interface DistributeOptions {
  /** Slow steps of the choreography between which the athlete moves; null = decisive, automatic. */
  range: [number, number] | null
  /** Speed outside the range relative to the main movement (0 = still). */
  drift: number
  faceJury: boolean
}

/** Redistributes the existing movement of the athlete over the choreography (D74). */
export function distributeMovement(
  ctx: EditContext,
  athleteId: string,
  options: DistributeOptions,
): Position[] | null {
  const athlete = athleteById(ctx, athleteId)
  const path = movementOf(ctx.doc, ctx.choreography.id, athleteId)
  if (!athlete || !path) return null
  const pace = paceFor(ctx.choreography, athlete.category)
  const n = ctx.choreography.lengthSteps
  const { from, to } = options.range
    ? {
        from: indexAfterSlowSteps(path.length, n, options.range[0]),
        to: indexAfterSlowSteps(path.length, n, options.range[1]),
      }
    : decisiveRange(path, NATURAL_STRIDE_M[pace])
  const result = concentrate(path, from, to, options.drift)
  if (!options.faceJury) return stripNullFacing(result)
  const arrived = result.map((p, i) => (i >= to ? { x: p.x, y: p.y, facing: 0 } : p))
  return stripNullFacing(arrived)
}

/**
 * Arrival facing the jury (D74): the positions where the athlete has arrived (the final run of
 * positions equal to the last one, at least the last) face the jury, unless set by hand.
 */
export function faceJuryOnArrival(path: Position[]): Position[] {
  if (path.length === 0) return path
  const end = path[path.length - 1]
  let first = path.length - 1
  while (first > 0 && samePoint(path[first - 1], end, 1e-6)) first--
  return path.map((p, i) =>
    i >= first && (p.facing === undefined || p.facing === null) ? { ...p, facing: 0 } : p,
  )
}

/** Applies the arrival facing to every entry when enabled in the editor. */
export function withArrivalFacing<T extends { positions: Position[] }>(
  entries: T[],
  enabled: boolean,
): T[] {
  return enabled
    ? entries.map((e) => ({ ...e, positions: faceJuryOnArrival(e.positions) }))
    : entries
}

export type DistributePreset = 'all' | 'start' | 'middle' | 'end'

/** Ranges (in slow steps) of the presets for a choreography of `n` slow steps. */
export function presetRange(preset: DistributePreset, n: number): [number, number] {
  const part = Math.max(1, Math.round(n / 2))
  switch (preset) {
    case 'all':
      return [0, n]
    case 'start':
      return [0, part]
    case 'end':
      return [n - part, n]
    case 'middle': {
      const from = Math.floor((n - part) / 2)
      return [from, from + part]
    }
  }
}

// ---------------------------------------------------------------- path suggester (#102)

export interface PlanItem {
  athleteId: string
  start: Point
  end: Point
}

/**
 * Regulation-aware paths (domain/pathPlanner) for the given athletes of the current choreography,
 * avoiding also the athletes that keep their own movement (`visibleIds` minus the planned ones).
 */
export function planMovements(
  ctx: EditContext,
  items: PlanItem[],
  visibleIds: string[],
): { entries: Array<{ athleteId: string; positions: Position[] }>; issues: PlanIssue[] } {
  const planned = new Set(items.map((i) => i.athleteId))
  const requests: PlanRequest[] = []
  for (const item of items) {
    const athlete = athleteById(ctx, item.athleteId)
    if (!athlete) continue
    requests.push({
      ...item,
      pace: paceFor(ctx.choreography, athlete.category),
      count: positionCount(ctx, athlete),
    })
  }
  const first = startBeat(ctx.choreography)
  const beats = 2 * ctx.choreography.lengthSteps - 1
  const others: Point[][] = []
  for (const id of visibleIds) {
    if (planned.has(id)) continue
    const tracks = ctx.tracks.get(id)
    const timeline: Point[] = []
    for (let b = 0; b <= beats + 1e-9; b += 0.5) {
      const p = positionAt(tracks, ctx.pieceIndex, first + b)
      if (p) timeline.push(p)
    }
    if (timeline.length) others.push(timeline)
  }
  const result = planPaths(requests, ctx.choreography.lengthSteps, { others })
  const entries = requests.flatMap((r) => {
    const path = result.paths.get(r.athleteId)
    return path
      ? [{ athleteId: r.athleteId, positions: path.map((p) => ({ x: p.x, y: p.y })) }]
      : []
  })
  return { entries, issues: result.issues }
}
