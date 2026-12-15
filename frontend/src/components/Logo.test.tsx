import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { mockApi, renderApp } from '../test/utils'

describe('Logo', () => {
  it('is the heading of the sign-in page', async () => {
    mockApi({})
    renderApp('/login', null)
    const heading = await screen.findByRole('heading', { level: 1, name: 'Choreion' })
    expect(heading.querySelector('img')).toHaveAttribute('src', '/brand/logo.svg')
  })
})
