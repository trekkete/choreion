import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders, setDesktop } from '../test/utils'
import { choreo, documentWith, piece } from '../test/fixtures'
import { PlaybackBar } from './PlaybackBar'
import { usePlayback } from './playbackStore'

const p = piece('p', 1, [choreo('a', 1, 10), choreo('b', 15, 20)])
const doc = documentWith([p])

describe('PlaybackBar', () => {
  beforeEach(() => usePlayback.getState().init({ view: 'jury', athleteId: null }))

  it('steps through beats and shows slow step, beat and running choreography', async () => {
    renderWithProviders(<PlaybackBar piece={p} choreography={null} athletes={doc.athletes} />)
    const counter = screen.getByTestId('playback-counter')
    expect(counter).toHaveTextContent('Passo lento 0 · battito 0 · 0:00.0 · coreografia 1: a')
    await userEvent.click(screen.getByRole('button', { name: 'Passo successivo' }))
    await userEvent.click(screen.getByRole('button', { name: 'Passo successivo' }))
    await userEvent.click(screen.getByRole('button', { name: 'Passo successivo' }))
    // Beat 3 = slow step 2, 1.5 s at 120 BPM.
    expect(counter).toHaveTextContent('Passo lento 2 · battito 3 · 0:01.5')
    act(() => usePlayback.getState().setBeat(22))
    expect(counter).toHaveTextContent('pausa')
    // Beats before the start position are the stacco (audio lead-in).
    act(() => usePlayback.getState().setBeat(-2))
    expect(usePlayback.getState().beat).toBe(-2)
  })

  it('plays only the selected choreography in choreography scope', async () => {
    renderWithProviders(
      <PlaybackBar piece={p} choreography={p.choreographies[1]} athletes={doc.athletes} />,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Coreografia' }))
    expect(usePlayback.getState().scope).toBe('choreography')
    await userEvent.click(screen.getByRole('button', { name: 'Riproduci' }))
    // The playhead jumps to the start of the choreography (slow step 15 = beat 28).
    expect(usePlayback.getState().beat).toBeGreaterThanOrEqual(28)
    expect(usePlayback.getState().beat).toBeLessThan(29)
    expect(usePlayback.getState().playing).toBe(true)
    await userEvent.click(
      screen.getByRole('button', { name: 'Stop (torna all’inizio)'.replace('’', "'") }),
    )
    expect(usePlayback.getState()).toMatchObject({ playing: false, beat: 28 })
  })

  it('advances with the clock while playing', async () => {
    let now = 0
    const callbacks: FrameRequestCallback[] = []
    vi.stubGlobal('performance', { now: () => now })
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => callbacks.push(cb))
    vi.stubGlobal('cancelAnimationFrame', () => undefined)
    renderWithProviders(<PlaybackBar piece={p} choreography={null} athletes={doc.athletes} />)
    await userEvent.click(screen.getByRole('button', { name: 'Riproduci' }))
    // Two frames 50 ms apart at 120 BPM = 0.1 beat.
    act(() => {
      now = 50
      callbacks.shift()?.(now)
    })
    act(() => {
      now = 100
      callbacks.shift()?.(now)
    })
    expect(usePlayback.getState().beat).toBeCloseTo(0.2)
  })

  it('on a phone keeps the athlete arrows and list together and the views full width', () => {
    setDesktop(false)
    usePlayback.getState().init({ view: 'athlete', athleteId: doc.athletes[0].id })
    renderWithProviders(<PlaybackBar piece={p} choreography={null} athletes={doc.athletes} />)
    const previous = screen.getByRole('button', { name: 'Atleta precedente' })
    const next = screen.getByRole('button', { name: 'Atleta successivo' })
    const list = screen.getByRole('combobox', { name: 'Atleta' })
    const row = previous.parentElement!
    expect(row).toContainElement(next)
    expect(row).toContainElement(list)
    expect(getComputedStyle(row).flexWrap).toBe('nowrap')
    expect(screen.getByRole('button', { name: 'Giuria' })).toHaveClass('MuiToggleButton-fullWidth')
  })
})
