import { create } from 'zustand'
import { ApiError, setToken, getToken, UNAUTHORIZED_EVENT } from '../api/client'
import { authApi } from '../api/endpoints'
import type { User } from '../api/types'

type Status = 'unknown' | 'authenticated' | 'anonymous'

interface AuthState {
  status: Status
  user: User | null
  /** Restores the session from the stored token (on app start). */
  init: () => Promise<void>
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  /** Local logout without calling the server (expired token). */
  clear: () => void
  /** The introduction of the first access was shown: remember it on the server (#55). */
  markOnboardingSeen: () => Promise<void>
}

export const useAuth = create<AuthState>((set, get) => ({
  status: getToken() ? 'unknown' : 'anonymous',
  user: null,

  init: async () => {
    if (!getToken()) {
      set({ status: 'anonymous', user: null })
      return
    }
    try {
      const user = await authApi.me()
      set({ status: 'authenticated', user })
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        get().clear()
      } else {
        // Backend unreachable: keep the token, show the app as logged out until it answers.
        set({ status: 'anonymous', user: null })
      }
    }
  },

  login: async (email, password) => {
    const response = await authApi.login(email, password)
    setToken(response.token)
    set({ status: 'authenticated', user: response.user })
  },

  logout: async () => {
    try {
      await authApi.logout()
    } catch {
      // Logging out must always succeed locally.
    }
    get().clear()
  },

  clear: () => {
    setToken(null)
    set({ status: 'anonymous', user: null })
  },

  markOnboardingSeen: async () => {
    const user = get().user
    if (!user || user.onboardingSeen) return
    set({ user: { ...user, onboardingSeen: true } })
    try {
      await authApi.onboardingSeen()
    } catch {
      // Not critical: at worst the introduction opens again at the next access.
    }
  },
}))

if (typeof window !== 'undefined') {
  window.addEventListener(UNAUTHORIZED_EVENT, () => useAuth.getState().clear())
}

export function isAdmin(user: User | null): boolean {
  return user?.role === 'ADMIN'
}
