import { describe, expect, it } from 'vitest'
import { easeAngle, planFrames, safeFileName } from './plan'

describe('export plan', () => {
  it('spreads frames over the music time', () => {
    // 19 beats at 120 BPM = 9.5 s; at 10 fps = 96 frames, last on the end beat.
    const plan = planFrames(0, 19, { bpm: 120 }, 10)
    expect(plan.beats).toHaveLength(96)
    expect(plan.beats[0]).toBe(0)
    expect(plan.beats.at(-1)).toBe(19)
    expect(plan.frameSeconds).toBeCloseTo(0.1)
    expect(planFrames(5, 5, { bpm: 120 }, 10).beats).toHaveLength(2)
  })

  it('eases angles the short way round', () => {
    expect(easeAngle(350, 10, 1 / 30)).toBeGreaterThan(350)
    expect(easeAngle(10, 350, 1 / 30)).toBeLessThan(10)
    expect(easeAngle(90, 90.2, 1 / 30)).toBe(90.2)
  })

  it('makes safe file names', () => {
    expect(safeFileName('Gladiatore / 1: Apertura')).toBe('Gladiatore _ 1_ Apertura')
  })
})

describe('gif delays', () => {
  it('rounds cumulatively to hundredths so the total is exact', async () => {
    const { gifDelaysMs } = await import('./encoders')
    // 12 fps: 83.3 ms per frame -> 80/80/90... summing to exactly 1000 ms for 12 frames.
    const delays = gifDelaysMs(12, 1 / 12)
    expect(delays.every((d) => d % 10 === 0)).toBe(true)
    expect(delays.reduce((a, b) => a + b, 0)).toBe(1000)
  })
})
