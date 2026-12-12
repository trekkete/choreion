import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'
import { useAuth } from './auth/authStore'
import './i18n'
import { useProjectUi } from './pages/project/projectUi'
import { setDesktop } from './test/media'

// jsdom has no ResizeObserver (used by the field canvas).
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver

beforeEach(() => {
  setDesktop(true)
  useAuth.setState({ status: 'unknown', user: null })
  useProjectUi.setState({
    projectId: null,
    mode: 'playback',
    pieceId: null,
    choreographyId: null,
    athleteId: null,
  })
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  localStorage.clear()
})
