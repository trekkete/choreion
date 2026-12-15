import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { License } from '../../api/types'
import { ADMIN, EDITOR, mockApi, renderApp } from '../../test/utils'

const license = (over: Partial<License>): License => ({
  id: 'l1',
  userId: EDITOR.id,
  userEmail: EDITOR.email,
  userFullName: EDITOR.fullName,
  plan: 'SILVER',
  source: 'MANUAL',
  status: 'ACTIVE',
  maxProjects: 1,
  maxProjectsOverride: null,
  startsAt: '2026-12-01T00:00:00Z',
  endsAt: null,
  autoRenew: false,
  revokedAt: null,
  note: 'Società di prova',
  createdAt: '2026-12-01T00:00:00Z',
  ...over,
})

describe('AdminLicensesPage', () => {
  it('lists the licenses and assigns a manual one to an existing account', async () => {
    const { calls } = mockApi({
      'GET /api/auth/me': ADMIN,
      'GET /api/admin/licenses': [
        license({}),
        license({ id: 'l2', plan: 'GOLD', maxProjects: null, source: 'PAYMENT' }),
      ],
      'GET /api/admin/licenses/settings': { trialDays: 7, silverMaxProjects: 1 },
      'GET /api/admin/users': [ADMIN, EDITOR],
      'POST /api/admin/licenses': license({ id: 'l3', plan: 'TRIAL' }),
    })
    renderApp('/admin/licenses', ADMIN)
    const rows = await screen.findAllByRole('row')
    expect(rows).toHaveLength(3)
    expect(within(rows[1]).getByText('Silver')).toBeInTheDocument()
    expect(within(rows[1]).getByText('Attiva')).toBeInTheDocument()
    expect(within(rows[2]).getByText('Illimitati')).toBeInTheDocument()
    // Paid licenses are managed by the provider.
    expect(within(rows[2]).getByRole('button', { name: 'Revoca' })).toBeDisabled()
    expect(screen.getByText(/Prova: 7 giorni, come Silver/)).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Assegna licenza' }))
    await userEvent.click(screen.getByRole('combobox', { name: 'Utente' }))
    await userEvent.click(await screen.findByRole('option', { name: /Edo Editor/ }))
    expect(screen.getByText("Vuoto = 7 giorni dall'inizio")).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Salva' }))
    const post = calls.find((c) => c.method === 'POST' && c.path === '/api/admin/licenses')
    expect(post?.body).toMatchObject({
      userId: EDITOR.id,
      plan: 'TRIAL',
      endsAt: null,
      maxProjects: null,
    })
  })

  it('revokes a manual license after confirmation', async () => {
    const { calls } = mockApi({
      'GET /api/auth/me': ADMIN,
      'GET /api/admin/licenses': [license({})],
      'GET /api/admin/licenses/settings': { trialDays: 7, silverMaxProjects: 1 },
      'GET /api/admin/users': [ADMIN, EDITOR],
      'POST /api/admin/licenses/l1/revoke': license({ status: 'REVOKED' }),
    })
    renderApp('/admin/licenses', ADMIN)
    await userEvent.click(await screen.findByRole('button', { name: 'Revoca' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(/Revocare la licenza Silver di Edo Editor/)).toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Revoca' }))
    expect(calls.some((c) => c.path === '/api/admin/licenses/l1/revoke')).toBe(true)
  })
})
