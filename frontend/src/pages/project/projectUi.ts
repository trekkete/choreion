import { create } from 'zustand'

export type Mode = 'playback' | 'edit'

interface ProjectUiState {
  projectId: string | null
  mode: Mode
  pieceId: string | null
  choreographyId: string | null
  athleteId: string | null
  reset: (projectId: string) => void
  setMode: (mode: Mode) => void
  selectPiece: (pieceId: string | null) => void
  selectChoreography: (choreographyId: string | null) => void
  selectAthlete: (athleteId: string | null) => void
}

/** UI state of the open project (selection, mode). The canvas of phase 3 reads it too. */
export const useProjectUi = create<ProjectUiState>((set, get) => ({
  projectId: null,
  mode: 'playback',
  pieceId: null,
  choreographyId: null,
  athleteId: null,
  reset: (projectId) => {
    if (get().projectId !== projectId) {
      set({ projectId, mode: 'playback', pieceId: null, choreographyId: null, athleteId: null })
    }
  },
  setMode: (mode) => set({ mode }),
  selectPiece: (pieceId) =>
    set((s) => (s.pieceId === pieceId ? {} : { pieceId, choreographyId: null })),
  selectChoreography: (choreographyId) => set({ choreographyId }),
  selectAthlete: (athleteId) => set({ athleteId }),
}))
