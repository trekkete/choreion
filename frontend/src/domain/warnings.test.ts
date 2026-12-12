import { describe, expect, it } from 'vitest'
import { choreo, documentWith, piece, straight } from '../test/fixtures'
import { choreographyWarnings } from './warnings'

describe('regulation warnings', () => {
  it('flags short displacements and sections that do not move together', () => {
    const doc = documentWith([
      piece('p1', 1, [
        choreo('a', 1, 4, [
          { athleteId: 'w1', positions: straight(5, 0, 5, 0.1) },
          { athleteId: 'w2', positions: straight(5, 0, 8, 1) },
          { athleteId: 'd1', positions: straight(8, 0, 10, 1) },
        ]),
      ]),
    ])
    const codes = choreographyWarnings(doc, 'p1', 'a').map((w) => w.code)
    expect(codes).toContain('short_displacement')
    expect(codes).toContain('section_not_moving')
  })

  it('accepts a section standing still while the other one moves (partial figure)', () => {
    const doc = documentWith([
      piece('p1', 1, [choreo('a', 1, 4, [{ athleteId: 'd1', positions: straight(8, 0, 10, 1) }])]),
    ])
    expect(choreographyWarnings(doc, 'p1', 'a')).toEqual([])
  })

  it('flags collisions and discontinuities', () => {
    const doc = documentWith([
      piece('p1', 1, [
        choreo('a', 1, 2, [{ athleteId: 'w1', positions: straight(3, 0, 5, 2) }]),
        choreo('b', 4, 2, [
          { athleteId: 'w1', positions: straight(3, 10, 5, 1) },
          { athleteId: 'w2', positions: straight(3, 10.2, 5, 1) },
        ]),
      ]),
    ])
    const warnings = choreographyWarnings(doc, 'p1', 'b')
    expect(warnings.find((w) => w.code === 'collision')?.athleteIds.sort()).toEqual(['w1', 'w2'])
    expect(warnings.find((w) => w.code === 'discontinuity')?.athleteIds).toEqual(['w1'])
  })

  it('warns about too short choreographies and positions outside the field', () => {
    const doc = documentWith([
      piece('p1', 1, [choreo('a', 1, 2, [{ athleteId: 'w1', positions: straight(3, 12, 5, 2) }])]),
    ])
    const codes = choreographyWarnings(doc, 'p1', 'a').map((w) => w.code)
    expect(codes).toContain('too_short')
    expect(codes).toContain('out_of_field')
  })
})
