import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { AccessOverview, AdminProject, Member } from '../../../api/types'
import { ADMIN, mockApi, renderApp, renderWithProviders } from '../../../test/utils'
import { AdminAccessDialog } from './AdminAccessDialog'
import { MembersDialog } from './MembersDialog'

const members: Member[] = [
  {
    userId: 'o',
    email: 'o@x.it',
    fullName: 'Olga Owner',
    role: 'OWNER',
    enabled: true,
    athleteId: null,
  },
  {
    userId: 'e',
    email: 'e@x.it',
    fullName: 'Elio Editor',
    role: 'EDITOR',
    enabled: true,
    athleteId: null,
  },
]

describe('project roles (#91)', () => {
  it('lets the owner add people by email with a role and change roles', async () => {
    const { calls } = mockApi({
      'GET /api/projects/p/members': members,
      'POST /api/projects/p/members': { status: 201, body: members[1] },
      'PUT /api/projects/p/members/e/role': undefined,
    })
    renderWithProviders(<MembersDialog projectId="p" athletes={[]} owner onClose={vi.fn()} />)
    expect(await screen.findByText('Olga Owner')).toBeInTheDocument()
    expect(screen.getByText('Proprietario')).toBeInTheDocument()

    await userEvent.type(screen.getByLabelText(/Email della persona/), 'nuova@x.it')
    await userEvent.click(screen.getByRole('button', { name: 'Aggiungi' }))
    await waitFor(() =>
      expect(calls.find((c) => c.method === 'POST')?.body).toEqual({
        email: 'nuova@x.it',
        role: 'ATHLETE',
      }),
    )

    const row = screen.getByText('Elio Editor').closest('li') as HTMLElement
    await userEvent.click(within(row).getByRole('combobox', { name: 'Ruolo' }))
    await userEvent.click(await screen.findByRole('option', { name: 'Atleta' }))
    await waitFor(() =>
      expect(calls.find((c) => c.method === 'PUT')?.body).toEqual({ role: 'ATHLETE' }),
    )
  })

  it('shows editors the people without letting them add or remove', async () => {
    mockApi({ 'GET /api/projects/p/members': members })
    renderWithProviders(
      <MembersDialog projectId="p" athletes={[]} owner={false} onClose={vi.fn()} />,
    )
    expect(await screen.findByText('Elio Editor')).toBeInTheDocument()
    expect(screen.queryByLabelText(/Email della persona/)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Rimuovi' })).not.toBeInTheDocument()
  })

  it('lets the owner approve an admin request and see the history', async () => {
    const overview: AccessOverview = {
      approvalDays: 7,
      requests: [
        {
          id: 'r1',
          projectId: 'p',
          adminId: 'a',
          adminName: 'Ada Admin',
          reason: 'Assistenza',
          status: 'PENDING',
          requestedAt: '2026-12-15T10:00:00Z',
          decidedAt: null,
          expiresAt: null,
          active: false,
        },
      ],
      log: [{ at: '2026-12-15T10:00:00Z', action: 'REQUESTED', userName: 'Ada Admin' }],
    }
    const { calls } = mockApi({
      'GET /api/projects/p/access-requests': overview,
      'POST /api/projects/p/access-requests/r1/approve': undefined,
    })
    renderWithProviders(<AdminAccessDialog projectId="p" onClose={vi.fn()} />)
    expect(await screen.findByText(/Assistenza/)).toBeInTheDocument()
    expect(screen.getByText(/dura 7 giorni/)).toBeInTheDocument()
    expect(screen.getByText("Ada Admin ha chiesto l'accesso")).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Approva' }))
    await waitFor(() =>
      expect(calls.some((c) => c.path === '/api/projects/p/access-requests/r1/approve')).toBe(true),
    )
  })

  it('lists all projects to admins and sends an access request with a reason', async () => {
    const list: AdminProject[] = [
      {
        id: 'p',
        name: 'Stagione di Olga',
        owner: { id: 'o', fullName: 'Olga Owner', email: 'o@x.it' },
        createdAt: '2026-12-01T00:00:00Z',
        updatedAt: '2026-12-01T00:00:00Z',
        members: 3,
        myRole: null,
        myRequest: null,
      },
    ]
    const { calls } = mockApi({
      'GET /api/auth/me': ADMIN,
      'GET /api/admin/projects': list,
      'POST /api/admin/projects/p/access-requests': { status: 201, body: {} },
    })
    renderApp('/admin/projects', ADMIN)
    expect(await screen.findByText('Stagione di Olga')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Chiedi accesso' }))
    await userEvent.type(screen.getByLabelText('Motivo'), 'Problema segnalato')
    await userEvent.click(screen.getByRole('button', { name: 'Invia richiesta' }))
    await waitFor(() =>
      expect(calls.find((c) => c.method === 'POST')?.body).toEqual({
        reason: 'Problema segnalato',
      }),
    )
  })
})
