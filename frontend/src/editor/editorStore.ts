// Working state of the movement editor: unsaved changes overlaid on the server document,
// undo/redo history, current tool and step (D52: undo/redo with drawing).
import { create } from 'zustand'
import type { Position, ProjectDocument } from '../api/types'
import type { FormationSpec } from '../domain/formations'
import type { Point } from '../domain/geometry'

/** `${choreographyId}|${athleteId}` */
export type MovementKey = string

export const movementKey = (choreographyId: string, athleteId: string): MovementKey =>
  `${choreographyId}|${athleteId}`

export function parseKey(key: MovementKey): { choreographyId: string; athleteId: string } {
  const [choreographyId, athleteId] = key.split('|')
  return { choreographyId, athleteId }
}

/** null = movement deleted. */
export type MovementValue = Position[] | null

export interface Change {
  key: MovementKey
  before: MovementValue
  after: MovementValue
}

export interface Command {
  label: string
  changes: Change[]
}

export type Tool =
  'select' | 'steps' | 'freehand' | 'line' | 'curve' | 'clone' | 'mirror' | 'rotate' | 'formation'

const HISTORY_LIMIT = 200

interface EditorState {
  /** Local values not yet confirmed by the server. */
  pending: Record<MovementKey, MovementValue>
  /** Keys whose pending value still has to be sent. */
  dirty: MovementKey[]
  history: Command[]
  future: Command[]
  tool: Tool
  snap: boolean
  /** Current beat inside the selected choreography (0 = start positions). */
  beat: number
  /** Athletes selected together with the primary one (group editing). */
  group: string[]
  /** Step of the primary athlete's movement selected with the select tool. */
  stepIndex: number | null
  /** Rotation tool: degrees, positive = counter-clockwise seen from above. */
  angle: number
  /** Formation tool settings (the centre comes from the click). */
  formation: Omit<FormationSpec, 'center'>
  /** New paths end facing the jury (D74). */
  faceJury: boolean
  /** Custom formation chosen in the formation tool (#101). */
  customFormationId: string | null
  /** Places being drawn for a new custom formation (null = not drawing). */
  formationDraft: Point[] | null
  /** The formation tool builds regulation-aware paths (#102) instead of straight lines. */
  plannedPaths: boolean
  /** The program chooses who goes where in a formation; false = the editor does (#116, default). */
  autoAssign: boolean
  /** A formation being placed by hand: its places and, for each athlete, the chosen place. */
  placing: FormationPlacing | null
  reset: () => void
  apply: (command: Command) => void
  undo: () => void
  redo: () => void
  setTool: (tool: Tool) => void
  setSnap: (snap: boolean) => void
  setBeat: (beat: number) => void
  setGroup: (ids: string[]) => void
  setStepIndex: (index: number | null) => void
  toggleGroup: (id: string) => void
  setAngle: (angle: number) => void
  setFormation: (formation: Omit<FormationSpec, 'center'>) => void
  setFaceJury: (faceJury: boolean) => void
  setCustomFormationId: (id: string | null) => void
  setFormationDraft: (points: Point[] | null) => void
  setPlannedPaths: (planned: boolean) => void
  setAutoAssign: (auto: boolean) => void
  setPlacing: (placing: FormationPlacing | null) => void
  /** Called after a successful save of `sent` values. */
  confirm: (sent: Record<MovementKey, MovementValue>) => void
  /** Drops local values for keys that the server refused. */
  discard: (keys: MovementKey[]) => void
}

function withValues(state: EditorState, changes: Change[], pick: 'before' | 'after') {
  const pending = { ...state.pending }
  const dirty = new Set(state.dirty)
  for (const change of changes) {
    pending[change.key] = change[pick]
    dirty.add(change.key)
  }
  return { pending, dirty: [...dirty] }
}

/** A formation placed by hand (#116): places, athletes in selection order, chosen place per athlete. */
export interface FormationPlacing {
  targets: Point[]
  order: string[]
  assigned: Record<string, number>
}

/** The athlete whose place is asked now: the first one without a place. */
export function currentOfPlacing(placing: FormationPlacing): string | null {
  return placing.order.find((id) => placing.assigned[id] === undefined) ?? null
}

