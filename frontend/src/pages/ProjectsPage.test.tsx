import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Project } from '../api/types'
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
})

describe('ProjectsPage', () => {
  it('lets admins create and import projects', async () => {
    mockApi({ 'GET /api/auth/me': ADMIN, 'GET /api/projects': [project('EDIT')] })
    renderApp('/', ADMIN)
    expect(await screen.findByText('Stagione 2027')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Nuovo progetto' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Importa file' })).toBeInTheDocument()
    expect(screen.getByText('Proprietario')).toBeInTheDocument()
  })

  it('shows assigned projects read-only to base users', async () => {
    mockApi({ 'GET /api/auth/me': BASE_USER, 'GET /api/projects': [project('VIEW')] })
    renderApp('/', BASE_USER)
    expect(await screen.findByText('Stagione 2027')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Nuovo progetto' })).not.toBeInTheDocument()
    expect(screen.getByText('Atleta')).toBeInTheDocument()
    expect(screen.getByText('Di Ada Admin')).toBeInTheDocument()
  })
})
