import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { InvitationPreview, Member } from '../api/types'
import { BASE_USER, mockApi, renderApp, renderWithProviders } from '../test/utils'
import { InvitationsSection } from './project/dialogs/InvitationsSection'

const preview: InvitationPreview = {
  state: 'VALID',
  projectName: 'Stagione 2027',
  ownerName: 'Olga Owner',
  role: 'ATHLETE',
  athleteName: 'Livia',
  expiresAt: '2027-01-01T00:00:00Z',
}

describe('invitation links (#93)', () => {
  it('shows what the link is about and asks to sign in', async () => {
    mockApi({
      'GET /api/system/info': { name: 'choreion', version: '1' },
      'GET /api/invitations/abc': preview,
    })
    renderApp('/invite/abc', null)
    expect(
      await screen.findByText(
        /Olga Owner ti invita a seguire il progetto "Stagione 2027" come atleta: Livia/,
      ),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Accedi per accettare' })).toHaveAttribute(
      'href',
      '/login',
    )
  })

  it('lets a signed-in person accept and opens the project', async () => {
    const { calls } = mockApi({
      'GET /api/auth/me': BASE_USER,
      'GET /api/invitations/abc': preview,
      'POST /api/invitations/abc/accept': { projectId: 'p1' },
    })
    const { router } = renderApp('/invite/abc', BASE_USER)
    await userEvent.click(await screen.findByRole('button', { name: "Accetta l'invito" }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/projects/p1'))
    expect(calls.some((c) => c.path === '/api/invitations/abc/accept')).toBe(true)
  })

  it('explains links that cannot be used', async () => {
    mockApi({ 'GET /api/invitations/abc': { ...preview, state: 'USED' } })
    renderApp('/invite/abc', null)
    expect(await screen.findByText('Questo link è già stato usato.')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Accedi per accettare' })).not.toBeInTheDocument()
  })

  it('creates a link for an athlete not yet linked and shows it once', async () => {
    const members: Member[] = [
      {
        userId: 'u',
        email: 'u@x.it',
        fullName: 'Ugo',
        role: 'ATHLETE',
        enabled: true,
        athleteId: 'a1',
      },
    ]
    const { calls } = mockApi({
      'GET /api/projects/p/invitations': [],
      'POST /api/projects/p/invitations': {
        status: 201,
        body: {
          invitation: {
            id: 'i1',
            role: 'ATHLETE',
            athleteId: 'a2',
            athleteName: 'L · Livia',
            status: 'ACTIVE',
          },
          link: 'https://app.test/invite/xyz',
        },
      },
    })
    renderWithProviders(
      <InvitationsSection
        projectId="p"
        owner={false}
        members={members}
        athletes={[
          { id: 'a1', name: 'Ugo', initial: 'U', category: 'WIND', sortOrder: 0 },
          { id: 'a2', name: 'Livia', initial: 'L', category: 'WIND', sortOrder: 1 },
        ]}
      />,
    )
    expect(screen.queryByRole('button', { name: 'Link per un editor' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('combobox', { name: 'Atleta da invitare' }))
    expect(screen.queryByRole('option', { name: /Ugo/ })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('option', { name: /Livia/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Crea link' }))
    expect(await screen.findByText('https://app.test/invite/xyz')).toBeInTheDocument()
    expect(calls.find((c) => c.method === 'POST')?.body).toEqual({
      role: 'ATHLETE',
      athleteId: 'a2',
    })
    vi.restoreAllMocks()
  })
})
