import { describe, expect, it } from 'vitest'
import {
  arcPath,
  distance,
  headingOf,
  linePath,
  mirrorPath,
  resample,
  snapPoint,
  withHold,
} from './geometry'

describe('geometry', () => {
  it('resamples by arc length keeping the endpoints', () => {
    const r = resample(
      [
        { x: 0, y: 0 },
        { x: 3, y: 0 },
        { x: 3, y: 4 },
      ],
      8,
    )
    expect(r).toHaveLength(8)
    expect(r[0]).toEqual({ x: 0, y: 0 })
    expect(r[7]).toEqual({ x: 3, y: 4 })
    for (let i = 1; i < r.length; i++) expect(distance(r[i - 1], r[i])).toBeCloseTo(1)
  })

  it('snaps to the configured step', () => {
    expect(snapPoint({ x: 1.26, y: -0.24 }, 0.5)).toEqual({ x: 1.5, y: -0 })
  })

  it('builds lines, mirrors and arcs', () => {
    expect(linePath({ x: 0, y: 0 }, { x: 4, y: 0 }, 5).map((p) => p.x)).toEqual([0, 1, 2, 3, 4])
    expect(mirrorPath([{ x: 2, y: 1, facing: 90 }])).toEqual([{ x: -2, y: 1, facing: 270 }])
    const arc = arcPath({ x: 1, y: 0 }, { x: 0, y: 0 }, 90, 3)
    expect(arc[2].x).toBeCloseTo(0)
    expect(arc[2].y).toBeCloseTo(1)
    expect(distance(arc[1], { x: 0, y: 0 })).toBeCloseTo(1)
  })

  it('holds the position for some steps', () => {
    const path = linePath({ x: 0, y: 0 }, { x: 6, y: 0 }, 7)
    const held = withHold(path, 2, 'start')
    expect(held).toHaveLength(7)
    expect(held.slice(0, 3).every((p) => p.x === 0)).toBe(true)
    expect(held[6].x).toBe(6)
    expect(
      withHold(path, 3, 'end')
        .slice(3)
        .every((p) => p.x === 6),
    ).toBe(true)
  })

  it('computes headings with 0 towards the jury', () => {
    expect(headingOf(0, -1)).toBeCloseTo(0)
    expect(headingOf(-1, 0)).toBeCloseTo(90)
    expect(headingOf(0, 1)).toBeCloseTo(180)
    expect(headingOf(1, 0)).toBeCloseTo(270)
  })
})
