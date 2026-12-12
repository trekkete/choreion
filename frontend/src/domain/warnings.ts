// Non-blocking checks inspired by the Regolamento Tecnico FISB Rev. 34/2026 (8.2.1).
import type { AthleteCategory, ProjectDocument } from '../api/types'
import { distance, samePoint } from './geometry'
import { isVisibleIn } from './rules'
import {
  beatCount,
  buildTracks,
  positionAt,
  previousTrack,
  startBeat,
  type Track,
} from './timeline'

export const MIN_DISPLACEMENT_M = 1
export const MIN_SLOW_STEPS = 4
export const MIN_DISTANCE_M = 0.6
export const STILL_ATHLETES_ALLOWED_PER_SECTION = 2

export type WarningCode =
  | 'too_short'
  | 'short_displacement'
  | 'section_not_moving'
  | 'collision'
  | 'out_of_field'
  | 'discontinuity'

export interface Warning {
  code: WarningCode
  severity: 'warning' | 'error'
  athleteIds: string[]
  /** Values for the translated message. */
  params: Record<string, string | number>
}

const SECTIONS: AthleteCategory[] = ['WIND', 'PERCUSSION']

export function choreographyWarnings(
  doc: ProjectDocument,
  pieceId: string,
  choreographyId: string,
): Warning[] {
  const pieces = [...doc.pieces].sort((a, b) => a.sortOrder - b.sortOrder)
  const pieceIndex = pieces.findIndex((p) => p.id === pieceId)
  const piece = pieces[pieceIndex]
  const choreography = piece?.choreographies.find((c) => c.id === choreographyId)
  if (!piece || !choreography) return []
  const tracks = buildTracks(doc)
  const initials = new Map(doc.athletes.map((a) => [a.id, a.initial]))
  const name = (id: string) => initials.get(id) ?? '?'
  const warnings: Warning[] = []
  const settings = doc.project.settings
  const movers = new Set(choreography.movements.map((m) => m.athleteId))

  if (choreography.lengthSteps < MIN_SLOW_STEPS) {
    warnings.push({
      code: 'too_short',
      severity: 'warning',
      athleteIds: [],
      params: { min: MIN_SLOW_STEPS },
    })
  }

  // Displacement of every mover (start -> end).
  const shortMovers: string[] = []
  for (const m of choreography.movements) {
    const d = distance(m.positions[0], m.positions[m.positions.length - 1])
    if (d < MIN_DISPLACEMENT_M) shortMovers.push(m.athleteId)
  }
  if (shortMovers.length > 0) {
    warnings.push({
      code: 'short_displacement',
      severity: 'warning',
      athleteIds: shortMovers,
      params: { names: shortMovers.map(name).join(', '), min: MIN_DISPLACEMENT_M },
    })
  }

  // A section that moves must move as a whole, except at most 2 athletes (who must rotate >= 90°).
  for (const section of SECTIONS) {
    const members = doc.athletes.filter((a) => a.category === section)
    const moving = members.filter((a) => movers.has(a.id) && !shortMovers.includes(a.id))
    if (moving.length === 0 || moving.length === members.length) continue
    const still = members.filter((a) => !moving.includes(a))
    warnings.push({
      code: 'section_not_moving',
      severity: still.length > STILL_ATHLETES_ALLOWED_PER_SECTION ? 'error' : 'warning',
      athleteIds: still.map((a) => a.id),
      params: { names: still.map((a) => a.initial).join(', '), count: still.length },
    })
  }

  // Collisions and out-of-field positions over every beat of the choreography.
  const visible = doc.athletes.filter((a) => isVisibleIn(a.category, piece))
  const reported = new Set<string>()
  const outside = new Set<string>()
  const halfWidth = settings.fieldWidth / 2
  for (let b = 0; b <= beatCount(choreography); b++) {
    const beat = startBeat(choreography) + b
    const placed = visible
      .map((a) => ({ id: a.id, p: positionAt(tracks.get(a.id), pieceIndex, beat) }))
      .filter((x): x is { id: string; p: NonNullable<typeof x.p> } => x.p !== null)
    for (const { id, p } of placed) {
      if (
        movers.has(id) &&
        (Math.abs(p.x) > halfWidth + 1e-6 || p.y < -1e-6 || p.y > settings.fieldDepth + 1e-6)
      ) {
        outside.add(id)
      }
    }
    for (let i = 0; i < placed.length; i++) {
      for (let j = i + 1; j < placed.length; j++) {
        const a = placed[i]
        const c = placed[j]
        if (!movers.has(a.id) && !movers.has(c.id)) continue
        const key = a.id < c.id ? `${a.id}|${c.id}` : `${c.id}|${a.id}`
        if (!reported.has(key) && distance(a.p, c.p) < MIN_DISTANCE_M) {
          reported.add(key)
          warnings.push({
            code: 'collision',
            severity: 'warning',
            athleteIds: [a.id, c.id],
            params: { names: `${name(a.id)} – ${name(c.id)}`, step: b, min: MIN_DISTANCE_M },
          })
        }
      }
    }
  }
  if (outside.size > 0) {
    warnings.push({
      code: 'out_of_field',
      severity: 'warning',
      athleteIds: [...outside],
      params: { names: [...outside].map(name).join(', ') },
    })
  }

  // Each movement should start where the previous one ended.
  const broken: string[] = []
  for (const m of choreography.movements) {
    const prev: Track | null = previousTrack(tracks.get(m.athleteId), pieceIndex, choreography)
    if (prev && !samePoint(prev.positions[prev.positions.length - 1], m.positions[0], 0.01))
      broken.push(m.athleteId)
  }
  if (broken.length > 0) {
    warnings.push({
      code: 'discontinuity',
      severity: 'error',
      athleteIds: broken,
      params: { names: broken.map(name).join(', ') },
    })
  }
  return warnings
}
