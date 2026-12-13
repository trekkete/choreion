import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import i18n from '../i18n'
import { ADMIN, mockApi, renderApp } from '../test/utils'

describe('language', () => {
  afterEach(async () => {
    await act(() => i18n.changeLanguage('it'))
  })

  it('switches the app to English from the user menu and remembers it', async () => {
    mockApi({ 'GET /api/auth/me': ADMIN, 'GET /api/projects': [] })
    renderApp('/', ADMIN)
    await userEvent.click(await screen.findByRole('button', { name: 'Profilo' }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Lingua: English' }))
    expect(await screen.findByRole('heading', { name: 'Projects' })).toBeInTheDocument()
    expect(localStorage.getItem('choreion.language')).toBe('en')
    expect(document.documentElement.lang).toBe('en')
  })
})
