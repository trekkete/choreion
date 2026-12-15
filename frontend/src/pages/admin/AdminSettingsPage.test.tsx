import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { AppSettings, AppSettingsValues } from '../../api/types'
import { ADMIN, mockApi, renderApp } from '../../test/utils'

const none: AppSettingsValues = {
  publicUrl: null,
  guideUrl: null,
  sessionMinutes: null,
  lockTtlSeconds: null,
  passwordResetMinutes: null,
  loginFailuresPerEmail: null,
  loginFailuresPerClient: null,
  resetRequestsPerEmail: null,
  audioMaxMb: null,
  trialDays: null,
  silverMaxProjects: null,
  adminAccessDays: null,
  inviteDays: null,
  registrationEnabled: null,
}
const defaults: AppSettingsValues = {
  publicUrl: 'http://localhost:8080',
  guideUrl: null,
  sessionMinutes: 720,
  lockTtlSeconds: 120,
  passwordResetMinutes: 60,
  loginFailuresPerEmail: 5,
  loginFailuresPerClient: 20,
  resetRequestsPerEmail: 3,
  audioMaxMb: 20,
  trialDays: 7,
  silverMaxProjects: 1,
  adminAccessDays: 7,
  inviteDays: 14,
  registrationEnabled: false,
}
const settings: AppSettings = {
  stored: { ...none, sessionMinutes: 90 },
  defaults,
  effective: { ...defaults, sessionMinutes: 90 },
  updatedAt: null,
}

describe('AdminSettingsPage', () => {
  it('shows stored values and defaults, and saves empty fields as defaults', async () => {
    const { calls } = mockApi({
      'GET /api/auth/me': ADMIN,
      'GET /api/admin/settings': settings,
      'PUT /api/admin/settings': (body: unknown) => ({ ...settings, stored: body }),
    })
    renderApp('/admin/settings', ADMIN)
    const session = await screen.findByLabelText('Durata della sessione (minuti)')
    expect(session).toHaveValue('90')
    expect(screen.getByText(/Predefinito: 120/)).toBeInTheDocument()

    await userEvent.clear(session)
    const guide = screen.getByLabelText('Indirizzo della guida')
    await userEvent.type(guide, 'docs.example.org')
    expect(screen.getByText(/inizi con http/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Salva' })).toBeDisabled()
    await userEvent.clear(guide)
    await userEvent.type(guide, 'https://docs.example.org')
    const audio = within(screen.getByRole('region', { name: 'Audio dei brani' })).getByRole(
      'textbox',
    )
    await userEvent.type(audio, '30')
    await userEvent.click(screen.getByRole('button', { name: 'Salva' }))

    const put = calls.find((c) => c.method === 'PUT')
    expect(put?.body).toEqual({
      ...none,
      guideUrl: 'https://docs.example.org',
      audioMaxMb: 30,
    })
    // Typing into several fields is slow under a full parallel run.
  }, 20_000)

  it('checks the ranges', async () => {
    mockApi({ 'GET /api/auth/me': ADMIN, 'GET /api/admin/settings': settings })
    renderApp('/admin/settings', ADMIN)
    const lock = await screen.findByLabelText('Scadenza del blocco di modifica (secondi)')
    await userEvent.type(lock, '5')
    expect(screen.getByText('da 30 a 3600')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Salva' })).toBeDisabled()
  })
})
