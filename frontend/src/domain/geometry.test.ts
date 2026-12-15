import { describe, expect, it } from 'vitest'
import {
  gridLines,
  arcPath,
  concentrate,
  distributeAlong,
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

  it('concentrates the movement in a range of steps, keeping the shape', () => {
    const path = linePath({ x: 0, y: 0 }, { x: 4, y: 0 }, 9)
    const moved = concentrate(path, 2, 6)
    expect(moved).toHaveLength(9)
    expect(moved.map((p) => p.x)).toEqual([0, 0, 0, 1, 2, 3, 4, 4, 4])
    // An L-shaped path keeps passing through its corner.
    const corner = [
      { x: 0, y: 0 },
      { x: 2, y: 0 },
      { x: 2, y: 2 },
    ]
    const l = concentrate(resample(corner, 9), 0, 4)
    expect(l[2].x).toBeCloseTo(2)
    expect(l[2].y).toBeCloseTo(0)
    expect(l.slice(4).every((p) => distance(p, { x: 2, y: 2 }) < 1e-9)).toBe(true)
  })

  it('keeps moving slightly before and after with some drift', () => {
    const moved = concentrate(linePath({ x: 0, y: 0 }, { x: 10, y: 0 }, 11), 3, 7, 0.25)
    const steps = moved.slice(1).map((p, i) => p.x - moved[i].x)
    expect(steps[0]).toBeGreaterThan(0)
    expect(steps[0]).toBeCloseTo(steps[4] * 0.25)
    expect(moved[10].x).toBe(10)
  })

  it('distributes along the path with the given weights and keeps the end facings', () => {
    const path = [
      { x: 0, y: 0, facing: 90 },
      { x: 1, y: 0 },
      { x: 2, y: 0, facing: 0 },
    ]
    expect(distributeAlong(path, [3, 1])).toEqual([
      { x: 0, y: 0, facing: 90 },
      { x: 1.5, y: 0 },
      { x: 2, y: 0, facing: 0 },
    ])
    // A still athlete stays still.
    expect(distributeAlong(linePath({ x: 1, y: 1 }, { x: 1, y: 1 }, 3), [1, 1])).toHaveLength(3)
  })
})

describe('gridLines (#87)', () => {
  it('aligns the rows to the 6 metre line, not to the jury edge', () => {
    const { ys } = gridLines(28, 22, 2.5)
    expect(ys).toContain(16)
    expect(ys[0]).toBeCloseTo(1)
    expect(ys[ys.length - 1]).toBeCloseTo(21)
    ys.slice(1).forEach((y, i) => expect(y - ys[i]).toBeCloseTo(2.5))
  })

  it('keeps the columns on the centre axis and leaves out the field edges', () => {
    const { xs, ys } = gridLines(28, 20, 2)
    expect(xs).toEqual([2, -2, 4, -4, 6, -6, 8, -8, 10, -10, 12, -12])
    expect(ys).toEqual([2, 4, 6, 8, 10, 12, 14, 16, 18])
  })

  it('draws nothing without a square size', () => {
    expect(gridLines(28, 22, 0)).toEqual({ xs: [], ys: [] })
  })
})
