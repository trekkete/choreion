import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { Plan } from '../api/types'
import { BASE_USER, mockApi, renderApp } from '../test/utils'

const open = { name: 'choreion', version: '1', registrationEnabled: true, termsVersion: 'v1' }

describe('registration (#94)', () => {
  it('says when registration is closed', async () => {
    mockApi({ 'GET /api/system/info': { ...open, registrationEnabled: false } })
    renderApp('/register', null)
    expect(await screen.findByText(/La registrazione non è aperta/)).toBeInTheDocument()
  })

  it('needs terms and age, then asks to check the mail', async () => {
    const { calls } = mockApi({
      'GET /api/system/info': open,
      'POST /api/auth/register': { status: 202 },
    })
    renderApp('/register', null)
    await userEvent.type(await screen.findByLabelText(/Nome e cognome/), 'Rita Rossi')
    await userEvent.type(screen.getByLabelText(/Email/), 'rita@x.it')
    await userEvent.type(screen.getByLabelText(/^Password/), 'password-123')
    await userEvent.type(screen.getByLabelText(/Conferma la password/), 'password-123')
    const submit = screen.getByRole('button', { name: 'Registrati' })
    expect(submit).toBeDisabled()
    await userEvent.click(screen.getByRole('checkbox', { name: /Accetto i termini/ }))
    await userEvent.click(screen.getByRole('checkbox', { name: /almeno 14 anni/ }))
    await userEvent.click(submit)
    expect(await screen.findByText(/Abbiamo mandato a rita@x.it un link/)).toBeInTheDocument()
    expect(calls.find((c) => c.path === '/api/auth/register')?.body).toEqual({
      email: 'rita@x.it',
      fullName: 'Rita Rossi',
      password: 'password-123',
      acceptTerms: true,
      ageConfirmed: true,
      termsVersion: 'v1',
      next: null,
    })
  }, 20_000)

  it('offers to resend the link to an account not confirmed yet', async () => {
    const { calls } = mockApi({
      'GET /api/system/info': open,
      'POST /api/auth/login': { status: 403, body: { code: 'email_not_verified', status: 403 } },
      'POST /api/auth/verify-email/resend': { status: 202 },
    })
    renderApp('/login', null)
    expect(await screen.findByRole('link', { name: 'Crea un account' })).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText(/Email/), 'rita@x.it')
    await userEvent.type(screen.getByLabelText(/Password/), 'password-123')
    await userEvent.click(screen.getByRole('button', { name: 'Accedi' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Rimanda email' }))
    expect(await screen.findByText(/Ti abbiamo mandato un nuovo link/)).toBeInTheDocument()
    expect(calls.find((c) => c.path === '/api/auth/verify-email/resend')?.body).toEqual({
      email: 'rita@x.it',
      next: null,
    })
  })

  it('confirms the address from the email link', async () => {
    mockApi({ 'GET /api/system/info': open, 'POST /api/auth/verify-email': undefined })
    renderApp('/verify-email?token=abc&next=/invite/xyz', null)
    expect(await screen.findByText(/Indirizzo confermato/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Accedi' })).toHaveAttribute('href', '/login')
  })

  it('lets a user without a license start the trial', async () => {
    const none: Plan = {
      plan: null,
      maxProjects: 0,
      endsAt: null,
      ownedProjects: 0,
      activeProjects: 0,
      canCreate: false,
      canImport: false,
      overLimit: false,
      trialAvailable: true,
    }
    const { calls } = mockApi({
      'GET /api/auth/me': BASE_USER,
      'GET /api/projects': [],
      'GET /api/projects/plan': none,
      'POST /api/projects/plan/trial': {
        ...none,
        plan: 'TRIAL',
        canCreate: true,
        trialAvailable: false,
      },
    })
    renderApp('/', BASE_USER)
    await userEvent.click(await screen.findByRole('button', { name: 'Attiva la prova' }))
    await waitFor(() => expect(calls.some((c) => c.path === '/api/projects/plan/trial')).toBe(true))
  })
})
