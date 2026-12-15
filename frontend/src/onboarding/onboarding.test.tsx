import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { ADMIN, BASE_USER, EDITOR, mockApi, renderApp } from '../test/utils'
import { useOnboarding } from './onboardingStore'
import { slidesFor } from './slides'

const routes = (user: typeof ADMIN) => ({
  'GET /api/auth/me': user,
  'GET /api/projects': [],
  'GET /api/system/info': {
    name: 'choreion',
    version: '1.6.0',
    guideUrl: 'https://docs.example.org',
  },
  'POST /api/auth/onboarding-seen': undefined,
})

describe('introduction of the first access', () => {
  beforeEach(() => useOnboarding.setState({ open: false, index: 0 }))

  it('has cards for each role: athletes consult, editors design, admins also administer', () => {
    const ids = (role: 'USER' | 'EDITOR' | 'ADMIN') =>
      slidesFor({
        role: role === 'ADMIN' ? 'ADMIN' : 'USER',
        editsProjects: role !== 'USER',
      }).map((s) => s.id)
    expect(ids('USER')).toContain('views')
    expect(ids('USER')).not.toContain('draw')
    expect(ids('EDITOR')).toContain('draw')
    expect(ids('EDITOR')).not.toContain('admin')
    expect(ids('ADMIN')).toContain('admin')
    for (const role of ['USER', 'EDITOR', 'ADMIN'] as const) expect(ids(role).at(-1)).toBe('ready')
  })

  it('opens by itself for an athlete who has not seen it, and is remembered once finished', async () => {
    const athlete = { ...BASE_USER, fullName: 'Livia Rossi', onboardingSeen: false }
    const { calls } = mockApi(routes(athlete))
    renderApp('/', athlete)
    const dialog = await screen.findByRole('dialog', { name: 'Benvenuto in Choreion, Livia!' })
    expect(within(dialog).getByText('1 di 6')).toBeInTheDocument()
    for (let i = 0; i < 5; i++)
      await userEvent.click(within(dialog).getByRole('button', { name: /Avanti/ }))
    expect(within(dialog).getByRole('heading', { name: 'Tutto pronto!' })).toBeInTheDocument()
    expect(within(dialog).getByRole('link', { name: 'Apri la guida' })).toHaveAttribute(
      'href',
      'https://docs.example.org/#/it/start',
    )
    await userEvent.click(within(dialog).getByRole('button', { name: 'Inizia' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(calls.filter((c) => c.path === '/api/auth/onboarding-seen')).toHaveLength(1)
  })

  it('can be skipped, and opened again from the user menu', async () => {
    const editor = { ...EDITOR, onboardingSeen: false }
    const { calls } = mockApi(routes(editor))
    renderApp('/', editor)
    const dialog = await screen.findByRole('dialog')
    await userEvent.keyboard('{ArrowRight}')
    expect(within(dialog).getByText('2 di 10')).toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Salta' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(calls.filter((c) => c.path === '/api/auth/onboarding-seen')).toHaveLength(1)

    await userEvent.click(screen.getByRole('button', { name: 'Profilo' }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Introduzione' }))
    const again = await screen.findByRole('dialog')
    expect(within(again).getByText('1 di 10')).toBeInTheDocument()
    expect(within(again).getByRole('heading', { name: /Benvenuto/ })).toBeInTheDocument()
  })

  it('does not open by itself once seen', async () => {
    mockApi(routes(ADMIN))
    renderApp('/', ADMIN)
    await screen.findByRole('heading', { name: 'Progetti' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
