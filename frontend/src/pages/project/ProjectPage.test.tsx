import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Project, ProjectDocument } from '../../api/types'
import { BASE_USER, EDITOR, mockApi, renderApp, setDesktop } from '../../test/utils'

// Konva needs a real canvas: the field is tested through the domain/editor unit tests.
vi.mock('../../editor/FieldCanvas', () => ({
  FieldCanvas: () => <div data-testid="field-canvas" />,
}))

const settings: Project['settings'] = {
  fieldWidth: 28,
  fieldDepth: 22,
  snapStep: 0.5,
  gridVisible: true,
  gridSize: 2.5,
  categoryColors: { FLAG_BEARER: '#F2C744', WIND: '#F07F2C', PERCUSSION: '#1FB36A' },
}

const project = (access: 'VIEW' | 'EDIT'): Project => ({
  id: 'p1',
  name: 'Stagione 2027',
  description: null,
  settings,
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

const document: ProjectDocument = {
  project: { id: 'p1', name: 'Stagione 2027', description: null, settings },
  athletes: [
    { id: 'a1', name: 'Chiara', initial: 'C', category: 'WIND', sortOrder: 1 },
    { id: 'a2', name: 'Tommaso', initial: 'T', category: 'PERCUSSION', sortOrder: 1 },
    { id: 'a3', name: 'Sara', initial: 'S', category: 'FLAG_BEARER', sortOrder: 1 },
  ],
  pieces: [
    {
      id: 'pc1',
      name: 'Gladiatore',
      sortOrder: 1,
      section: 'BOTH',
      bpm: 120,
      lengthSteps: 17,
      tempoChanges: [],
      meritClassOverride: null,
      flagBearersInvolved: false,
      choreographies: [
        {
          id: 'c2',
          name: 'Seconda',
          startStep: 15,
          lengthSteps: 20,
          windPace: 'SLOW',
          percussionPace: 'FAST',
          flagBearerPace: 'FAST',
          movements: [],
        },
        {
          id: 'c1',
          name: 'Apertura',
          startStep: 1,
          lengthSteps: 10,
          windPace: 'SLOW',
          percussionPace: 'FAST',
          flagBearerPace: 'FAST',
          movements: [],
        },
      ],
    },
  ],
}

const unlocked = {
  locked: false,
  holderId: null,
  holderName: null,
  mine: false,
  acquiredAt: null,
  expiresAt: null,
}

describe('ProjectPage', () => {
  it('shows pieces, numbered choreographies and merit class read-only for base users', async () => {
    mockApi({
      'GET /api/auth/me': BASE_USER,
      'GET /api/projects/p1': project('VIEW'),
      'GET /api/projects/p1/document': document,
      'GET /api/projects/p1/my-athlete': { athleteId: 'a1' },
    })
    renderApp('/projects/p1', BASE_USER)
    expect(await screen.findByRole('heading', { name: 'Gladiatore' })).toBeInTheDocument()
    // First piece selected by default; choreographies ordered by start step.
    expect(await screen.findByText('1. Apertura')).toBeInTheDocument()
    expect(screen.getByText('2. Seconda')).toBeInTheDocument()
    expect(screen.getByText('Classe B')).toBeInTheDocument()
    expect(screen.getByText('tu')).toBeInTheDocument()
    expect(screen.getByText('Sola lettura')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Modifica/ })).not.toBeInTheDocument()
    // Base users start in the athlete view, following their own athlete.
    expect(await screen.findByRole('button', { name: 'Atleta', pressed: true })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Riproduci' })).toBeInTheDocument()
  })

  it('acquires the edit lock when an editor enters edit mode', async () => {
    const { calls } = mockApi({
      'GET /api/auth/me': EDITOR,
      'GET /api/projects/p1': project('EDIT'),
      'GET /api/projects/p1/document': document,
      'GET /api/projects/p1/my-athlete': { athleteId: null },
      'GET /api/projects/p1/lock': unlocked,
      'POST /api/projects/p1/lock': {
        ...unlocked,
        locked: true,
        mine: true,
        holderName: EDITOR.fullName,
      },
      'DELETE /api/projects/p1/lock': undefined,
    })
    renderApp('/projects/p1', EDITOR)
    // Editors start in the jury view.
    expect(await screen.findByRole('button', { name: 'Giuria', pressed: true })).toBeInTheDocument()
    await userEvent.click(await screen.findByRole('button', { name: /Modifica/ }))
    await waitFor(() =>
      expect(calls.some((c) => c.method === 'POST' && c.path === '/api/projects/p1/lock')).toBe(
        true,
      ),
    )
    // Editing tools appear once the lock is held.
    expect(await screen.findByRole('button', { name: 'Nuovo brano' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /Riproduzione/ }))
    await waitFor(() =>
      expect(calls.some((c) => c.method === 'DELETE' && c.path === '/api/projects/p1/lock')).toBe(
        true,
      ),
    )
    expect(screen.queryByRole('button', { name: 'Nuovo brano' })).not.toBeInTheDocument()
  })

  it('falls back to playback when another editor holds the lock', async () => {
    mockApi({
      'GET /api/auth/me': EDITOR,
      'GET /api/projects/p1': project('EDIT'),
      'GET /api/projects/p1/document': document,
      'GET /api/projects/p1/my-athlete': { athleteId: null },
      'GET /api/projects/p1/lock': unlocked,
      'POST /api/projects/p1/lock': () => ({
        status: 423,
        body: { code: 'locked_by_other', detail: 'busy', holderName: 'Bea' },
      }),
    })
    renderApp('/projects/p1', EDITOR)
    await userEvent.click(await screen.findByRole('button', { name: /Modifica/ }))
    expect(
      await screen.findByText('Bea sta modificando questo progetto: lo vedi in sola lettura.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Nuovo brano' })).not.toBeInTheDocument()
  })

  it('goes back to the project list when the access is gone', async () => {
    const id = '0f8fad5b-d9cb-469f-a165-70867728950e'
    mockApi({
      'GET /api/auth/me': BASE_USER,
      [`GET /api/projects/${id}`]: {
        status: 404,
        body: { code: 'project_unavailable', status: 404 },
      },
      [`GET /api/projects/${id}/document`]: {
        status: 404,
        body: { code: 'project_unavailable', status: 404 },
      },
      [`GET /api/projects/${id}/my-athlete`]: {
        status: 404,
        body: { code: 'project_unavailable', status: 404 },
      },
      'GET /api/projects': [],
      'GET /api/projects/plan': {
        plan: null,
        maxProjects: 0,
        endsAt: null,
        ownedProjects: 0,
        activeProjects: 0,
        canCreate: false,
        canImport: false,
        overLimit: false,
        trialAvailable: false,
      },
    })
    const { router } = renderApp(`/projects/${id}`, BASE_USER)
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(await screen.findByText(/Non hai più accesso a questo progetto/)).toBeInTheDocument()
  })

  it('makes athletes skip a piece in progress, with a notice they can turn off (#108)', async () => {
    const withDraft: ProjectDocument = {
      ...document,
      pieces: [
        {
          ...document.pieces[0],
          id: 'pc0',
          name: 'Prova',
          sortOrder: 0,
          draft: true,
          inProgress: true,
          choreographies: [],
        },
        document.pieces[0],
      ],
    }
    mockApi({
      'GET /api/auth/me': BASE_USER,
      'GET /api/projects/p1': project('VIEW'),
      'GET /api/projects/p1/document': withDraft,
      'GET /api/projects/p1/my-athlete': { athleteId: 'a1' },
    })
    sessionStorage.clear()
    renderApp('/projects/p1', BASE_USER)
    expect(await screen.findByRole('heading', { name: 'Gladiatore' })).toBeInTheDocument()
    expect(screen.getByText('In lavorazione')).toBeInTheDocument()
    expect(screen.queryByText('Bozza')).not.toBeInTheDocument()
    // Clicking the piece in progress: notice, and back to the published one.
    await userEvent.click(screen.getByText('Prova'))
    expect(await screen.findByText(/Il brano «Prova» è ancora in lavorazione/)).toBeInTheDocument()
    await userEvent.click(
      screen.getByRole('checkbox', { name: 'Non mostrare più in questa sessione' }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'OK' }))
    expect(screen.getByRole('heading', { name: 'Gladiatore' })).toBeInTheDocument()
    await userEvent.click(screen.getByText('Prova'))
    expect(screen.queryByText(/è ancora in lavorazione/)).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Gladiatore' })).toBeInTheDocument()
  })

  it('offers no edit mode on mobile', async () => {
    setDesktop(false)
    mockApi({
      'GET /api/auth/me': EDITOR,
      'GET /api/projects/p1': project('EDIT'),
      'GET /api/projects/p1/document': document,
      'GET /api/projects/p1/my-athlete': { athleteId: null },
      'GET /api/projects/p1/lock': unlocked,
    })
    renderApp('/projects/p1', EDITOR)
    expect(
      await screen.findByText('Su questo schermo è disponibile solo la riproduzione.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Modifica/ })).not.toBeInTheDocument()
  })

  it('lets the mobile notice be closed, and remembers it on this device', async () => {
    setDesktop(false)
    mockApi({
      'GET /api/auth/me': EDITOR,
      'GET /api/projects/p1': project('EDIT'),
      'GET /api/projects/p1/document': document,
      'GET /api/projects/p1/my-athlete': { athleteId: null },
      'GET /api/projects/p1/lock': unlocked,
    })
    const notice = 'Su questo schermo è disponibile solo la riproduzione.'
    const first = renderApp('/projects/p1', EDITOR)
    await screen.findByText(notice)
    await userEvent.click(screen.getByRole('button', { name: 'Chiudi' }))
    expect(screen.queryByText(notice)).not.toBeInTheDocument()
    first.unmount()
    renderApp('/projects/p1', EDITOR)
    expect((await screen.findAllByText('Brani')).length).toBeGreaterThan(0)
    expect(screen.queryByText(notice)).not.toBeInTheDocument()
  })
})
