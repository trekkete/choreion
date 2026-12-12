// Frame planning for the exported animation: one frame every 1/fps seconds of music.
export interface FramePlan {
  /** Beat (absolute in the piece) shown by each frame. */
  beats: number[]
  /** Duration of each frame in seconds. */
  frameSeconds: number
}

/**
 * Frames covering [start, end] (beats) at the piece BPM: the last frame always shows the end, and
 * very short ranges still produce at least two frames.
 */
export function planFrames(start: number, end: number, bpm: number, fps: number): FramePlan {
  const seconds = Math.max(0, ((end - start) * 60) / bpm)
  const count = Math.max(2, Math.ceil(seconds * fps) + 1)
  const beatsPerFrame = (end - start) / (count - 1)
  return {
    beats: Array.from({ length: count }, (_, i) =>
      i === count - 1 ? end : start + i * beatsPerFrame,
    ),
    frameSeconds: seconds / (count - 1) || 1 / fps,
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
