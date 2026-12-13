import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../test/utils'
import { choreo, documentWith, piece, straight } from '../test/fixtures'
import { DistributeDialog } from './DistributeDialog'
import { effectiveDocument, movementOf, useEditor } from './editorStore'
import { editContext } from './operations'

const doc = documentWith([
  piece('p1', 1, [choreo('a', 1, 8, [{ athleteId: 'w1', positions: straight(9, 0, 5, 0.5) }])]),
])

describe('DistributeDialog', () => {
  beforeEach(() => useEditor.getState().reset())

  it('concentrates the movement of the selection in the chosen part of the choreography', async () => {
    const onClose = vi.fn()
    renderWithProviders(
      <DistributeDialog ctx={editContext(doc, 'p1', 'a')!} athleteIds={['w1']} onClose={onClose} />,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Fine' }))
    expect(screen.getByText('Si muove dal passo lento 4 al 8')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Applica' }))
    const path = movementOf(effectiveDocument(doc, useEditor.getState().pending), 'a', 'w1')!
    expect(path.map((p) => p.x)).toEqual([0, 0, 0, 0, 0, 1, 2, 3, 4])
    expect(path[8].facing).toBe(0)
    expect(onClose).toHaveBeenCalled()
    // Undoable like every other edit.
    useEditor.getState().undo()
    expect(movementOf(effectiveDocument(doc, useEditor.getState().pending), 'a', 'w1')![1].x).toBe(
      0.5,
    )
  })
})
