import { describe, expect, it } from 'vitest'
import { distance } from './geometry'
import { assignTargets, centred, completeAssignment, formationPoints } from './formations'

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

describe('custom formations (#101)', () => {
  it('are stored around their centre and placed, rotated and mirrored like the others', () => {
    const stored = centred([
      { x: 2, y: 4 },
      { x: 4, y: 4 },
      { x: 3, y: 7 },
    ])
    expect(stored).toEqual([
      { x: -1, y: -1 },
      { x: 1, y: -1 },
      { x: 0, y: 2 },
    ])
    const placed = formationPoints(
      {
        kind: 'custom',
        points: stored,
        center: { x: 10, y: 10 },
        spacing: 1,
        rotation: 0,
        mirrored: true,
      },
      3,
    )
    expect(placed[0]).toEqual({ x: 11, y: 9 })
    expect(placed[2]).toEqual({ x: 10, y: 12 })
    // Every place is offered, the assignment uses as many as needed.
    expect(
      formationPoints(
        { kind: 'custom', points: stored, center: { x: 0, y: 0 }, spacing: 1, rotation: 0 },
        2,
      ),
    ).toHaveLength(3)
  })
})

describe('places chosen by the editor (#116)', () => {
  it('keeps the chosen places and gives the others the closest free ones', () => {
    const starts = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 20, y: 0 },
    ]
    const targets = [
      { x: 0, y: 5 },
      { x: 10, y: 5 },
      { x: 20, y: 5 },
    ]
    // The first athlete is sent to the far right by hand; the others fill the rest sensibly.
    expect(completeAssignment(starts, targets, [2, null, null])).toEqual([2, 0, 1])
    expect(completeAssignment(starts, targets, [null, null, null])).toEqual([0, 1, 2])
    expect(completeAssignment(starts, targets, [1, 0, 2])).toEqual([1, 0, 2])
  })
})
