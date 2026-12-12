import { beatToSeconds, secondsToBeat, type TempoSource } from '../domain/tempo'

// Frame planning for the exported animation: one frame every 1/fps seconds of music.
export interface FramePlan {
  /** Beat (absolute in the piece) shown by each frame. */
  beats: number[]
  /** Duration of each frame in seconds. */
  frameSeconds: number
}

/**
 * Frames covering [start, end] (beats) evenly in time, following the tempo map: the last frame
 * always shows the end, and very short ranges still produce at least two frames.
 */
export function planFrames(start: number, end: number, piece: TempoSource, fps: number): FramePlan {
  const t0 = beatToSeconds(piece, start)
  const seconds = Math.max(0, beatToSeconds(piece, end) - t0)
  const count = Math.max(2, Math.ceil(seconds * fps) + 1)
  const frameSeconds = seconds / (count - 1)
  return {
    beats: Array.from({ length: count }, (_, i) =>
      i === count - 1 ? end : secondsToBeat(piece, t0 + i * frameSeconds),
    ),
    frameSeconds: frameSeconds || 1 / fps,
  }
}

/** Eases an angle towards a target like the live athlete view (fraction per 1/30 s). */
export function easeAngle(current: number, target: number, frameSeconds: number): number {
  const delta = ((((target - current) % 360) + 540) % 360) - 180
  if (Math.abs(delta) < 0.5) return target
  const fraction = 1 - Math.pow(1 - 0.15, frameSeconds * 30)
  return (((current + delta * fraction) % 360) + 360) % 360
}

export function safeFileName(name: string): string {
  return name.replace(/[^\p{L}\p{N} ._-]/gu, '_').trim() || 'coreografia'
}
