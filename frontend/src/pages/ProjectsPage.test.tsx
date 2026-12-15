import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { Plan, Project } from '../api/types'
import { ADMIN, BASE_USER, mockApi, renderApp } from '../test/utils'

const project = (access: 'VIEW' | 'EDIT'): Project => ({
  id: 'p1',
  name: 'Stagione 2027',
  description: null,
  settings: {
    fieldWidth: 28,
    fieldDepth: 22,
    snapStep: 0.5,
    gridVisible: true,
    gridSize: 2.5,
    categoryColors: { FLAG_BEARER: '#F2C744', WIND: '#F07F2C', PERCUSSION: '#1FB36A' },
  },
  createdAt: '2026-12-01T00:00:00Z',
  updatedAt: '2026-12-01T00:00:00Z',
  access,
  role: access === 'EDIT' ? 'OWNER' : 'ATHLETE',
  owner: { id: 'u-admin', fullName: 'Ada Admin', email: 'admin@test.local' },
  adminAccessUntil: null,
  pendingAccessRequests: 0,
  blocked: null,
  parked: false,
  filesAllowed: true,
})

const gold: Plan = {
  plan: 'GOLD',
  maxProjects: null,
  endsAt: null,
  ownedProjects: 1,
  activeProjects: 1,
  canCreate: true,
  canImport: true,
  overLimit: false,
  trialAvailable: false,
}
const none: Plan = {
  ...gold,
  plan: null,
  maxProjects: 0,
  ownedProjects: 0,
  activeProjects: 0,
  canCreate: false,
  canImport: false,
}

describe('ProjectsPage', () => {
  it('lets users with a license create and import projects', async () => {
    mockApi({
      'GET /api/auth/me': ADMIN,
      'GET /api/projects': [project('EDIT')],
      'GET /api/projects/plan': gold,
    })
    renderApp('/', ADMIN)
    expect(await screen.findByText('Stagione 2027')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Nuovo progetto' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Importa file' })).toBeInTheDocument()
    expect(screen.getByText('Proprietario')).toBeInTheDocument()
  })

  it('shows assigned projects read-only to base users', async () => {
    mockApi({
      'GET /api/auth/me': BASE_USER,
      'GET /api/projects': [project('VIEW')],
      'GET /api/projects/plan': none,
    })
    renderApp('/', BASE_USER)
    expect(await screen.findByText('Stagione 2027')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Nuovo progetto' })).not.toBeInTheDocument()
    expect(screen.getByText('Atleta')).toBeInTheDocument()
    expect(screen.getByText('Di Ada Admin')).toBeInTheDocument()
  })

  it('shows the trial limits and lets the owner choose the active projects', async () => {
    const silver: Plan = {
      ...gold,
      plan: 'SILVER',
      maxProjects: 1,
      ownedProjects: 2,
      activeProjects: 2,
      canCreate: false,
      overLimit: true,
    }
    const second = {
      ...project('VIEW'),
      id: 'p2',
      name: 'Seconda',
      role: 'OWNER' as const,
      blocked: 'OVER_LIMIT' as const,
    }
    const { calls } = mockApi({
      'GET /api/auth/me': BASE_USER,
      'GET /api/projects': [{ ...project('VIEW'), role: 'OWNER', blocked: 'OVER_LIMIT' }, second],
      'GET /api/projects/plan': silver,
      'PUT /api/projects/p2/parked': second,
    })
    renderApp('/', BASE_USER)
    expect(await screen.findByText(/Piano Silver: 2 di 1 progetti attivi/)).toBeInTheDocument()
    expect(screen.getByText(/finché non scegli quali tenere attivi/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Nuovo progetto' })).not.toBeInTheDocument()
    expect(screen.getAllByText('Oltre il limite')).toHaveLength(2)
    const switches = screen.getAllByRole('switch', { name: 'Attivo' })
    await userEvent.click(switches[1])
    await waitFor(() =>
      expect(calls.find((c) => c.method === 'PUT')?.body).toEqual({ parked: true }),
    )
  })
})
