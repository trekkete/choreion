import { describe, expect, it } from 'vitest'
import { buildMidi } from '../test/midiBuilder'
import { MidiError, parseMidi, pieceTempoFromMidi } from './midi'

describe('MIDI import', () => {
  it('reads the reference piece Sepol: stacco, 175 BPM, 80 BPM from quarter 34', () => {
    // Like docs/Sepol.midi: stacco on quarters 0, 1, 2; music from bar 2; last note on bar 12.
    const midi = parseMidi(
      buildMidi({
        tempos: [
          [0, 175],
          [34, 80],
        ],
        notes: [0, 1, 2, 4, 5, 6, 20, 33, 34, 40, 44],
      }),
    )
    expect(midi.ticksPerQuarter).toBe(480)
    expect(midi.tempos.map((t) => Math.round(t.bpm))).toEqual([175, 80])
    expect(midi.noteQuarters.at(-1)).toBe(44)

    const piece = pieceTempoFromMidi(midi)
    expect(piece).toEqual({
      bpm: 175,
      lengthSteps: 21,
      tempoChanges: [{ beat: 31, bpm: 80 }],
      warnings: [],
    })
  })

  it('warns about other meters and missing stacco', () => {
    const piece = pieceTempoFromMidi(
      parseMidi(buildMidi({ tempos: [[0, 120]], notes: [8, 12], timeSignature: [3, 4] })),
    )
    expect(piece.warnings).toEqual(['not_4_4', 'no_stacco'])
  })

  it('rejects files that are not MIDI', () => {
    expect(() => parseMidi(new TextEncoder().encode('ID3 not midi'))).toThrow(MidiError)
  })
})
