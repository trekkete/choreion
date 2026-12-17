import { describe, expect, it } from 'vitest'
import type { PieceDoc, ProjectDocument } from '../api/types'
import { nextPublished, publishedSince } from './drafts'
import { buildTracks, positionAt } from './timeline'

const piece = (id: string, extra: Partial<PieceDoc> = {}): PieceDoc => ({
  id,
  name: id.toUpperCase(),
  sortOrder: Number(id.slice(1)),
  section: 'BOTH',
  bpm: 120,
  lengthSteps: 8,
  tempoChanges: [],
  meritClassOverride: null,
  flagBearersInvolved: false,
  choreographies: [],
  ...extra,
})

describe('drafts (#108)', () => {
  it('skips the pieces in progress, to the first published one after (or before)', () => {
    const pieces = [
      piece('p1'),
      piece('p2', { inProgress: true }),
      piece('p3', { inProgress: true }),
      piece('p4'),
    ]
    expect(nextPublished(pieces, 1)?.id).toBe('p4')
    expect(nextPublished(pieces.slice(0, 3), 2)?.id).toBe('p1')
    expect(nextPublished([piece('p1', { inProgress: true })], 0)).toBeNull()
  })

  it('lists what was published after the last visit', () => {
    const pieces = [
      piece('p1', { publishedAt: '2026-12-17T10:00:00Z' }),
      piece('p2', {
        choreographies: [
          {
            id: 'c1',
            name: 'Arco',
            startStep: 1,
            lengthSteps: 4,
            windPace: 'SLOW',
            percussionPace: 'FAST',
            flagBearerPace: 'FAST',
            movements: [],
            publishedAt: '2026-12-18T10:00:00Z',
          },
        ],
      }),
      piece('p3', { inProgress: true, publishedAt: '2026-12-18T10:00:00Z' }),
    ]
    expect(publishedSince(pieces, '2026-12-17T12:00:00Z')).toEqual(['P2 · Arco'])
    expect(publishedSince(pieces, '2026-12-16T00:00:00Z')).toEqual(['P1', 'P2 · Arco'])
  })

  it('a piece in progress keeps the real positions for the next one', () => {
    const doc: ProjectDocument = {
      project: { id: 'x', name: 'x', description: null, settings: {} as never },
      athletes: [{ id: 'a', name: 'A', initial: 'A', category: 'WIND', sortOrder: 0 }],
      pieces: [
        piece('p1', {
          choreographies: [
            {
              id: 'c1',
              name: 'C1',
              startStep: 1,
              lengthSteps: 2,
              windPace: 'SLOW',
              percussionPace: 'FAST',
              flagBearerPace: 'FAST',
              movements: [
                {
                  athleteId: 'a',
                  positions: [
                    { x: 0, y: 0 },
                    { x: 1, y: 0 },
                    { x: 2, y: 0 },
                  ],
                },
              ],
            },
          ],
        }),
        piece('p2', { inProgress: true, carry: [{ athleteId: 'a', position: { x: 9, y: 9 } }] }),
        piece('p3'),
      ],
    }
    const tracks = buildTracks(doc).get('a')
    expect(positionAt(tracks, 2, 0)).toMatchObject({ x: 9, y: 9 })
    expect(positionAt(tracks, 0, 10)).toMatchObject({ x: 2, y: 0 })
  })
})
