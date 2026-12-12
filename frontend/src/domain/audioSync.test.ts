import { describe, expect, it } from 'vitest'
import { audioTimeOf, beatOfAudioTime, STACCO_LEAD_BEATS } from './audioSync'

// Reference piece Sepol: 175 BPM, 80 BPM from beat 31; MIDI times measured on docs/Sepol.midi.
const sepol = { bpm: 175, tempoChanges: [{ beat: 31, bpm: 80 }] }

describe('audio alignment', () => {
  it('matches the MIDI timeline of Sepol', () => {
    expect(STACCO_LEAD_BEATS).toBe(3)
    expect(audioTimeOf(sepol, -3)).toBeCloseTo(0) // first hit of the stacco
    expect(audioTimeOf(sepol, 1)).toBeCloseTo(1.371, 3) // slow step 1 = downbeat of bar 2
    expect(audioTimeOf(sepol, 31)).toBeCloseTo(11.657, 3) // tempo change
    expect(audioTimeOf(sepol, 41)).toBeCloseTo(19.157, 3) // last note (slow step 21)
  })

  it('applies the fine offset and inverts', () => {
    const shifted = { ...sepol, audioOffsetMs: 50 }
    expect(audioTimeOf(shifted, 31)).toBeCloseTo(11.707, 3)
    for (const beat of [-3, 0, 12.5, 31, 40]) {
      expect(beatOfAudioTime(shifted, audioTimeOf(shifted, beat))).toBeCloseTo(beat)
    }
  })
})
