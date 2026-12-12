import type { ChoreographyDoc, PieceDoc, ProjectDocument, ProjectSettings } from '../api/types'

export const settings: ProjectSettings = {
  fieldWidth: 28,
  fieldDepth: 22,
  snapStep: 0.5,
  gridVisible: true,
  gridSize: 2.5,
  categoryColors: { FLAG_BEARER: '#F2C744', WIND: '#F07F2C', PERCUSSION: '#1FB36A' },
}

export function choreo(
  id: string,
  startStep: number,
  lengthSteps: number,
  movements: ChoreographyDoc['movements'] = [],
): ChoreographyDoc {
  return {
    id,
    name: id,
    startStep,
    lengthSteps,
    windPace: 'SLOW',
    percussionPace: 'FAST',
    flagBearerPace: 'FAST',
    movements,
  }
}

export function piece(
  id: string,
  sortOrder: number,
  choreographies: ChoreographyDoc[],
  flagBearersInvolved = false,
): PieceDoc {
  return {
    id,
    name: id,
    sortOrder,
    section: 'BOTH',
    bpm: 120,
    lengthSteps: 30,
    tempoChanges: [],
    meritClassOverride: null,
    flagBearersInvolved,
    choreographies,
  }
}

/** Straight path along x with `count` positions. */
export function straight(count: number, x0: number, y: number, dx: number) {
  return Array.from({ length: count }, (_, i) => ({ x: x0 + dx * i, y }))
}

export function documentWith(pieces: PieceDoc[]): ProjectDocument {
  return {
    project: { id: 'p', name: 'p', description: null, settings },
    athletes: [
      { id: 'w1', name: 'Chiara', initial: 'C', category: 'WIND', sortOrder: 1 },
      { id: 'w2', name: 'Giulia', initial: 'G', category: 'WIND', sortOrder: 2 },
      { id: 'd1', name: 'Tommaso', initial: 'T', category: 'PERCUSSION', sortOrder: 1 },
    ],
    pieces,
  }
}
