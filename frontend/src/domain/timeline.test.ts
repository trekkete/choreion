import { describe, expect, it } from 'vitest'
import { choreo, documentWith, piece, straight } from '../test/fixtures'
import { beatCount, buildTracks, endBeat, pathIndexAt, positionAt, startBeat } from './timeline'

describe('timeline', () => {
  it('places choreographies on fast beats (10 slow = 19 fast)', () => {
    const c = choreo('c', 1, 10)
    expect(startBeat(c)).toBe(0)
    expect(beatCount(c)).toBe(19)
    expect(endBeat(c)).toBe(19)
    expect(startBeat(choreo('c2', 15, 20))).toBe(28)
  })

  it('maps beats to path indexes for both paces', () => {
    expect([0, 1, 2, 3, 19].map((b) => pathIndexAt('SLOW', b))).toEqual([0, 1, 1.5, 2, 10])
    expect(pathIndexAt('FAST', 19)).toBe(19)
  })

  it('keeps athletes where their last movement ended, across choreographies and pieces', () => {
    const doc = documentWith([
      piece('p1', 1, [
        choreo('a', 1, 4, [{ athleteId: 'w1', positions: straight(5, 0, 5, 1) }]),
        choreo('b', 10, 2, [{ athleteId: 'w1', positions: straight(3, 4, 5, -1) }]),
      ]),
      piece('p2', 2, [choreo('c', 1, 2)]),
    ])
    const tracks = buildTracks(doc).get('w1')
    expect(positionAt(tracks, 0, 0)).toMatchObject({ x: 0, y: 5 })
    expect(positionAt(tracks, 0, 2)).toMatchObject({ x: 1.5 }) // slow pace, between steps 1 and 2
    expect(positionAt(tracks, 0, 10)).toMatchObject({ x: 4 }) // pause after the first movement
    expect(positionAt(tracks, 1, 0)).toMatchObject({ x: 2 }) // next piece: end of the last movement
    expect(positionAt(buildTracks(doc).get('w2'), 0, 0)).toBeNull()
  })

  it('places athletes at their first start before they move (initial formation)', () => {
    const doc = documentWith([
      piece('p1', 1, [choreo('a', 5, 2, [{ athleteId: 'd1', positions: straight(4, 3, 3, 1) }])]),
    ])
    expect(positionAt(buildTracks(doc).get('d1'), 0, 0)).toMatchObject({ x: 3, y: 3 })
  })
})

describe('facing', () => {
  it('follows the direction of travel and keeps it when standing still', async () => {
    const { facingAt } = await import('./timeline')
    const doc = documentWith([
      piece('p1', 1, [
        choreo('a', 1, 2, [
          {
            athleteId: 'w1',
            positions: [
              { x: 0, y: 5 },
              { x: 0, y: 4 },
              { x: 0, y: 4, facing: 90 },
            ],
          },
        ]),
      ]),
    ])
    const tracks = buildTracks(doc).get('w1')
    expect(facingAt(tracks, 0, 1)).toBeCloseTo(0) // walking towards the jury
    expect(facingAt(tracks, 0, 3)).toBe(90) // explicit turn on the last step
    expect(facingAt(tracks, 0, 10)).toBe(90) // keeps it afterwards
    expect(facingAt(undefined, 0, 0)).toBe(0)
  })
})
