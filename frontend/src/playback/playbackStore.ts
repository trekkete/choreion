import { create } from 'zustand'
import type { Scope } from './clock'

export type ViewMode = 'jury' | 'athlete' | 'free'

const SMOOTH_KEY = 'choreion.playback.smooth'

function readSmooth(): boolean {
  try {
    return localStorage.getItem(SMOOTH_KEY) !== 'false'
  } catch {
    return true
  }
}

interface PlaybackState {
  playing: boolean
  /** Absolute beat in the selected piece (fractional while playing). */
  beat: number
  speed: number
  /** Fluid movement (default) or step by step ("a scatti"); remembered in the browser. */
  smooth: boolean
  scope: Scope
  view: ViewMode
  /** Athlete followed by the athlete view and used as focus by the free view. */
  athleteId: string | null
  /** Rotation chosen by the user in the free view (degrees). */
  freeRotation: number
  showPaths: boolean
  /** Bumped to ask the canvas to re-centre the free view on the athlete. */
  focusRequest: number
  init: (defaults: { view: ViewMode; athleteId: string | null }) => void
  play: () => void
  pause: () => void
  stop: (startBeat: number) => void
  setBeat: (beat: number) => void
  setSpeed: (speed: number) => void
  setSmooth: (smooth: boolean) => void
  setScope: (scope: Scope) => void
  setView: (view: ViewMode) => void
  setAthlete: (athleteId: string | null) => void
  rotate: (delta: number) => void
  setShowPaths: (show: boolean) => void
}

export const usePlayback = create<PlaybackState>((set) => ({
  playing: false,
  beat: 0,
  speed: 1,
  smooth: readSmooth(),
  scope: 'piece',
  view: 'jury',
  athleteId: null,
  freeRotation: 0,
  showPaths: false,
  focusRequest: 0,
  init: ({ view, athleteId }) =>
    set({
      playing: false,
      beat: 0,
      scope: 'piece',
      view,
      athleteId,
      freeRotation: 0,
      showPaths: false,
    }),
  play: () => set({ playing: true }),
  pause: () => set({ playing: false }),
  stop: (startBeat) => set({ playing: false, beat: startBeat }),
  // Negative beats are the stacco before the start position (with audio, D73); the bar clamps the range.
  setBeat: (beat) => set({ beat }),
  setSpeed: (speed) => set({ speed }),
  setSmooth: (smooth) => {
    try {
      localStorage.setItem(SMOOTH_KEY, String(smooth))
    } catch {
      // Not persisted: still applies to this session.
    }
    set({ smooth })
  },
  setScope: (scope) => set({ scope, playing: false }),
  setView: (view) => set((s) => ({ view, focusRequest: s.focusRequest + 1 })),
  setAthlete: (athleteId) => set((s) => ({ athleteId, focusRequest: s.focusRequest + 1 })),
  rotate: (delta) => set((s) => ({ freeRotation: (((s.freeRotation + delta) % 360) + 360) % 360 })),
  setShowPaths: (showPaths) => set({ showPaths }),
}))