export const useEditor = create<EditorState>((set, get) => ({
  pending: {},
  dirty: [],
  history: [],
  future: [],
  tool: 'steps',
  snap: true,
  beat: 0,
  group: [],
  stepIndex: null,
  angle: 90,
  formation: { kind: 'line', spacing: 1.5, rotation: 0, columns: 4, sweep: 180 },
  faceJury: true,
  customFormationId: null,
  formationDraft: null,
  plannedPaths: true,
  autoAssign: false,
  placing: null,
  reset: () =>
    set({
      pending: {},
      dirty: [],
      history: [],
      future: [],
      beat: 0,
      group: [],
      stepIndex: null,
      formationDraft: null,
      placing: null,
    }),
  apply: (command) => {
    if (command.changes.length === 0) return
    set((s) => ({
      ...withValues(s, command.changes, 'after'),
      history: [...s.history, command].slice(-HISTORY_LIMIT),
      future: [],
    }))
  },
  undo: () => {
    const command = get().history.at(-1)
    if (!command) return
    set((s) => ({
      ...withValues(s, command.changes, 'before'),
      history: s.history.slice(0, -1),
      future: [command, ...s.future],
    }))
  },
  redo: () => {
    const command = get().future[0]
    if (!command) return
    set((s) => ({
      ...withValues(s, command.changes, 'after'),
      history: [...s.history, command],
      future: s.future.slice(1),
    }))
  },
  setTool: (tool) => set({ tool, placing: null }),
  setSnap: (snap) => set({ snap }),
  setBeat: (beat) => set({ beat: Math.max(0, beat) }),
  setGroup: (group) => set({ group }),
  setStepIndex: (stepIndex) => set({ stepIndex }),
  toggleGroup: (id) =>
    set((s) => ({
      group: s.group.includes(id) ? s.group.filter((g) => g !== id) : [...s.group, id],
    })),
  setAngle: (angle) => set({ angle }),
  setFormation: (formation) => set({ formation }),
  setFaceJury: (faceJury) => set({ faceJury }),
  setCustomFormationId: (customFormationId) => set({ customFormationId }),
  setFormationDraft: (formationDraft) => set({ formationDraft }),
  setPlannedPaths: (plannedPaths) => set({ plannedPaths }),
  setAutoAssign: (autoAssign) => set({ autoAssign, placing: null }),
  setPlacing: (placing) => set({ placing }),
  confirm: (sent) =>
    set((s) => {
      const pending = { ...s.pending }
      for (const [key, value] of Object.entries(sent)) {
        // Keep values changed again while the request was in flight.
        if (pending[key] === value) delete pending[key]
      }
      // A key stays dirty only if it was changed again after being sent.
      return { pending, dirty: s.dirty.filter((k) => !(k in sent) || k in pending) }
    }),
  discard: (keys) =>
    set((s) => {
      const pending = { ...s.pending }
      for (const key of keys) delete pending[key]
      return { pending, dirty: s.dirty.filter((k) => !keys.includes(k)) }
    }),
}))

/** The server document with the local changes applied. */
export function effectiveDocument(
  doc: ProjectDocument,
  pending: Record<MovementKey, MovementValue>,
): ProjectDocument {
  const keys = Object.keys(pending)
  if (keys.length === 0) return doc
  return {
    ...doc,
    pieces: doc.pieces.map((piece) => ({
      ...piece,
      choreographies: piece.choreographies.map((c) => {
        const touched = keys.filter((k) => k.startsWith(`${c.id}|`))
        if (touched.length === 0) return c
        const movements = c.movements.filter((m) => !(movementKey(c.id, m.athleteId) in pending))
        for (const key of touched) {
          const value = pending[key]
          if (value) movements.push({ athleteId: parseKey(key).athleteId, positions: value })
        }
        return { ...c, movements }
      }),
    })),
  }
}

/** Current value of a movement in a document (null if the athlete does not move). */
export function movementOf(
  doc: ProjectDocument,
  choreographyId: string,
  athleteId: string,
): MovementValue {
  for (const piece of doc.pieces) {
    const c = piece.choreographies.find((x) => x.id === choreographyId)
    if (c) return c.movements.find((m) => m.athleteId === athleteId)?.positions ?? null
  }
  return null
}
