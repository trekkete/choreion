// Path suggester (#102): paths for a group (or one athlete) from start to arrival that follow the
// regulation (8.2: ≥ 1 m each, no contacts) and stay walkable. Port of the planner used for the
// test data (e2e/fixtures/generate.py): every athlete gets candidate paths (quadratic curves with
// different bends, the decisive part placed at different moments, small steps on the spot before
// and after), and athletes are given the cheapest candidate that keeps everyone apart at every half
// beat, trying several orders.
import type { Pace } from '../api/types'
import type { Point } from './geometry'
import { MIN_DISPLACEMENT_M } from './warnings'

/** Distance kept between two athletes at every half beat (metres). */
export const PLANNER_MIN_DISTANCE = 0.8
/** Natural stride of a step (metres): the decisive part uses about this. */
export const NATURAL_STRIDE: Record<Pace, number> = { FAST: 0.65, SLOW: 1.0 }
/** Longest step considered walkable (metres). */
export const MAX_STRIDE: Record<Pace, number> = { FAST: 0.85, SLOW: 1.35 }

export interface PlanRequest {
  athleteId: string
  start: Point
  end: Point
  pace: Pace
  /** Positions of the movement (steps of the athlete's pace + 1). */
  count: number
}

export type PlanIssueCode = 'contact' | 'short_displacement' | 'long_steps'

export interface PlanIssue {
  code: PlanIssueCode
  athleteIds: string[]
}

export interface PlanResult {
  paths: Map<string, Point[]>
  issues: PlanIssue[]
}

interface Candidate {
  cost: number
  path: Point[]
  /** Positions at every half fast beat, to compare athletes with different paces. */
  timeline: Point[]
}

const BENDS = [0, 0.75, -0.75, 1.5, -1.5, 2.5, -2.5, 3.5, -3.5]

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

/** Curve from start to end with the moving part between `hs` and `count - 1 - he`. */
export function buildPath(
  start: Point,
  end: Point,
  count: number,
  holdStart: number,
  holdEnd: number,
  bend: number,
): Point[] | null {
  const moving = count - 1 - holdStart - holdEnd
  if (moving < 1) return null
  const dx = end.x - start.x
  const dy = end.y - start.y
  const length = Math.hypot(dx, dy) || 1
  const ctrl = {
    x: (start.x + end.x) / 2 + (-dy / length) * bend * 2,
    y: (start.y + end.y) / 2 + (dx / length) * bend * 2,
  }
  const out: Point[] = []
  for (let i = 0; i < holdStart; i++) out.push({ ...start })
  for (let i = 0; i <= moving; i++) {
    const t = i / moving
    const a = (1 - t) * (1 - t)
    const b = 2 * (1 - t) * t
    const c = t * t
    out.push({ x: a * start.x + b * ctrl.x + c * end.x, y: a * start.y + b * ctrl.y + c * end.y })
  }
  for (let i = 0; i < holdEnd; i++) out.push({ ...end })
  return out
}

/**
 * Positions at every half fast beat of a choreography of `slowSteps` slow steps: fast position k is
 * at beat k; slow position j (j ≥ 1) at beat 2j − 1 (the first slow step falls on the first fast).
 */
export function sampleTimeline(path: Point[], pace: Pace, slowSteps: number): Point[] {
  const out: Point[] = []
  const lastBeat = 2 * slowSteps - 1
  for (let b = 0; b <= lastBeat + 1e-9; b += 0.5) {
    const idx = pace === 'FAST' ? b : b <= 1 ? b : (b + 1) / 2
    const i = Math.min(Math.floor(idx), path.length - 1)
    const j = Math.min(i + 1, path.length - 1)
    const f = idx - Math.floor(idx)
    out.push({
      x: path[i].x * (1 - f) + path[j].x * f,
      y: path[i].y * (1 - f) + path[j].y * f,
    })
  }
  return out
}

function candidates(req: PlanRequest, slowSteps: number): Candidate[] {
  const { start, end, count, pace } = req
  const base = Math.max(1, Math.min(count - 1, Math.ceil(dist(start, end) / NATURAL_STRIDE[pace])))
  const out: Candidate[] = []
  for (let m = base; m <= count - 1; m++) {
    const free = count - 1 - m
    for (let hs = 0; hs <= free; hs++) {
      for (const bend of BENDS) {
        const path = buildPath(start, end, count, hs, free - hs, bend)
        if (!path) continue
        out.push({
          cost: (m - base) * 0.6 + Math.abs(bend) * 1.2 + Math.abs(hs - free / 2) * 0.05,
          path,
          timeline: sampleTimeline(path, pace, slowSteps),
        })
      }
    }
  }
  return out.sort((a, b) => a.cost - b.cost)
}

