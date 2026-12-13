import { create } from 'zustand'

interface OnboardingState {
  /** Whether the introduction is open (at the first access, or again from the user menu). */
  open: boolean
  /** Current card; every opening starts from the first one. */
  index: number
  show: () => void
  hide: () => void
  setIndex: (index: number) => void
}

export const useOnboarding = create<OnboardingState>((set) => ({
  open: false,
  index: 0,
  show: () => set({ open: true, index: 0 }),
  hide: () => set({ open: false }),
  setIndex: (index) => set({ index }),
}))
