import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { createQueryClient } from '../../../app/queryClient'
import { buildMidi } from '../../../test/midiBuilder'
import { piece as pieceFixture } from '../../../test/fixtures'
import { mockApi } from '../../../test/utils'
import { PieceDialog } from './PieceDialog'

describe('PieceDialog', () => {
  it('derives duration and merit class from slow steps and BPM', async () => {
    const { calls } = mockApi({ 'POST /api/projects/proj/pieces': {} })
    const onClose = vi.fn()
    render(
      <QueryClientProvider client={createQueryClient()}>
        <PieceDialog projectId="proj" piece={null} onClose={onClose} />
      </QueryClientProvider>,
    )
    await userEvent.type(screen.getByLabelText('Nome'), 'Gladiatore')
    const bpm = screen.getByLabelText('BPM')
    await userEvent.clear(bpm)
    await userEvent.type(bpm, '112')
    const steps = screen.getByLabelText('Durata in passi lenti')
    await userEvent.clear(steps)
    await userEvent.type(steps, '20')
    // 20 × 120 / 112 = 21.43 s -> class B.
    expect(screen.getByText(/Durata risultante: 21.43 s/)).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Classe' })).toHaveTextContent('Automatica (B)')

    await userEvent.click(screen.getByRole('button', { name: 'Salva' }))
    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(calls.find((c) => c.method === 'POST')?.body).toMatchObject({
      bpm: 112,
      lengthSteps: 20,
    })
  })

  it('imports BPM, slow steps and tempo changes from a MuseScore MIDI export', async () => {
    const { calls } = mockApi({ 'POST /api/projects/proj/pieces': {} })
    const onClose = vi.fn()
    render(
      <QueryClientProvider client={createQueryClient()}>
        <PieceDialog projectId="proj" piece={null} onClose={onClose} />
      </QueryClientProvider>,
    )
    await userEvent.type(screen.getByLabelText('Nome'), 'Sepol')
    const midi = buildMidi({
      tempos: [
        [0, 175],
        [34, 80],
      ],
      notes: [0, 1, 2, 4, 8, 34, 44],
    })
    await userEvent.upload(
      screen.getByTestId('midi-input'),
      new File([midi], 'Sepol.midi', { type: 'audio/midi' }),
    )

    expect(
      await screen.findByText(/Dal MIDI: 175 BPM, 21 passi lenti, 1 cambio di tempo/),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('BPM', { selector: 'input[value="175"]' })).toBeInTheDocument()
    expect(screen.getByLabelText('Durata in passi lenti')).toHaveValue(21)
    expect(screen.getByLabelText('Dal passo lento')).toHaveValue(16)
    // 31 beats at 175 + 11 at 80 = 18.88 s -> class B.
    expect(screen.getByText(/Durata risultante: 18.88 s/)).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Classe' })).toHaveTextContent('Automatica (B)')

    await userEvent.click(screen.getByRole('button', { name: 'Salva' }))
    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(calls.find((c) => c.method === 'POST')?.body).toMatchObject({
      bpm: 175,
      lengthSteps: 21,
      tempoChanges: [{ beat: 31, bpm: 80 }],
    })
  })

  it('uploads the audio and saves the offset with the piece', async () => {
    const { calls } = mockApi({
      'PUT /api/projects/proj/pieces/p1/audio': {
        pieceId: 'p1',
        fileName: 'Sepol.mp3',
        mime: 'audio/mpeg',
        sizeBytes: 3,
      },
      'PUT /api/projects/proj/pieces/p1': {},
    })
    const onClose = vi.fn()
    render(
      <QueryClientProvider client={createQueryClient()}>
        <PieceDialog projectId="proj" piece={pieceFixture('p1', 1, [])} onClose={onClose} />
      </QueryClientProvider>,
    )
    expect(screen.getByTestId('audio-name')).toHaveTextContent('Nessun audio caricato')
    await userEvent.upload(
      screen.getByTestId('audio-input'),
      new File(['ID3'], 'Sepol.mp3', { type: 'audio/mpeg' }),
    )
    await waitFor(() => expect(screen.getByTestId('audio-name')).toHaveTextContent('Sepol.mp3'))
    expect(calls.some((c) => c.method === 'PUT' && c.path.endsWith('/audio'))).toBe(true)

    const offset = screen.getByLabelText('Scostamento audio (ms)')
    await userEvent.clear(offset)
    await userEvent.type(offset, '50')
    await userEvent.click(screen.getByRole('button', { name: 'Salva' }))
    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(
      calls.find((c) => c.method === 'PUT' && c.path === '/api/projects/proj/pieces/p1')?.body,
    ).toMatchObject({
      audioOffsetMs: 50,
    })
  })
})