function closest(a: Point[], b: Point[]): number {
  let min = Infinity
  const n = Math.min(a.length, b.length)
  for (let i = 0; i < n; i++) {
    const d = dist(a[i], b[i])
    if (d < min) min = d
  }
  return min
}

/** Small deterministic generator, so that the same input gives the same paths. */
function random(seed: number) {
  let s = seed >>> 0 || 1
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 2 ** 32
  }
}

function shuffled<T>(items: T[], rnd: () => number): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/**
 * Plans the paths of the requested athletes in a choreography of `slowSteps` slow steps.
 * `others` are athletes that keep their own movement (their timelines are avoided too).
 */
export function planPaths(
  requests: PlanRequest[],
  slowSteps: number,
  options: { others?: Point[][]; budgetMs?: number; tries?: number } = {},
): PlanResult {
  const issues: PlanIssue[] = []
  const short = requests.filter((r) => dist(r.start, r.end) < MIN_DISPLACEMENT_M)
  if (short.length)
    issues.push({ code: 'short_displacement', athleteIds: short.map((r) => r.athleteId) })
  const long = requests.filter(
    (r) => r.count > 1 && dist(r.start, r.end) / (r.count - 1) > MAX_STRIDE[r.pace],
  )
  if (long.length) issues.push({ code: 'long_steps', athleteIds: long.map((r) => r.athleteId) })

  const byId = new Map(requests.map((r) => [r.athleteId, r]))
  const cands = new Map(requests.map((r) => [r.athleteId, candidates(r, slowSteps)]))
  const others = options.others ?? []
  const limit = (a: PlanRequest, b: PlanRequest) =>
    Math.min(PLANNER_MIN_DISTANCE, dist(a.start, b.start), dist(a.end, b.end)) - 0.05

  const ids = requests.map((r) => r.athleteId)
  const rnd = random(
    ids.length * 7919 + Math.round(requests.reduce((s, r) => s + r.end.x * 13 + r.end.y, 0)),
  )
  const deadline = Date.now() + (options.budgetMs ?? 700)
  const tries = options.tries ?? 60
  let best: {
    bad: number
    cost: number
    chosen: Map<string, Candidate>
    contacts: string[][]
  } | null = null
  const firstOrder = [...ids].sort(
    (a, b) =>
      dist(byId.get(b)!.start, byId.get(b)!.end) - dist(byId.get(a)!.start, byId.get(a)!.end),
  )
  for (let attempt = 0; attempt <= tries; attempt++) {
    const order = attempt === 0 ? firstOrder : shuffled(ids, rnd)
    const chosen = new Map<string, Candidate>()
    const contacts: string[][] = []
    let bad = 0
    let cost = 0
    for (const id of order) {
      const req = byId.get(id)!
      const list = cands.get(id)!
      const fits = (c: Candidate) =>
        [...chosen].every(
          ([other, oc]) => closest(c.timeline, oc.timeline) >= limit(req, byId.get(other)!),
        ) && others.every((o) => closest(c.timeline, o) >= PLANNER_MIN_DISTANCE - 0.05)
      let pick = list.find(fits)
      if (!pick) {
        // No clean candidate: the one with the fewest contacts among the cheapest.
        pick = list.slice(0, 80).reduce((bestC, c) => {
          const n = (x: Candidate) =>
            [...chosen].filter(
              ([other, oc]) => closest(x.timeline, oc.timeline) < limit(req, byId.get(other)!),
            ).length
          return n(c) < n(bestC) ? c : bestC
        }, list[0])
        bad++
        for (const [other, oc] of chosen)
          if (closest(pick.timeline, oc.timeline) < limit(req, byId.get(other)!))
            contacts.push([id, other])
      }
      chosen.set(id, pick)
      cost += pick.cost
    }
    if (!best || bad < best.bad || (bad === best.bad && cost < best.cost))
      best = { bad, cost, chosen, contacts }
    if ((best.bad === 0 && best.cost < 3) || Date.now() > deadline) break
  }
  const paths = new Map<string, Point[]>()
  for (const [id, c] of best?.chosen ?? []) paths.set(id, c.path)
  if (best && best.contacts.length)
    issues.push({ code: 'contact', athleteIds: [...new Set(best.contacts.flat())] })
  return { paths, issues }
}
