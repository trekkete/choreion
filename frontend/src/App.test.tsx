import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'

describe('App', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('shows the backend version when the API answers', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ name: 'choreion', version: '9.9.9' }), { status: 200 }),
        ),
    )
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Choreion' })).toBeInTheDocument()
    expect(await screen.findByText('Backend v9.9.9')).toBeInTheDocument()
  })

  it('reports an unreachable backend', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('network')))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<App />)
    expect(await screen.findByText('Backend non raggiungibile')).toBeInTheDocument()
  })
})
