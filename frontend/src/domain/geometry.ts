// Path geometry in field coordinates (metres; see docs/file-format.md for the reference system).
import type { Position } from '../api/types'

export interface Point {
  x: number
  y: number
}

export const EPSILON = 1e-6

export function distance(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y)
}

export function samePoint(a: Point, b: Point, tolerance = 1e-3): boolean {
  return distance(a, b) <= tolerance
}

export function lerp(a: Point, b: Point, t: number): Point {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
}

export function pathLength(path: Point[]): number {
  let total = 0
  for (let i = 1; i < path.length; i++) total += distance(path[i - 1], path[i])
  return total
}

/** Rounds to the snap grid (multiples of `step` from the origin: centre axis / jury edge). */
export function snapPoint(p: Point, step: number): Point {
  if (step <= 0) return { x: p.x, y: p.y }
  const round = (v: number) => Math.round(v / step) * step
  return { x: round(p.x), y: round(p.y) }
}

/** Distance of the pre-game line from the back of the field (regulation). */
export const SIX_METRES = 6

/**
 * Lines of the "parking" grid inside a field (metres, jury edge at y = 0). Columns start from the
 * centre axis; rows start from the 6 metre line, which is always one of them, so the jury edge and
 * the back of the field may fall in the middle of a square (#87). Field edges are not included.
 */
export function gridLines(
  width: number,
  depth: number,
  size: number,
): { xs: number[]; ys: number[] } {
  const xs: number[] = []
  const ys: number[] = []
  if (size <= 0) return { xs, ys }
  for (let x = size; x < width / 2 - EPSILON; x += size) xs.push(x, -x)
  const six = depth - SIX_METRES
  const first = six - Math.floor((six - EPSILON) / size) * size
  for (let y = first; y < depth - EPSILON; y += size) if (y > EPSILON) ys.push(y)
  return { xs, ys }
}

const pos = (p: Point, facing?: number | null): Position =>
  facing === undefined || facing === null ? { x: p.x, y: p.y } : { x: p.x, y: p.y, facing }

/**
 * Resamples a path into `count` points equally spaced by arc length, keeping the first and last
 * point (same algorithm as the backend's PathResampler).
 */
export function resample(path: Position[], count: number): Position[] {
  if (count < 1) throw new Error('count must be >= 1')
  if (path.length === 0) return []
  const first = path[0]
  const last = path[path.length - 1]
  if (count === 1) return [pos(first, first.facing)]
  const cumulative = [0]
  for (let i = 1; i < path.length; i++)
    cumulative.push(cumulative[i - 1] + distance(path[i - 1], path[i]))
  const total = cumulative[cumulative.length - 1]
  const result: Position[] = [pos(first, first.facing)]
  let segment = 1
  for (let k = 1; k < count - 1; k++) {
    if (total < EPSILON) {
      result.push(pos(first))
      continue
    }
    const target = (total * k) / (count - 1)
    while (segment < path.length - 1 && cumulative[segment] < target) segment++
    const a = path[segment - 1]
    const b = path[segment]
    const length = cumulative[segment] - cumulative[segment - 1]
    const t = length < EPSILON ? 0 : (target - cumulative[segment - 1]) / length
    result.push(pos(lerp(a, b, t)))
  }
  result.push(pos(last, last.facing))
  return result
}

/** Straight path from `start` to `end` with `count` positions. */
export function linePath(start: Point, end: Point, count: number): Position[] {
  if (count === 1) return [pos(start)]
  return Array.from({ length: count }, (_, i) => pos(lerp(start, end, i / (count - 1))))
}

/** Quadratic Bézier from `start` to `end` bent towards `control`, equally spaced. */
export function curvePath(start: Point, control: Point, end: Point, count: number): Position[] {
  const dense: Position[] = []
  const samples = Math.max(64, count * 8)
  for (let i = 0; i <= samples; i++) {
    const t = i / samples
    const a = lerp(start, control, t)
    const b = lerp(control, end, t)
    dense.push(pos(lerp(a, b, t)))
  }
  return resample(dense, count)
}

/** Every position equal to `p` (athlete standing still). */
export function stillPath(p: Point, count: number): Position[] {
  return Array.from({ length: count }, () => pos(p))
}

export function translatePath(path: Position[], dx: number, dy: number): Position[] {
  return path.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy }))
}

/** Mirror image across the centre axis (x = 0). Facings are mirrored too. */
export function mirrorPath(path: Position[]): Position[] {
  return path.map((p) => {
    const mirrored: Position = { x: -p.x, y: p.y }
    if (p.facing !== undefined && p.facing !== null) mirrored.facing = normalizeAngle(-p.facing)
    return mirrored
  })
}

