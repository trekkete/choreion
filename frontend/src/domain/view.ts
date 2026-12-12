// Mapping between field coordinates (metres, y away from the jury) and screen pixels.
// The view rotates the field around `center` by `rotation` degrees (counter-clockwise seen from
// above) and places `center` at the screen anchor (ax, ay).
import type { Point } from './geometry'

export interface View {
  /** Pixels per metre. */
  scale: number
  /** Field point shown at the anchor. */
  center: Point
  /** Screen anchor, usually the middle of the canvas. */
  ax: number
  ay: number
  /** Degrees, counter-clockwise seen from above; 0 = jury at the bottom. */
  rotation: number
}

const rad = (deg: number) => (deg * Math.PI) / 180

export function toScreen(view: View, p: Point): Point {
  const dx = p.x - view.center.x
  const dy = p.y - view.center.y
  const c = Math.cos(rad(view.rotation))
  const s = Math.sin(rad(view.rotation))
  const rx = dx * c - dy * s
  const ry = dx * s + dy * c
  return { x: view.ax + rx * view.scale, y: view.ay - ry * view.scale }
}

export function toWorld(view: View, px: number, py: number): Point {
  const rx = (px - view.ax) / view.scale
  const ry = (view.ay - py) / view.scale
  const c = Math.cos(rad(-view.rotation))
  const s = Math.sin(rad(-view.rotation))
  return { x: view.center.x + rx * c - ry * s, y: view.center.y + rx * s + ry * c }
}

/** Properties of the Konva group that draws the field with this view. */
export function groupTransform(view: View) {
  return {
    x: view.ax,
    y: view.ay,
    scaleX: view.scale,
    scaleY: -view.scale,
    // Konva rotates after scaling (screen space, y down): the field rotation maps to its opposite.
    rotation: -view.rotation,
    offsetX: view.center.x,
    offsetY: view.center.y,
  }
}

/**
 * Rotation that keeps labels upright on screen when placed inside the field group (which is
 * flipped and rotated by the view).
 */
export function uprightRotation(view: View): number {
  return -view.rotation
}

export const FIELD_MARGIN = 2.5
const JURY_SPACE = 1.5

/** Whole field from the jury's point of view. */
export function juryView(
  width: number,
  height: number,
  fieldWidth: number,
  fieldDepth: number,
): View {
  const scale = Math.max(
    1,
    Math.min(
      width / (fieldWidth + 2 * FIELD_MARGIN),
      height / (fieldDepth + 2 * FIELD_MARGIN + JURY_SPACE),
    ),
  )
  return {
    scale,
    center: { x: 0, y: (fieldDepth - JURY_SPACE) / 2 },
    ax: width / 2,
    ay: height / 2,
    rotation: 0,
  }
}

/**
 * Rotation that makes an athlete with the given facing look "up" on the screen, as if the viewer
 * were walking in their shoes. Facing 0 (towards the jury) gives 180: the jury ends up at the top.
 */
export function rotationForFacing(facing: number): number {
  return normalize(180 + facing)
}

export function normalize(deg: number): number {
  const a = deg % 360
  return a < 0 ? a + 360 : a
}

/** Shortest signed difference from `from` to `to`, in (-180, 180]. */
export function angleDelta(from: number, to: number): number {
  const d = normalize(to - from)
  return d > 180 ? d - 360 : d
}

/** Zooms by `factor` keeping the field point under (px, py) still. */
export function zoomAt(
  view: View,
  px: number,
  py: number,
  factor: number,
  minScale: number,
  maxScale: number,
): View {
  const scale = Math.min(maxScale, Math.max(minScale, view.scale * factor))
  const anchorWorld = toWorld(view, px, py)
  const next = { ...view, scale }
  const moved = toWorld(next, px, py)
  return {
    ...next,
    center: {
      x: next.center.x + anchorWorld.x - moved.x,
      y: next.center.y + anchorWorld.y - moved.y,
    },
  }
}

/** Moves the view by a screen delta (dragging the field). */
export function panBy(view: View, dx: number, dy: number): View {
  const a = toWorld(view, view.ax, view.ay)
  const b = toWorld(view, view.ax + dx, view.ay + dy)
  return { ...view, center: { x: view.center.x - (b.x - a.x), y: view.center.y - (b.y - a.y) } }
}

/**
 * Rotation of the jury box inside the field: 0 keeps it aligned with the jury edge (it turns with
 * the field); 180 when that would show the text upside down on screen.
 */
export function juryLabelRotation(viewRotation: number): number {
  const r = normalize(viewRotation)
  return r > 90 && r < 270 ? 180 : 0
}

/**
 * The same mapping as {@link toScreen} as a 2D canvas transform: pass the result to
 * `ctx.setTransform(...)`, then draw in field coordinates (metres).
 */
export function canvasTransform(view: View): [number, number, number, number, number, number] {
  const c = Math.cos(rad(view.rotation))
  const s = Math.sin(rad(view.rotation))
  const k = view.scale
  // x' = k(c·dx − s·dy) + ax, y' = −k(s·dx + c·dy) + ay with d = p − center.
  const a = k * c
  const b = -k * s
  const cc = -k * s
  const d = -k * c
  const e = view.ax - a * view.center.x - cc * view.center.y
  const f = view.ay - b * view.center.x - d * view.center.y
  return [a, b, cc, d, e, f]
}
