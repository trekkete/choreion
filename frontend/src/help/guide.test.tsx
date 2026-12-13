import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import i18n from '../i18n'
import { mockApi, renderApp } from '../test/utils'
import { HelpLink } from './HelpLink'
import { GUIDE_LANGUAGES, TOPICS, topicMarkdown, topicTitle } from './topics'

describe('guide content', () => {
  it.each(GUIDE_LANGUAGES)(
    'has every topic in %s with a title and links to existing topics',
    (lang) => {
      for (const topic of TOPICS) {
        const markdown = topicMarkdown(topic, lang)
        expect(markdown.startsWith('# '), `${lang}/${topic}`).toBe(true)
        for (const [, target] of markdown.matchAll(/\]\(([^)#\s]+)(#[^)]*)?\)/g)) {
          if (/^https?:/.test(target)) continue
          expect(TOPICS, `${lang}/${topic} links to ${target}`).toContain(target)
        }
      }
    },
  )

  it('has the same sections in both languages', () => {
    for (const topic of TOPICS) {
      const count = (lang: string) => (topicMarkdown(topic, lang).match(/^## /gm) ?? []).length
      expect(count('en'), topic).toBe(count('it'))
    }
  })
})

describe('guide page', () => {
  afterEach(() => void i18n.changeLanguage('it'))

  it('is public and shows the topic with the navigation, previous and next', async () => {
    mockApi({})
    renderApp('/guida/drawing', null)
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Strumenti di disegno' }),
    ).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: 'Indice della guida' })
    expect(within(nav).getByText('Per editor')).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: 'Atleti' })).toHaveAttribute(
      'href',
      '/guida/athletes',
    )
    // Previous and next topics.
    expect(screen.getAllByRole('link', { name: 'Atleti' }).at(-1)).toHaveAttribute(
      'href',
      '/guida/athletes',
    )
    // Links between topics inside the text.
    const main = screen.getByRole('main')
    await userEvent.click(
      within(main).getAllByRole('link', { name: 'Distribuzione del movimento' })[0],
    )
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Distribuzione del movimento' }),
    ).toBeInTheDocument()
  })

  it('opens the first topic by default, falls back for unknown topics and switches language', async () => {
    mockApi({})
    renderApp('/guida/does-not-exist', null)
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Primi passi' }),
    ).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'EN' }))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Getting started' }),
    ).toBeInTheDocument()
  })
})

describe('HelpLink', () => {
  it('opens the topic of the guide in a new tab', () => {
    render(<HelpLink topic="views" />)
    const link = screen.getByRole('link', { name: `Guida: ${topicTitle('views', 'it')}` })
    expect(link).toHaveAttribute('href', '/guida/views')
    expect(link).toHaveAttribute('target', '_blank')
  })
})
