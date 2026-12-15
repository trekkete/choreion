const TOKEN_KEY = 'choreion.token'

/** Error returned by the backend as a problem detail with a stable `code`. */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details: Record<string, unknown>

  constructor(
    status: number,
    code: string,
    message: string,
    details: Record<string, unknown> = {},
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export const UNAUTHORIZED_EVENT = 'choreion:unauthorized'
/**
 * A request about a project answered that the project is not available (any more): access revoked,
 * person removed, project blocked or deleted. `detail` of the event = the project id.
 */
export const PROJECT_UNAVAILABLE_EVENT = 'choreion:project-unavailable'
export const PROJECT_UNAVAILABLE = 'project_unavailable'

let token: string | null = readStoredToken()

function readStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function getToken(): string | null {
  return token
}

export function setToken(value: string | null): void {
  token = value
  try {
    if (value) localStorage.setItem(TOKEN_KEY, value)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    // Storage unavailable (private mode): keep the token in memory only.
  }
}

interface RequestOptions {
  method?: string
  body?: unknown
  signal?: AbortSignal
  /** Send a FormData body as multipart. */
  form?: FormData
  /** Keep the request alive while the page unloads (lock release). */
  keepalive?: boolean
}

const PROJECT_PATH = /^\/projects\/([0-9a-f-]{36})(\/|$)/

async function send(path: string, options: RequestOptions): Promise<Response> {
  const headers: Record<string, string> = {}
  if (token) headers.Authorization = `Bearer ${token}`
  let body: BodyInit | undefined
  if (options.form) {
    body = options.form
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(options.body)
  }
  const response = await fetch(`/api${path}`, {
    method: options.method ?? 'GET',
    headers,
    body,
    signal: options.signal,
    keepalive: options.keepalive,
  })
  if (!response.ok) {
    const error = await toError(response)
    const project = PROJECT_PATH.exec(path)?.[1]
    if (project && error.code === PROJECT_UNAVAILABLE) {
      window.dispatchEvent(new CustomEvent(PROJECT_UNAVAILABLE_EVENT, { detail: project }))
    }
    throw error
  }
  return response
}

async function toError(response: Response): Promise<ApiError> {
  let problem: Record<string, unknown> = {}
  try {
    problem = (await response.json()) as Record<string, unknown>
  } catch {
    // Not a JSON body (e.g. proxy error page).
  }
  const { code, detail, ...rest } = problem
  if (response.status === 401 && token) {
    window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
  }
  return new ApiError(
    response.status,
    typeof code === 'string' ? code : `http_${response.status}`,
    typeof detail === 'string' ? detail : response.statusText,
    rest,
  )
}

/** JSON request; returns undefined for 204 responses. */
export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await send(path, options)
  if (response.status === 204 || response.headers.get('Content-Length') === '0') {
    return undefined as T
  }
  const text = await response.text()
  return (text ? JSON.parse(text) : undefined) as T
}

/** Binary download; returns the blob and the server-provided file name. */
export async function download(path: string): Promise<{ blob: Blob; filename: string | null }> {
  const response = await send(path, {})
  const disposition = response.headers.get('Content-Disposition') ?? ''
  const match =
    /filename\*=UTF-8''([^;]+)/i.exec(disposition) ?? /filename="?([^";]+)"?/i.exec(disposition)
  return { blob: await response.blob(), filename: match ? decodeURIComponent(match[1]) : null }
}
