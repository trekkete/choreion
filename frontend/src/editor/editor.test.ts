import { beforeEach, describe, expect, it } from 'vitest'
import type { Position } from '../api/types'
import { choreo, documentWith, piece, straight } from '../test/fixtures'
import { effectiveDocument, movementKey, movementOf, useEditor } from './editorStore'
import {
  decisiveRange,
  distributeMovement,
  editContext,
  faceJuryOnArrival,
  fitPath,
  groupEntries,
  indexAfterSlowSteps,
  presetRange,
  setMovements,
  startOf,
  withArrivalFacing,
} from './operations'

const doc = documentWith([
  piece('p1', 1, [
    choreo('a', 1, 4, [{ athleteId: 'w1', positions: straight(5, 0, 5, 1) }]),
    choreo('b', 10, 2, [{ athleteId: 'w1', positions: straight(3, 4, 5, -1) }]),
  ]),
])

describe('editor store', () => {
  beforeEach(() => useEditor.getState().reset())

  it('overlays pending changes and supports undo/redo', () => {
    const ctx = editContext(doc, 'p1', 'a')!
    useEditor
      .getState()
      .apply(setMovements(ctx, [{ athleteId: 'w2', positions: straight(5, 0, 8, 1) }], 'draw'))
    let effective = effectiveDocument(doc, useEditor.getState().pending)
    expect(movementOf(effective, 'a', 'w2')).toHaveLength(5)
    expect(useEditor.getState().dirty).toEqual([movementKey('a', 'w2')])

    useEditor.getState().undo()
    effective = effectiveDocument(doc, useEditor.getState().pending)
    expect(movementOf(effective, 'a', 'w2')).toBeNull()
    useEditor.getState().redo()
    expect(
      movementOf(effectiveDocument(doc, useEditor.getState().pending), 'a', 'w2'),
    ).toHaveLength(5)
  })

  it('confirms saved values but keeps values changed again meanwhile', () => {
    const key = movementKey('a', 'w2')
    const first = straight(5, 0, 8, 1)
    useEditor.getState().apply({ label: 'x', changes: [{ key, before: null, after: first }] })
    const sent = { [key]: first }
    const second = straight(5, 0, 9, 1)
    useEditor.getState().apply({ label: 'y', changes: [{ key, before: first, after: second }] })
    useEditor.getState().confirm(sent)
    expect(useEditor.getState().pending[key]).toBe(second)
    expect(useEditor.getState().dirty).toEqual([key])
    useEditor.getState().confirm({ [key]: second })
    expect(useEditor.getState().pending).toEqual({})
    expect(useEditor.getState().dirty).toEqual([])
  })
})

describe('editing operations', () => {
  it('locks the start to the end of the previous movement', () => {
    expect(startOf(editContext(doc, 'p1', 'b')!, 'w1')).toEqual({
      point: { x: 4, y: 5 },
      locked: true,
    })
    expect(startOf(editContext(doc, 'p1', 'a')!, 'w1')).toEqual({
      point: { x: 0, y: 5 },
      locked: false,
    })
    expect(startOf(editContext(doc, 'p1', 'a')!, 'w2')).toBeNull()
  })

  it('reconnects the next movement when the end changes', () => {
    const ctx = editContext(doc, 'p1', 'a')!
    const command = setMovements(
      ctx,
      [{ athleteId: 'w1', positions: straight(5, 0, 5, 2) }],
      'draw',
    )
    expect(command.changes).toHaveLength(2)
    const next = command.changes.find((c) => c.key === movementKey('b', 'w1'))!
    expect(next.after![0]).toEqual({ x: 8, y: 5 })
    expect(next.after!.slice(1)).toEqual(straight(3, 4, 5, -1).slice(1))
  })

  it('reconnects to the previous end when a movement is deleted', () => {
    const ctx = editContext(doc, 'p1', 'a')!
    const command = setMovements(ctx, [{ athleteId: 'w1', positions: null }], 'delete')
    // No previous movement: the next one keeps its start.
    expect(command.changes).toHaveLength(1)
  })

  it('applies a shape to the whole group from each start', () => {
    const withTwo = documentWith([
      piece('p1', 1, [
        choreo('a', 1, 2, [
          { athleteId: 'w1', positions: straight(3, 0, 5, 1) },
          { athleteId: 'w2', positions: straight(3, 0, 7, 1) },
        ]),
        choreo('b', 5, 2),
      ]),
    ])
    const ctx = editContext(withTwo, 'p1', 'b')!
    const entries = groupEntries(ctx, 'w1', straight(3, 2, 5, 0.5), ['w1', 'w2'])
    expect(entries).toHaveLength(2)
    expect(entries[1].positions[0]).toEqual({ x: 2, y: 7 })
    expect(entries[1].positions[2]).toEqual({ x: 3, y: 7 })
  })

  it('fits a drawn path to the locked start and the step count', () => {
    const ctx = editContext(doc, 'p1', 'b')!
    const fitted = fitPath(ctx, 'w1', [
      { x: 0, y: 0 },
      { x: 0, y: 4 },
    ])!
    expect(fitted).toHaveLength(3)
    expect(fitted[0]).toEqual({ x: 4, y: 5 })
    expect(fitted[2]).toEqual({ x: 4, y: 9 })
  })
})

