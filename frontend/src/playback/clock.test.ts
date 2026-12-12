import { describe, expect, it } from 'vitest'
import { choreo, piece } from '../test/fixtures'
import { advance, choreographyAt, formatTime, pieceEndBeat, scopeRange, slowStepAt } from './clock'

describe('playback clock', () => {
  const p = piece('p', 1, [choreo('b', 15, 20), choreo('a', 1, 10)])

  it('covers the whole piece or the selected choreography', () => {
    // 30 s at 120 BPM = 60 beats; the second choreography ends at beat 28 + 39 = 67.
    expect(pieceEndBeat(p)).toBe(67)
    expect(scopeRange(p, p.choreographies[1], 'choreography')).toEqual([0, 19])
    expect(scopeRange(p, p.choreographies[1], 'piece')).toEqual([0, 67])
  })

  it('advances with BPM and speed and stops at the end', () => {
    expect(advance(0, 1, 120, 1, 100)).toEqual({ beat: 2, finished: false })
    expect(advance(0, 1, 120, 0.5, 100).beat).toBe(1)
    expect(advance(99, 1, 120, 1, 100)).toEqual({ beat: 100, finished: true })
  })

  it('knows which choreography is running and the slow step', () => {
    expect(choreographyAt(p, 5)).toMatchObject({ number: 1 })
    expect(choreographyAt(p, 22)).toBeNull() // the 4-step pause
    expect(choreographyAt(p, 30)).toMatchObject({ number: 2 })
    expect([0, 1, 2, 3, 19].map(slowStepAt)).toEqual([0, 1, 1, 2, 10])
    expect(formatTime(65.25)).toBe('1:05.3')
  })
})
