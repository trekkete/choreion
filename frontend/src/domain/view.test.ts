import { describe, expect, it } from 'vitest'
import {
  angleDelta,
  juryLabelRotation,
  juryView,
  panBy,
  rotationForFacing,
  toScreen,
  toWorld,
  zoomAt,
  type View,
} from './view'

const base: View = { scale: 20, center: { x: 0, y: 10 }, ax: 400, ay: 300, rotation: 0 }

describe('view', () => {
  it('maps the jury view with y growing upwards', () => {
    expect(toScreen(base, { x: 0, y: 10 })).toEqual({ x: 400, y: 300 })
    expect(toScreen(base, { x: 1, y: 11 })).toEqual({ x: 420, y: 280 })
  })

  it('round-trips with any rotation', () => {
    const v = { ...base, rotation: 37 }
    const p = { x: 3.2, y: -4.5 }
    const s = toScreen(v, p)
    const back = toWorld(v, s.x, s.y)
    expect(back.x).toBeCloseTo(p.x)
    expect(back.y).toBeCloseTo(p.y)
  })

  it('turns the facing direction to the top of the screen', () => {
    for (const facing of [0, 90, 180, 270, 33]) {
      const v = { ...base, center: { x: 0, y: 0 }, rotation: rotationForFacing(facing) }
      const r = (facing * Math.PI) / 180
      const ahead = toScreen(v, { x: -Math.sin(r), y: -Math.cos(r) })
      expect(ahead.x).toBeCloseTo(400)
      expect(ahead.y).toBeCloseTo(300 - 20)
    }
  })

  it('zooms around the pointer and pans', () => {
    const z = zoomAt(base, 500, 250, 2, 1, 100)
    const before = toWorld(base, 500, 250)
    const after = toWorld(z, 500, 250)
    expect(after.x).toBeCloseTo(before.x)
    expect(after.y).toBeCloseTo(before.y)
    const moved = panBy({ ...base, rotation: 90 }, 20, 0)
    expect(toScreen(moved, { x: 0, y: 10 }).x).toBeCloseTo(420)
  })

  it('fits the whole field and measures angles', () => {
    const v = juryView(1000, 800, 28, 22)
    const left = toScreen(v, { x: -14, y: 0 })
    const right = toScreen(v, { x: 14, y: 22 })
    expect(left.x).toBeGreaterThan(0)
    expect(right.x).toBeLessThan(1000)
    expect(right.y).toBeGreaterThan(0)
    expect(angleDelta(350, 10)).toBe(20)
    expect(angleDelta(10, 350)).toBe(-20)
  })

  it('keeps the jury box on the jury edge and readable', () => {
    expect([0, 30, 89, 91, 180, 269, 271, -30].map(juryLabelRotation)).toEqual([
      0, 0, 0, 180, 180, 180, 0, 0,
    ])
  })
})

describe('canvas transform', () => {
  it('matches toScreen for any rotation', async () => {
    const { canvasTransform } = await import('./view')
    for (const rotation of [0, 33, 180, 271]) {
      const v = { scale: 17, center: { x: 2, y: 9 }, ax: 320, ay: 240, rotation }
      const [a, b, c, d, e, f] = canvasTransform(v)
      for (const p of [
        { x: 0, y: 0 },
        { x: -5.5, y: 12.25 },
      ]) {
        const expected = toScreen(v, p)
        expect(a * p.x + c * p.y + e).toBeCloseTo(expected.x)
        expect(b * p.x + d * p.y + f).toBeCloseTo(expected.y)
      }
    }
  })
})
