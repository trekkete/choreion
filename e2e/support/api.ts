import { BASE_URL } from './env'

export class Api {
  constructor(private readonly token: string) {}

  static async login(email: string, password: string): Promise<Api> {
    const r = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    if (!r.ok) throw new Error(`login ${email}: ${r.status} ${await r.text()}`)
    return new Api(((await r.json()) as { token: string }).token)
  }

  async call<T = unknown>(method: string, path: string, body?: unknown): Promise<T> {
    const r = await fetch(`${BASE_URL}/api${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${this.token}`,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    if (!r.ok) throw new Error(`${method} ${path}: ${r.status} ${await r.text()}`)
    const text = await r.text()
    return (text ? JSON.parse(text) : undefined) as T
  }

  get = <T = unknown>(path: string) => this.call<T>('GET', path)
}

/** Waits until the stack answers (the backend may still be starting). */
export async function waitForStack(timeoutMs = 120_000) {
  const until = Date.now() + timeoutMs
  for (;;) {
    try {
      const r = await fetch(`${BASE_URL}/api/system/info`)
      if (r.ok) return
    } catch {
      // not up yet
    }
    if (Date.now() > until)
      throw new Error(`Choreion is not answering at ${BASE_URL}: run ./stack.sh up`)
    await new Promise((resolve) => setTimeout(resolve, 2000))
  }
}
