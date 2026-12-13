import { act, render, screen } from '@testing-library/react'
import { QueryClientProvider } from '@tanstack/react-query'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { createQueryClient } from '../app/queryClient'
import i18n from '../i18n'
import { ADMIN, mockApi, renderApp } from '../test/utils'
import { HelpLink } from './HelpLink'
import { topicUrl } from './topics'

const withQuery = (ui: React.ReactNode) => (
  <QueryClientProvider client={createQueryClient()}>{ui}</QueryClientProvider>
)
const INFO = { name: 'choreion', version: '1.5.0', guideUrl: 'https://docs.example.org' }

describe('guide links', () => {
  afterEach(async () => {
    await act(() => i18n.changeLanguage('it'))
  })

  it('builds links to the topic in the language of the app', () => {
    expect(topicUrl('https://docs.example.org/', 'it', 'views')).toBe(
      'https://docs.example.org/#/it/views',
    )
    expect(topicUrl('https://docs.example.org', 'en-GB')).toBe(
      'https://docs.example.org/#/en/start',
    )
  })

  it('opens the topic of the guide site in a new tab', async () => {
    mockApi({ 'GET /api/system/info': INFO })
    render(withQuery(<HelpLink topic="views" />))
    const link = await screen.findByRole('link', { name: 'Guida: Viste' })
    expect(link).toHaveAttribute('href', 'https://docs.example.org/#/it/views')
    expect(link).toHaveAttribute('target', '_blank')
  })

  it('shows no links when the deployment has no guide site', async () => {
    mockApi({ 'GET /api/system/info': { ...INFO, guideUrl: null } })
    render(withQuery(<HelpLink topic="views" />))
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })

  it('has the guide in the navigation, following the language of the app', async () => {
    mockApi({ 'GET /api/auth/me': ADMIN, 'GET /api/projects': [], 'GET /api/system/info': INFO })
    renderApp('/', ADMIN)
    await act(() => i18n.changeLanguage('en'))
    await userEvent.click(await screen.findByRole('button', { name: 'Menu' }))
    expect(await screen.findByRole('link', { name: 'Guide' })).toHaveAttribute(
      'href',
      'https://docs.example.org/#/en/start',
    )
  })
})
