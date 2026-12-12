import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { createQueryClient } from '../../../app/queryClient'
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
})
