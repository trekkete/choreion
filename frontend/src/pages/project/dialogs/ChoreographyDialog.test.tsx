import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { createQueryClient } from '../../../app/queryClient'
import { choreo, piece } from '../../../test/fixtures'
import { mockApi } from '../../../test/utils'
import { ChoreographyDialog } from './ChoreographyDialog'

// 30 s at 120 BPM = 30 slow steps; the first choreography takes steps 1–10.
const p = piece('p1', 1, [choreo('a', 1, 10)])

function renderDialog(choreography: ReturnType<typeof choreo> | null) {
  const onClose = vi.fn()
  render(
    <QueryClientProvider client={createQueryClient()}>
      <ChoreographyDialog
        projectId="proj"
        piece={p}
        choreography={choreography}
        onClose={onClose}
      />
    </QueryClientProvider>,
  )
  return onClose
}

describe('ChoreographyDialog', () => {
  it('computes the length up to the end of the piece', async () => {
    const { calls } = mockApi({ 'POST /api/projects/proj/pieces/p1/choreographies': { id: 'new' } })
    const onClose = renderDialog(null)
    await userEvent.type(screen.getByLabelText('Nome'), 'Finale')
    const length = screen.getByLabelText('Durata in passi lenti')

    await userEvent.click(screen.getByLabelText('Fino a fine brano (passo lento 30)'))
    // Starts after the first choreography (step 11): 11–30 = 20 steps.
    expect(length).toHaveValue(20)
    expect(length).toBeDisabled()

    const start = screen.getByLabelText('Passo di partenza (lento)')
    await userEvent.clear(start)
    await userEvent.type(start, '16')
    expect(length).toHaveValue(15)

    await userEvent.click(screen.getByRole('button', { name: 'Salva' }))
    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(calls.find((c) => c.method === 'POST')?.body).toMatchObject({
      startStep: 16,
      lengthSteps: 15,
    })
  })

  it('opens with the option on for a choreography that already ends with the piece', () => {
    mockApi({})
    renderDialog(choreo('b', 21, 10))
    expect(screen.getByLabelText('Fino a fine brano (passo lento 30)')).toBeChecked()
  })

  it('cannot go to the end when the start is past it', async () => {
    mockApi({})
    renderDialog(null)
    const start = screen.getByLabelText('Passo di partenza (lento)')
    await userEvent.clear(start)
    await userEvent.type(start, '31')
    expect(screen.getByLabelText(/la partenza è oltre l'ultimo passo/)).toBeDisabled()
  })
})
