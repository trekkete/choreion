// Predefined arrival figures and assignment of athletes to their places.
import { rotatePoint, type Point } from './geometry'

export type FormationKind = 'line' | 'block' | 'circle' | 'arc' | 'v' | 'custom'

export interface FormationSpec {
  kind: FormationKind
  center: Point
  /** Distance between neighbours, metres. */
  spacing: number
  /** Rotation of the whole figure, degrees (counter-clockwise seen from above). */
  rotation: number
  /** block: number of columns (rows follow). */
  columns?: number
  /** arc: opening in degrees (circle = 360). */
  sweep?: number
  /** custom (#101): the places, relative to the centre of the formation. */
  points?: Point[]
  /** Mirrored left-right before rotating. */
  mirrored?: boolean
}

/** A formation drawn by the editor and saved in the project settings (#101). */
export interface CustomFormation {
  id: string
  name: string
  /** Places relative to their centre (metres). */
  points: Point[]
}

/** Places relative to their centroid, rounded to the centimetre: how a custom formation is stored. */
export function centred(points: Point[]): Point[] {
  if (points.length === 0) return []
  const cx = points.reduce((s, p) => s + p.x, 0) / points.length
  const cy = points.reduce((s, p) => s + p.y, 0) / points.length
  const r = (v: number) => Math.round(v * 100) / 100
  return points.map((p) => ({ x: r(p.x - cx), y: r(p.y - cy) }))
}

/** Places of `count` athletes in the requested figure. */
export function formationPoints(spec: FormationSpec, count: number): Point[] {
  if (count <= 0) return []
  const { center, spacing } = spec
  let local: Point[]
  switch (spec.kind) {
    case 'custom':
      // All the places: the assignment uses only as many as there are athletes.
      local = (spec.points ?? []).map((p) => ({ ...p }))
      break
    case 'line':
      local = Array.from({ length: count }, (_, i) => ({
        x: (i - (count - 1) / 2) * spacing,
        y: 0,
      }))
      break
    case 'block': {
      const columns = Math.max(1, Math.min(spec.columns ?? Math.ceil(Math.sqrt(count)), count))
      const rows = Math.ceil(count / columns)
      local = Array.from({ length: count }, (_, i) => {
        const row = Math.floor(i / columns)
        const col = i % columns
        const inRow = row === rows - 1 ? count - row * columns : columns
        return { x: (col - (inRow - 1) / 2) * spacing, y: ((rows - 1) / 2 - row) * spacing }
      })
      break
    }
    case 'circle':
    case 'arc': {
      const sweep = spec.kind === 'circle' ? 360 : Math.max(1, Math.min(spec.sweep ?? 180, 360))
      const full = sweep >= 360
      const gaps = full ? count : Math.max(count - 1, 1)
      const arcLength = spacing * gaps
      const radius = arcLength / ((sweep * Math.PI) / 180)
      const startAngle = 90 + sweep / 2
      local = Array.from({ length: count }, (_, i) => {
        const angle = ((startAngle - (sweep * i) / (full ? count : gaps)) * Math.PI) / 180
        return { x: radius * Math.cos(angle), y: radius * Math.sin(angle) }
      })
      if (count === 1) local = [{ x: 0, y: 0 }]
      break
    }
    case 'v': {
      // Tip towards the jury, arms opening backwards at 45 degrees.
      const step = spacing / Math.SQRT2
      local = Array.from({ length: count }, (_, i) => {
        if (i === 0) return { x: 0, y: 0 }
        const k = Math.ceil(i / 2)
        const side = i % 2 === 1 ? -1 : 1
        return { x: side * k * step, y: k * step }
      })
      break
    }
  }
  return local.map((p) => {
    const r = rotatePoint(spec.mirrored ? { x: -p.x, y: p.y } : p, { x: 0, y: 0 }, spec.rotation)
    return { x: center.x + r.x, y: center.y + r.y }
  })
}

/**
 * Optimal assignment (Hungarian algorithm) of each start to a distinct target minimising the
 * total squared distance, which also avoids crossing paths. Returns, for every start, the index
 * of its target.
 */
export function assignTargets(starts: Point[], targets: Point[]): number[] {
  const n = starts.length
  if (n === 0) return []
  if (targets.length < n) throw new Error('not enough targets')
  const m = targets.length
  const cost = (i: number, j: number) => {
    const dx = starts[i].x - targets[j].x
    const dy = starts[i].y - targets[j].y
    return dx * dx + dy * dy
  }
  // Classic O(n^2 m) Hungarian algorithm with potentials (rows = starts, columns = targets).
  const INF = Number.POSITIVE_INFINITY
  const u = new Array<number>(n + 1).fill(0)
  const v = new Array<number>(m + 1).fill(0)
  const p = new Array<number>(m + 1).fill(0)
  const way = new Array<number>(m + 1).fill(0)
  for (let i = 1; i <= n; i++) {
    p[0] = i
    let j0 = 0
    const minv = new Array<number>(m + 1).fill(INF)
    const used = new Array<boolean>(m + 1).fill(false)
    do {
      used[j0] = true
      const i0 = p[j0]
      let delta = INF
      let j1 = 0
      for (let j = 1; j <= m; j++) {
        if (used[j]) continue
        const cur = cost(i0 - 1, j - 1) - u[i0] - v[j]
        if (cur < minv[j]) {
          minv[j] = cur
          way[j] = j0
        }
        if (minv[j] < delta) {
          delta = minv[j]
          j1 = j
        }
      }
      for (let j = 0; j <= m; j++) {
        if (used[j]) {
          u[p[j]] += delta
          v[j] -= delta
        } else {
          minv[j] -= delta
        }
      }
      j0 = j1
    } while (p[j0] !== 0)
    do {
      const j1 = way[j0]
      p[j0] = p[j1]
      j0 = j1
    } while (j0)
  }
  const result = new Array<number>(n).fill(-1)
  for (let j = 1; j <= m; j++) if (p[j] > 0) result[p[j] - 1] = j - 1
  return result
}

/**
 * Assignment with some athletes already placed by the editor (#116): `fixed[i]` is the target
 * index chosen for start `i`, or null; the others get, among the free targets, the assignment with
 * the least total squared distance.
 */
export function completeAssignment(
  starts: Point[],
  targets: Point[],
  fixed: Array<number | null>,
): number[] {
  const taken = new Set(fixed.filter((f): f is number => f !== null))
  const freeTargets = targets.map((_, j) => j).filter((j) => !taken.has(j))
  const open = starts.map((_, i) => i).filter((i) => fixed[i] === null)
  const result = fixed.map((f) => f ?? -1)
  if (open.length === 0) return result
  const chosen = assignTargets(
    open.map((i) => starts[i]),
    freeTargets.map((j) => targets[j]),
  )
  open.forEach((i, k) => (result[i] = freeTargets[chosen[k]]))
  return result
}
