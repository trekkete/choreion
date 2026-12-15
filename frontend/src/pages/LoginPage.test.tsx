import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { ADMIN, mockApi, renderApp } from '../test/utils'

describe('LoginPage', () => {
  it('redirects anonymous users to login and logs in', async () => {
    const { calls } = mockApi({
      'GET /api/system/info': { name: 'choreion', version: '0.1.0' },
      'POST /api/auth/login': { token: 't', expiresAt: '2099-01-01T00:00:00Z', user: ADMIN },
      'GET /api/projects': [],
      'GET /api/projects/plan': {
        plan: 'GOLD',
        maxProjects: null,
        endsAt: null,
        ownedProjects: 0,
        activeProjects: 0,
        canCreate: true,
        canImport: true,
        overLimit: false,
      },
    })
    const { router } = renderApp('/', null)
    expect(await screen.findByText('Accedi a Choreion')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')

    await userEvent.type(screen.getByLabelText(/Email/), 'admin@test.local')
    await userEvent.type(screen.getByLabelText(/Password/), 'secret-123')
    await userEvent.click(screen.getByRole('button', { name: 'Accedi' }))

    expect(
      await screen.findByText('Nessun progetto: creane uno o importa un file .choreion.'),
    ).toBeInTheDocument()
    expect(calls.find((c) => c.path === '/api/auth/login')?.body).toEqual({
      email: 'admin@test.local',
      password: 'secret-123',
    })
    expect(localStorage.getItem('choreion.token')).toBe('t')
  })

  it('shows a translated error for wrong credentials', async () => {
    mockApi({
      'GET /api/system/info': { name: 'choreion', version: '0.1.0' },
      'POST /api/auth/login': () => ({
        status: 401,
        body: { code: 'invalid_credentials', detail: 'nope' },
      }),
    })
    renderApp('/login', null)
    await userEvent.type(await screen.findByLabelText(/Email/), 'x@test.local')
    await userEvent.type(screen.getByLabelText(/Password/), 'wrong-pass')
    await userEvent.click(screen.getByRole('button', { name: 'Accedi' }))
    await waitFor(() =>
      expect(screen.getByText('Email o password non corretti')).toBeInTheDocument(),
    )
  })
})
