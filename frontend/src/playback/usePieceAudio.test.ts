import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { piece } from '../test/fixtures'
import { usePieceAudio } from './usePieceAudio'

vi.mock('../api/endpoints', async (importOriginal) => {
  const original = await importOriginal<typeof import('../api/endpoints')>()
  return {
    ...original,
    contentApi: {
      ...original.contentApi,
      downloadAudio: async () => ({ blob: new Blob(['x']), filename: 'a.mp3' }),
    },
  }
})

/** Minimal audio element: records whether it is playing. */
class FakeAudio {
  static all: FakeAudio[] = []
  currentTime = 0
  playbackRate = 1
  preload = ''
  preservesPitch = false
  paused = true
  src: string
  constructor(src: string) {
    this.src = src
    FakeAudio.all.push(this)
  }
  play() {
    this.paused = false
    return Promise.resolve()
  }
  pause() {
    this.paused = true
  }
  removeAttribute() {}
  load() {}
}

const sepol = {
  ...piece('p1', 1, []),
  audio: { path: 'audio/p1.mp3', fileName: 'Sepol.mp3', mime: 'audio/mpeg' },
}
const playingCount = () => FakeAudio.all.filter((a) => !a.paused).length

describe('usePieceAudio', () => {
  beforeEach(() => {
    FakeAudio.all = []
    vi.stubGlobal('Audio', FakeAudio)
    URL.createObjectURL = vi.fn(() => 'blob:fake')
    URL.revokeObjectURL = vi.fn()
  })
  afterEach(() => vi.unstubAllGlobals())

  it('never plays more than one track when the audio is switched off and on while playing', async () => {
    const { result, rerender } = renderHook(
      (p: { enabled: boolean }) => usePieceAudio('proj', sepol, p.enabled, true, 1),
      {
        initialProps: { enabled: true },
      },
    )
    await waitFor(() => expect(result.current).not.toBeNull())
    expect(playingCount()).toBe(1)

    for (let i = 0; i < 3; i++) {
      rerender({ enabled: false })
      expect(result.current).toBeNull()
      expect(playingCount()).toBe(0)
      rerender({ enabled: true })
      await waitFor(() => expect(result.current).not.toBeNull())
      expect(playingCount()).toBe(1)
    }
  })

  it('stops the audio on pause and when the component goes away', async () => {
    const { result, rerender, unmount } = renderHook(
      (p: { playing: boolean }) => usePieceAudio('proj', sepol, true, p.playing, 1),
      {
        initialProps: { playing: true },
      },
    )
    await waitFor(() => expect(result.current).not.toBeNull())
    rerender({ playing: false })
    expect(playingCount()).toBe(0)
    rerender({ playing: true })
    expect(playingCount()).toBe(1)
    unmount()
    expect(playingCount()).toBe(0)
  })
})
