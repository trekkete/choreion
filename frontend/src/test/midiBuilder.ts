// Synthetic MIDI files for tests (shape of a MuseScore percussion export).
/** Builds a minimal format-1 MIDI file: one conductor track and one drum track. */
export function buildMidi(opts: {
  tempos: Array<[number, number]>
  notes: number[]
  timeSignature?: [number, number]
}) {
  const ppq = 480
  const vlq = (value: number) => {
    const bytes = [value & 0x7f]
    while ((value >>= 7)) bytes.unshift((value & 0x7f) | 0x80)
    return bytes
  }
  const track = (events: Array<[number, number[]]>) => {
    const body: number[] = []
    let last = 0
    for (const [tick, bytes] of [...events].sort((a, b) => a[0] - b[0])) {
      body.push(...vlq(tick - last), ...bytes)
      last = tick
    }
    body.push(0, 0xff, 0x2f, 0)
    return [
      0x4d,
      0x54,
      0x72,
      0x6b,
      (body.length >>> 24) & 255,
      (body.length >>> 16) & 255,
      (body.length >>> 8) & 255,
      body.length & 255,
      ...body,
    ]
  }
  const [num, den] = opts.timeSignature ?? [4, 4]
  const conductor: Array<[number, number[]]> = [[0, [0xff, 0x58, 4, num, Math.log2(den), 24, 8]]]
  for (const [quarter, bpm] of opts.tempos) {
    const micros = Math.round(60_000_000 / bpm)
    conductor.push([
      quarter * ppq,
      [0xff, 0x51, 3, (micros >> 16) & 255, (micros >> 8) & 255, micros & 255],
    ])
  }
  const drums: Array<[number, number[]]> = [[0, [0xc9, 0]]]
  for (const quarter of opts.notes) {
    drums.push([quarter * ppq, [0x99, 38, 100]])
    drums.push([quarter * ppq + 100, [0x89, 38, 0]])
  }
  const header = [0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 1, 0, 2, ppq >> 8, ppq & 255]
  return new Uint8Array([...header, ...track(conductor), ...track(drums)])
}
