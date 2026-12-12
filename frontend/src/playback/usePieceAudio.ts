import { useEffect, useState } from 'react'
import { contentApi } from '../api/endpoints'
import type { PieceDoc } from '../api/types'
import { notify } from '../components/notifyStore'
import { audioTimeOf } from '../domain/audioSync'
import { usePlayback } from './playbackStore'

/** Plays from `seconds` at `rate`. */
function startAudio(element: HTMLAudioElement, seconds: number, rate: number) {
  element.currentTime = Math.max(0, seconds)
  element.playbackRate = rate
  void element.play().catch(() => undefined)
}

function setRate(element: HTMLAudioElement, rate: number) {
  element.playbackRate = rate
}

function stopAudio(element: HTMLAudioElement) {
  element.pause()
}

/** Stops a discarded element and drops its data, so that it can never be heard again. */
function releaseAudio(element: HTMLAudioElement) {
  element.pause()
  element.removeAttribute('src')
  element.load()
}

/**
 * Loads the audio of the piece (authenticated download → object URL) while `enabled` and keeps it
 * in sync with the playback (D73): on every play it restarts from the playhead, follows pause and
 * the speed (pitch preserved). Returns the audio element, used by the clock as reference.
 */
export function usePieceAudio(
  projectId: string | undefined,
  piece: PieceDoc,
  enabled: boolean,
  playing: boolean,
  speed: number,
): HTMLAudioElement | null {
  const key =
    enabled && projectId && piece.audio
      ? `${piece.id}|${piece.audio.path}|${piece.audio.fileName}`
      : null
  const [loaded, setLoaded] = useState<{ key: string; audio: HTMLAudioElement } | null>(null)
  const audio = loaded?.key === key ? loaded.audio : null

  useEffect(() => {
    if (!key || !projectId) return
    let cancelled = false
    let url: string | null = null
    let element: HTMLAudioElement | null = null
    contentApi
      .downloadAudio(projectId, piece.id)
      .then(({ blob }) => {
        if (cancelled) return
        url = URL.createObjectURL(blob)
        element = new Audio(url)
        element.preload = 'auto'
        element.preservesPitch = true
        setLoaded({ key, audio: element })
      })
      .catch(() => notify('Audio non disponibile', 'warning'))
    return () => {
      cancelled = true
      if (element) releaseAudio(element)
      if (url) URL.revokeObjectURL(url)
      // Forget the element: switching the audio on again must load a new one, never reuse this.
      setLoaded(null)
    }
    // piece.id is part of the key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, projectId])

  useEffect(() => {
    if (!audio) return
    if (!playing) {
      stopAudio(audio)
      return
    }
    startAudio(audio, audioTimeOf(piece, usePlayback.getState().beat), speed)
    // Whatever replaces this element (or unmounts) must not leave it playing.
    return () => stopAudio(audio)
    // Restart only on play/pause; speed changes are applied below without seeking.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audio, playing])

  useEffect(() => {
    if (audio) setRate(audio, speed)
  }, [audio, speed])

  return audio
}
