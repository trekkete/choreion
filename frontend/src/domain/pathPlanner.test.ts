import { describe, expect, it } from 'vitest'
import { buildPath, planPaths, sampleTimeline, type PlanRequest } from './pathPlanner'

const dist = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y)

/** Closest approach of two athletes, comparing them at every half beat. */
function closest(
  a: PlanRequest,
  pa: { x: number; y: number }[],
  b: PlanRequest,
  pb: { x: number; y: number }[],
  n: number,
) {
  const ta = sampleTimeline(pa, a.pace, n)
  const tb = sampleTimeline(pb, b.pace, n)
  return Math.min(...ta.map((p, i) => dist(p, tb[i])))
}

describe('path suggester (#102)', () => {
  it('builds paths with the right number of positions, from start to end', () => {
    const path = buildPath({ x: 0, y: 0 }, { x: 4, y: 0 }, 9, 2, 1, 1)!
    expect(path).toHaveLength(9)
    expect(path[0]).toEqual({ x: 0, y: 0 })
    expect(path[1]).toEqual({ x: 0, y: 0 })
    expect(path.at(-1)).toEqual({ x: 4, y: 0 })
  })

  it('samples slow and fast paces on the same half beats', () => {
    // 4 slow steps = 7 fast beats; slow position j falls on fast beat 2j - 1.
    const slow = [0, 1, 2, 3, 4].map((x) => ({ x, y: 0 }))
    const timeline = sampleTimeline(slow, 'SLOW', 4)
    expect(timeline).toHaveLength(15)
    expect(timeline[2].x).toBeCloseTo(1) // beat 1
    expect(timeline[6].x).toBeCloseTo(2) // beat 3
    expect(timeline[14].x).toBeCloseTo(4) // beat 7
  })

  it('two rows that swap places do not touch', () => {
    // Winds in front go to the back and drums at the back come forward, on the same columns.
    const requests: PlanRequest[] = []
    for (let i = 0; i < 5; i++) {
      requests.push({
        athleteId: `w${i}`,
        start: { x: i * 1.5, y: 5 },
        end: { x: i * 1.5, y: 10 },
        pace: 'FAST',
        count: 16,
      })
      requests.push({
        athleteId: `d${i}`,
        start: { x: i * 1.5, y: 10 },
        end: { x: i * 1.5, y: 5 },
        pace: 'FAST',
        count: 16,
      })
    }
    const { paths, issues } = planPaths(requests, 8)
    expect(issues).toEqual([])
    for (const r of requests) {
      const p = paths.get(r.athleteId)!
      expect(p).toHaveLength(16)
      expect(p[0]).toEqual(r.start)
      expect(p.at(-1)).toEqual(r.end)
    }
    for (let i = 0; i < requests.length; i++)
      for (let j = i + 1; j < requests.length; j++) {
        const a = requests[i]
        const b = requests[j]
        expect(
          closest(a, paths.get(a.athleteId)!, b, paths.get(b.athleteId)!, 8),
        ).toBeGreaterThanOrEqual(0.7)
      }
  })

  it('reports moves shorter than 1 m and steps that are too long', () => {
    const { issues } = planPaths(
      [
        { athleteId: 'near', start: { x: 0, y: 0 }, end: { x: 0.5, y: 0 }, pace: 'SLOW', count: 5 },
        { athleteId: 'far', start: { x: 5, y: 0 }, end: { x: 5, y: 15 }, pace: 'SLOW', count: 5 },
      ],
      4,
    )
    expect(issues).toContainEqual({ code: 'short_displacement', athleteIds: ['near'] })
    expect(issues).toContainEqual({ code: 'long_steps', athleteIds: ['far'] })
  })

  it('keeps away from athletes that are not planned', () => {
    // Someone stands still right on the straight line.
    const standing = Array.from({ length: 15 }, () => ({ x: 0, y: 5 }))
    const { paths, issues } = planPaths(
      [{ athleteId: 'a', start: { x: 0, y: 0 }, end: { x: 0, y: 10 }, pace: 'FAST', count: 16 }],
      8,
      { others: [standing] },
    )
    expect(issues).toEqual([])
    const timeline = sampleTimeline(paths.get('a')!, 'FAST', 8)
    expect(Math.min(...timeline.map((p) => dist(p, { x: 0, y: 5 })))).toBeGreaterThanOrEqual(0.7)
  })
})
