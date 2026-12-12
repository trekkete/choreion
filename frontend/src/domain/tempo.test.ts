import { describe, expect, it } from 'vitest'
import { beatToSeconds, bpmAt, bpmLabel, choreographySeconds, secondsToBeat } from './tempo'

// Reference piece "Sepol": 175 BPM, 80 BPM from beat 31 (slow step 16).
const sepol = { bpm: 175, tempoChanges: [{ beat: 31, bpm: 80 }] }

describe('tempo map', () => {
  it('converts beats to seconds across tempo changes', () => {
    expect(beatToSeconds({ bpm: 120 }, 34)).toBe(17)
    expect(beatToSeconds(sepol, 31)).toBeCloseTo((31 * 60) / 175)
    expect(beatToSeconds(sepol, 42)).toBeCloseTo((31 * 60) / 175 + (11 * 60) / 80)
    expect(beatToSeconds(sepol, -3)).toBeCloseTo((-3 * 60) / 175)
    expect(bpmAt(sepol, 30.9)).toBe(175)
    expect(bpmAt(sepol, 31)).toBe(80)
  })

  it('round-trips seconds and beats', () => {
    for (const beat of [-2, 0, 5.5, 31, 33.25, 42]) {
      expect(secondsToBeat(sepol, beatToSeconds(sepol, beat))).toBeCloseTo(beat)
    }
  })

  it('measures choreographies on the tempo map', () => {
    // 10 slow steps from step 1 at 120 BPM = 19 beats = 9.5 s.
    expect(choreographySeconds({ bpm: 120 }, { startStep: 1, lengthSteps: 10 })).toBeCloseTo(9.5)
    // Sepol, steps 15–17 (beats 28–33): 3 beats at 175 then 2 at 80.
    expect(choreographySeconds(sepol, { startStep: 15, lengthSteps: 3 })).toBeCloseTo(
      (3 * 60) / 175 + (2 * 60) / 80,
    )
  })

  it('labels the tempo', () => {
    expect(bpmLabel({ bpm: 120 })).toBe('120 BPM')
    expect(bpmLabel(sepol)).toBe('175→80 BPM')
  })
})
