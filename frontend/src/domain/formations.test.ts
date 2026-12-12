import { describe, expect, it } from 'vitest'
import { distance } from './geometry'
import { assignTargets, formationPoints } from './formations'

describe('formations', () => {
  it('generates lines, blocks and circles with the requested spacing', () => {
    const line = formationPoints(
      { kind: 'line', center: { x: 0, y: 10 }, spacing: 2, rotation: 0 },
      3,
    )
    expect(line.map((p) => p.x)).toEqual([-2, 0, 2])
    const block = formationPoints(
      { kind: 'block', center: { x: 0, y: 0 }, spacing: 1, rotation: 0, columns: 3 },
      6,
    )
    expect(block).toHaveLength(6)
    expect(new Set(block.map((p) => p.y)).size).toBe(2)
    const circle = formationPoints(
      { kind: 'circle', center: { x: 0, y: 0 }, spacing: 1, rotation: 0 },
      8,
    )
    expect(distance(circle[0], circle[1])).toBeCloseTo(
      2 * (8 / (2 * Math.PI)) * Math.sin(Math.PI / 8),
    )
    expect(
      formationPoints({ kind: 'v', center: { x: 0, y: 0 }, spacing: 1, rotation: 0 }, 5),
    ).toHaveLength(5)
  })

  it('assigns targets minimising the total distance', () => {
    const starts = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
    ]
    const targets = [
      { x: 10, y: 1 },
      { x: 0, y: 1 },
    ]
    expect(assignTargets(starts, targets)).toEqual([1, 0])
  })
})