describe('movement distribution (D74)', () => {
  const longDoc = documentWith([
    piece('p1', 1, [
      choreo('a', 1, 8, [
        { athleteId: 'w1', positions: straight(9, 0, 5, 0.5) },
        { athleteId: 'd1', positions: straight(16, 0, 8, 0.2) },
      ]),
    ]),
  ])

  it('maps slow steps to position indices for both paces', () => {
    expect([0, 1, 4, 8].map((s) => indexAfterSlowSteps(9, 8, s))).toEqual([0, 1, 4, 8])
    expect([0, 1, 4, 8].map((s) => indexAfterSlowSteps(16, 8, s))).toEqual([0, 1, 7, 15])
  })

  it('offers presets and a decisive range at a natural stride', () => {
    expect(presetRange('all', 8)).toEqual([0, 8])
    expect(presetRange('start', 8)).toEqual([0, 4])
    expect(presetRange('middle', 8)).toEqual([2, 6])
    expect(presetRange('end', 8)).toEqual([4, 8])
    // 3 m at 1 m per step: 3 steps centred among 8.
    expect(decisiveRange(straight(9, 0, 0, 3 / 8), 1)).toEqual({ from: 2, to: 5 })
  })

  it('moves in the chosen slow steps and arrives facing the jury', () => {
    const ctx = editContext(longDoc, 'p1', 'a')!
    const wind = distributeMovement(ctx, 'w1', { range: [2, 6], drift: 0, faceJury: true })!
    expect(wind.map((p) => p.x)).toEqual([0, 0, 0, 1, 2, 3, 4, 4, 4])
    expect(wind.slice(6).every((p) => p.facing === 0)).toBe(true)
    expect(wind[3].facing).toBeUndefined()
    const drum = distributeMovement(ctx, 'd1', { range: [2, 6], drift: 0, faceJury: false })!
    expect(drum).toHaveLength(16)
    expect(drum[3].x).toBe(0)
    expect(drum[11].x).toBeCloseTo(3)
    expect(drum.some((p) => p.facing !== undefined)).toBe(false)
  })

  it('makes drawn paths end facing the jury when enabled', () => {
    const path = [...straight(3, 0, 0, 1), { x: 2, y: 0 }]
    expect(faceJuryOnArrival(path).map((p) => p.facing)).toEqual([undefined, undefined, 0, 0])
    expect(
      faceJuryOnArrival([
        { x: 0, y: 0 },
        { x: 1, y: 0, facing: 90 },
      ])[1].facing,
    ).toBe(90)
    const entries = [{ athleteId: 'w1', positions: straight(2, 0, 0, 1) }]
    expect(withArrivalFacing(entries, false)).toBe(entries)
    expect((withArrivalFacing(entries, true)[0].positions[1] as Position).facing).toBe(0)
  })
})
