import { create } from 'zustand'

export type Severity = 'success' | 'info' | 'warning' | 'error'

interface NotifyState {
  message: string | null
  severity: Severity
  key: number
  show: (message: string, severity?: Severity) => void
  hide: () => void
}

export const useNotify = create<NotifyState>((set) => ({
  message: null,
  severity: 'success',
  key: 0,
  show: (message, severity = 'success') => set((s) => ({ message, severity, key: s.key + 1 })),
  hide: () => set({ message: null }),
}))

/** Shows a short message in the global snackbar. */
export function notify(message: string, severity: Severity = 'success') {
  useNotify.getState().show(message, severity)
}