export function rotatePoint(p: Point, pivot: Point, degrees: number): Point {
  const r = (degrees * Math.PI) / 180
  const cos = Math.cos(r)
  const sin = Math.sin(r)
  const dx = p.x - pivot.x
  const dy = p.y - pivot.y
  return { x: pivot.x + dx * cos - dy * sin, y: pivot.y + dx * sin + dy * cos }
}

/** Circular path of `start` around `pivot` by `degrees` (positive = counter-clockwise seen from above). */
export function arcPath(start: Point, pivot: Point, degrees: number, count: number): Position[] {
  if (count === 1) return [pos(start)]
  return Array.from({ length: count }, (_, i) =>
    pos(rotatePoint(start, pivot, (degrees * i) / (count - 1))),
  )
}

/**
 * Keeps the athlete still for `hold` steps at the start (or end) of the path and compresses the
 * movement into the remaining steps.
 */
export function withHold(path: Position[], hold: number, where: 'start' | 'end'): Position[] {
  const count = path.length
  const h = Math.max(0, Math.min(hold, count - 1))
  if (h === 0) return path
  const moving = resample(path, count - h)
  if (where === 'start') return [...stillPath(path[0], h), ...moving]
  return [...moving, ...stillPath(path[count - 1], h)]
}

export function normalizeAngle(degrees: number): number {
  const a = degrees % 360
  return a < 0 ? a + 360 : a
}

/**
 * Heading of a displacement in the facing convention: 0 = towards the jury (-y), angles grow
 * clockwise seen from above (90 = towards -x).
 */
export function headingOf(dx: number, dy: number): number {
  return normalizeAngle((Math.atan2(-dx, -dy) * 180) / Math.PI)
}

export function centroid(points: Point[]): Point {
  const n = points.length || 1
  return {
    x: points.reduce((s, p) => s + p.x, 0) / n,
    y: points.reduce((s, p) => s + p.y, 0) / n,
  }
}

/** Point at arc length `target` along `path` (clamped to the ends). */
function pointAtLength(path: Point[], cumulative: number[], target: number): Point {
  if (target <= 0) return path[0]
  const total = cumulative[cumulative.length - 1]
  if (target >= total) return path[path.length - 1]
  let i = 1
  while (i < path.length - 1 && cumulative[i] < target) i++
  const length = cumulative[i] - cumulative[i - 1]
  const t = length < EPSILON ? 0 : (target - cumulative[i - 1]) / length
  return lerp(path[i - 1], path[i], t)
}

/**
 * Moves along the shape of `path` (same number of positions) with the distance covered at each step
 * proportional to `weights` (one per step, i.e. `path.length - 1`). The first and last positions,
 * with their facings, are kept.
 */
export function distributeAlong(path: Position[], weights: number[]): Position[] {
  const count = path.length
  if (count < 2) return path
  const cumulative = [0]
  for (let i = 1; i < count; i++)
    cumulative.push(cumulative[i - 1] + distance(path[i - 1], path[i]))
  const total = cumulative[count - 1]
  const sum = weights.reduce((s, w) => s + Math.max(0, w), 0)
  if (total < EPSILON || sum <= 0) return path
  const result: Position[] = [pos(path[0], path[0].facing)]
  let covered = 0
  for (let k = 1; k < count - 1; k++) {
    covered += Math.max(0, weights[k - 1] ?? 0)
    result.push(pos(pointAtLength(path, cumulative, (total * covered) / sum)))
  }
  result.push(pos(path[count - 1], path[count - 1].facing))
  return result
}

/**
 * Concentrates the movement between the positions `from` and `to` (indices): the shape of the path
 * is kept, the athlete covers it decisively in those steps. Outside them the athlete stands still
 * (`drift` 0) or keeps moving slightly, at `drift` times the main speed (0–1), so that it is clear
 * that it is moving (D74).
 */
export function concentrate(path: Position[], from: number, to: number, drift = 0): Position[] {
  const last = path.length - 1
  if (last < 1) return path
  const a = Math.max(0, Math.min(Math.round(from), last - 1))
  const b = Math.max(a + 1, Math.min(Math.round(to), last))
  const slow = Math.max(0, Math.min(drift, 1))
  const weights = Array.from({ length: last }, (_, i) => (i >= a && i < b ? 1 : slow))
  return distributeAlong(path, weights)
}
