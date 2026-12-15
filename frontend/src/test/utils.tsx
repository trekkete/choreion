import { render } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { vi } from 'vitest'
import { setToken } from '../api/client'
import type { User } from '../api/types'
import { Providers } from '../app/Providers'
import { createQueryClient } from '../app/queryClient'
import { routes } from '../app/router'

type Handler = (body: unknown, url: URL) => unknown

/**
 * Stubs `fetch` with a route table: keys are "METHOD /api/path" (path without query). A handler
 * returning `{ status, body }` controls the status; anything else is returned as JSON with 200.
 */
export function mockApi(routesTable: Record<string, Handler | unknown>) {
  const calls: Array<{ method: string; path: string; body: unknown }> = []
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), 'http://localhost')
    const method = (init?.method ?? 'GET').toUpperCase()
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : init?.body
    calls.push({ method, path: url.pathname, body })
    const key = `${method} ${url.pathname}`
    if (!(key in routesTable)) {
      return new Response(JSON.stringify({ code: 'not_found', detail: `unmocked ${key}` }), {
        status: 404,
      })
    }
    const entry = routesTable[key]
    const result = typeof entry === 'function' ? (entry as Handler)(body, url) : entry
    if (
      result &&
      typeof result === 'object' &&
      'status' in result &&
      typeof result.status === 'number'
    ) {
      const { status, body: payload } = result as { status: number; body?: unknown }
      return new Response(payload === undefined ? null : JSON.stringify(payload), { status })
    }
    return new Response(result === undefined ? null : JSON.stringify(result), {
      status: result === undefined ? 204 : 200,
    })
  })
  vi.stubGlobal('fetch', fetchMock)
  return { calls, fetchMock }
}

export const ADMIN: User = {
  id: 'u-admin',
  email: 'admin@test.local',
  fullName: 'Ada Admin',
  role: 'ADMIN',
  enabled: true,
  createdAt: '2026-01-01T00:00:00Z',
  onboardingSeen: true,
  editsProjects: true,
  emailVerified: true,
}
/** An editor of some project (#91: no global editor role any more). */
export const EDITOR: User = {
  ...ADMIN,
  id: 'u-editor',
  email: 'editor@test.local',
  fullName: 'Edo Editor',
  role: 'USER',
}
export const BASE_USER: User = {
  ...ADMIN,
  id: 'u-user',
  email: 'user@test.local',
  fullName: 'Ugo User',
  role: 'USER',
  editsProjects: false,
}

/** Renders a component with the providers it may need (query client, theme, i18n). */
export function renderWithProviders(ui: React.ReactElement) {
  const queryClient = createQueryClient()
  queryClient.setDefaultOptions({ queries: { retry: false } })
  return render(<Providers queryClient={queryClient}>{ui}</Providers>)
}

/** Renders the whole app at `path`, logged in as `user` (or anonymous). */
export function renderApp(path: string, user: User | null) {
  setToken(user ? 'test-token' : null)
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const queryClient = createQueryClient()
  queryClient.setDefaultOptions({ queries: { retry: false, staleTime: Infinity } })
  return {
    router,
    ...render(
      <Providers queryClient={queryClient}>
        <RouterProvider router={router} />
      </Providers>,
    ),
  }
}

export { setDesktop } from './media'
