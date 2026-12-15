import { afterEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError, PROJECT_UNAVAILABLE_EVENT, setToken, UNAUTHORIZED_EVENT } from './client'

describe('api client', () => {
  afterEach(() => setToken(null))

  it('sends the token and parses JSON', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    setToken('abc')
    await expect(api('/x')).resolves.toEqual({ ok: true })
    const init = fetchMock.mock.calls[0][1] as RequestInit
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer abc')
  })

  it('turns problem details into ApiError with code and details', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response(
            JSON.stringify({ code: 'locked_by_other', detail: 'busy', holderName: 'Edo' }),
            { status: 423 },
          ),
        ),
    )
    const error = await api('/x').catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 423,
      code: 'locked_by_other',
      details: { holderName: 'Edo' },
    })
  })

  it('signals an expired session on 401', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 401 })))
    setToken('expired')
    const listener = vi.fn()
    window.addEventListener(UNAUTHORIZED_EVENT, listener)
    await api('/x').catch(() => undefined)
    window.removeEventListener(UNAUTHORIZED_EVENT, listener)
    expect(listener).toHaveBeenCalled()
  })

  it('signals a project that is no longer available, with its id', async () => {
    const id = '0f8fad5b-d9cb-469f-a165-70867728950e'
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ code: 'project_unavailable' }), { status: 404 }),
        ),
    )
    const listener = vi.fn()
    window.addEventListener(PROJECT_UNAVAILABLE_EVENT, listener)
    await api(`/projects/${id}/athletes`).catch(() => undefined)
    window.removeEventListener(PROJECT_UNAVAILABLE_EVENT, listener)
    expect((listener.mock.calls[0][0] as CustomEvent).detail).toBe(id)
  })

  it('returns undefined for 204', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })))
    await expect(api('/x', { method: 'DELETE' })).resolves.toBeUndefined()
  })
})
