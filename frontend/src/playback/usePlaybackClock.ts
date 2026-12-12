import { useEffect } from 'react'
import { beatOfAudioTime, type AudioAligned } from '../domain/audioSync'
import { advance } from './clock'
import { usePlayback } from './playbackStore'

/**
 * Moves the playhead with requestAnimationFrame while playing, stopping at `end`. While the piece
 * audio plays it is the reference clock (no drift between music and movements, D73).
 */
export function usePlaybackClock(
  piece: AudioAligned,
  end: number,
  audio: HTMLAudioElement | null = null,
) {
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
      const next =
        audio && !audio.paused && !audio.ended
          ? (() => {
              const heard = beatOfAudioTime(piece, audio.currentTime)
              return heard >= end ? { beat: end, finished: true } : { beat: heard, finished: false }
            })()
          : advance(beat, seconds, piece, speed, end)
      setBeat(next.beat)
      if (next.finished) {
        pause()
        return
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing, piece, end, audio])
}
