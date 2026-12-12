import { useEffect } from 'react'
import type { TempoSource } from '../domain/tempo'
import { advance } from './clock'
import { usePlayback } from './playbackStore'

/** Moves the playhead with requestAnimationFrame while playing, stopping at `end`. */
export function usePlaybackClock(piece: TempoSource, end: number) {
  const playing = usePlayback((s) => s.playing)
  useEffect(() => {
    if (!playing) return
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      // The frame timestamp can precede the performance.now() read at start: never go backwards.
      const seconds = Math.min(0.1, Math.max(0, (now - last) / 1000))
      last = now
      const { beat, speed, setBeat, pause } = usePlayback.getState()
      const next = advance(beat, seconds, piece, speed, end)
      setBeat(next.beat)
      if (next.finished) {
        pause()
        return
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing, piece, end])
}
