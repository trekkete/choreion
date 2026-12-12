// Reads a Standard MIDI File exported by MuseScore and derives the piece tempo (D70, D72).
import type { TempoChange } from '../api/types'

export interface MidiAnalysis {
  ticksPerQuarter: number
  /** Time signatures with their position in quarters. */
  timeSignatures: Array<{ quarter: number; numerator: number; denominator: number }>
  /** Tempo events (quarter-note BPM) with their position in quarters, ascending. */
  tempos: Array<{ quarter: number; bpm: number }>
  /** Onsets of all notes, in quarters, ascending. */
  noteQuarters: number[]
}

export class MidiError extends Error {}

/** One 4/4 bar of "stacco" before the first step (D70). */
export const STACCO_QUARTERS = 4

export function parseMidi(input: ArrayBuffer | Uint8Array): MidiAnalysis {
  const data = input instanceof Uint8Array ? input : new Uint8Array(input)
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
  const text = (at: number) => String.fromCharCode(...data.subarray(at, at + 4))
  if (data.length < 14 || text(0) !== 'MThd') throw new MidiError('not a MIDI file')
  const tracks = view.getUint16(10)
  const division = view.getUint16(12)
  if (division & 0x8000) throw new MidiError('SMPTE time division is not supported')
  const result: MidiAnalysis = {
    ticksPerQuarter: division,
    timeSignatures: [],
    tempos: [],
    noteQuarters: [],
  }
  let pos = 8 + view.getUint32(4)
  for (let t = 0; t < tracks; t++) {
    if (pos + 8 > data.length || text(pos) !== 'MTrk') throw new MidiError('malformed track')
    const end = pos + 8 + view.getUint32(pos + 4)
    let i = pos + 8
    let tick = 0
    let status = 0
    const vlq = () => {
      let value = 0
      for (;;) {
        const byte = data[i++]
        value = (value << 7) | (byte & 0x7f)
        if (!(byte & 0x80)) return value
      }
    }
    while (i < end) {
      tick += vlq()
      const byte = data[i]
      if (byte === 0xff) {
        const type = data[i + 1]
        i += 2
        const length = vlq()
        const payload = data.subarray(i, i + length)
        i += length
        const quarter = tick / division
        if (type === 0x51 && length === 3) {
          const micros = (payload[0] << 16) | (payload[1] << 8) | payload[2]
          result.tempos.push({ quarter, bpm: 60_000_000 / micros })
        } else if (type === 0x58 && length >= 2) {
          result.timeSignatures.push({
            quarter,
            numerator: payload[0],
            denominator: 2 ** payload[1],
          })
        }
        continue
      }
      if (byte === 0xf0 || byte === 0xf7) {
        i += 1
        i += vlq()
        continue
      }
      if (byte & 0x80) {
        status = byte
        i += 1
      }
      const kind = status & 0xf0
      const size = kind === 0xc0 || kind === 0xd0 ? 1 : 2
      if (kind === 0x90 && data[i + 1] > 0) result.noteQuarters.push(tick / division)
      i += size
    }
    pos = end
  }
  result.tempos.sort((a, b) => a.quarter - b.quarter)
  result.timeSignatures.sort((a, b) => a.quarter - b.quarter)
  result.noteQuarters.sort((a, b) => a - b)
  return result
}

export type MidiWarning = 'not_4_4' | 'no_notes' | 'no_stacco'

export interface PieceTempo {
  bpm: number
  lengthSteps: number
  tempoChanges: TempoChange[]
  warnings: MidiWarning[]
}

const round = (value: number, digits: number) => Math.round(value * 10 ** digits) / 10 ** digits

/**
 * Piece tempo from a MIDI analysis. The first bar is the stacco: timeline beat = MIDI quarter − 3
 * (start position on the last, silent quarter of the stacco; slow step 1 on the downbeat of bar 2).
 */
export function pieceTempoFromMidi(midi: MidiAnalysis): PieceTempo {
  const warnings: MidiWarning[] = []
  if (midi.timeSignatures.some((ts) => ts.numerator !== 4 || ts.denominator !== 4))
    warnings.push('not_4_4')
  const offset = STACCO_QUARTERS - 1
  // Base BPM: the tempo in force at the start position.
  let base = 120
  for (const t of midi.tempos) if (t.quarter <= offset) base = t.bpm
  const bpm = Math.round(base)
  const tempoChanges: TempoChange[] = []
  let current = bpm
  for (const t of midi.tempos) {
    if (t.quarter <= offset) continue
    const value = Math.round(t.bpm)
    if (value === current) continue
    tempoChanges.push({ beat: round(t.quarter - offset, 3), bpm: value })
    current = value
  }
  const notes = midi.noteQuarters
  if (notes.length === 0) {
    warnings.push('no_notes')
    return { bpm, lengthSteps: 1, tempoChanges, warnings }
  }
  if (notes[0] >= STACCO_QUARTERS || !notes.some((q) => q >= STACCO_QUARTERS))
    warnings.push('no_stacco')
  // The last note falls on the last slow step: slow step k is on beat 2k − 1.
  const lastBeat = notes[notes.length - 1] - offset
  const lengthSteps = Math.max(1, Math.ceil((lastBeat + 1) / 2 - 1e-6))
  return { bpm, lengthSteps, tempoChanges, warnings }
}
