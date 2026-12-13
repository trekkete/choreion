import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../test/utils'
import { usePlayback } from '../playback/playbackStore'
import { choreo, documentWith, piece } from '../test/fixtures'
import { ExportDialog } from './ExportDialog'

const encodeMock = vi.fn(async (job: unknown) => {
  void job
  return new Blob(['GIF89a'], { type: 'image/gif' })
})
vi.mock('./encoders', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./encoders')>()),
  encode: (job: unknown) => encodeMock(job),
}))
const saveMock = vi.fn(async (...args: unknown[]) => {
  void args
})
vi.mock('../pages/project/fileSave', () => ({
  saveFile: (...args: unknown[]) => saveMock(...args),
}))

const p = piece('p1', 1, [choreo('a', 1, 10)])
const doc = documentWith([p])

describe('ExportDialog', () => {
  beforeEach(() => {
    encodeMock.mockClear()
    saveMock.mockClear()
    usePlayback.getState().init({ view: 'jury', athleteId: null })
  })

  it('offers GIF without WebCodecs and exports the selected choreography', async () => {
    const onClose = vi.fn()
    renderWithProviders(
      <ExportDialog
        doc={doc}
        piece={p}
        pieceIndex={0}
        choreography={p.choreographies[0]}
        highlightId={null}
        onClose={onClose}
      />,
    )
    // jsdom has no VideoEncoder: only the GIF is available.
    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: 'Formato' })).toHaveTextContent('GIF animata'),
    )

    await userEvent.click(screen.getByRole('combobox', { name: 'Cosa esportare' }))
    await userEvent.click(screen.getByRole('option', { name: 'Solo la coreografia 1: a' }))
    await userEvent.click(screen.getByRole('button', { name: 'Esporta' }))

    await waitFor(() => expect(onClose).toHaveBeenCalled())
    const job = encodeMock.mock.calls[0][0] as {
      format: string
      width: number
      fps: number
      plan: { beats: number[] }
    }
    expect(job).toMatchObject({ format: 'gif', width: 640, fps: 12 })
    // Choreography a: beats 0–19 at 120 BPM = 9.5 s -> 115 frames at 12 fps, last on beat 19.
    expect(job.plan.beats).toHaveLength(115)
    expect(job.plan.beats.at(-1)).toBe(19)
    expect(saveMock).toHaveBeenCalledWith(
      expect.any(Blob),
      'p1 - 1 a.gif',
      expect.objectContaining({ accept: { 'image/gif': ['.gif'] } }),
    )
  })
})
