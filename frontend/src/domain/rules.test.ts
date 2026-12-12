import { describe, expect, it } from 'vitest'
import type { PieceDoc } from '../api/types'
import {
  choreographySeconds,
  meritClassOf,
  nextFreeStep,
  orderedChoreographies,
  positionsFor,
  stepsFor,
} from './rules'

const piece = (starts: Array<[number, number]>): PieceDoc => ({
  id: 'p',
  name: 'p',
  sortOrder: 1,
  section: 'BOTH',
  bpm: 120,
  durationSeconds: 17,
  meritClassOverride: null,
  flagBearersInvolved: false,
  choreographies: starts.map(([startStep, lengthSteps], i) => ({
    id: `c${i}`,
    name: `c${i}`,
    startStep,
    lengthSteps,
    windPace: 'SLOW',
    percussionPace: 'FAST',
    flagBearerPace: 'FAST',
    movements: [],
  })),
})

describe('domain rules', () => {
  it('maps slow steps to fast steps (10 slow = 19 fast)', () => {
    expect(stepsFor('SLOW', 10)).toBe(10)
    expect(stepsFor('FAST', 10)).toBe(19)
    expect(positionsFor('SLOW', 10)).toBe(11)
    expect(positionsFor('FAST', 10)).toBe(20)
  })

  it('computes merit classes of Rev. 34/2026', () => {
    expect(meritClassOf(5.99)).toBeNull()
    expect(meritClassOf(6)).toBe('E')
    expect(meritClassOf(11.99)).toBe('D')
    expect(meritClassOf(15.49)).toBe('C')
    expect(meritClassOf(15.5)).toBe('B')
    expect(meritClassOf(21.5)).toBe('A')
    expect(meritClassOf(60)).toBe('A')
  })

  it('orders choreographies and finds the next free step', () => {
    const p = piece([
      [15, 20],
      [1, 10],
    ])
    expect(orderedChoreographies(p).map((c) => c.startStep)).toEqual([1, 15])
    expect(nextFreeStep(p)).toBe(35)
    expect(nextFreeStep(piece([]))).toBe(1)
  })

  it('derives durations from BPM of the fast step', () => {
    expect(choreographySeconds(10, 120)).toBeCloseTo(9.5)
  })
})
