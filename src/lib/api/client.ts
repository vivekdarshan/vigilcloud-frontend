import { useSession } from './session'
import { type Session } from './types'

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1'

export class ApiError extends Error {
  constructor(
    message: string,
    /** 0 when the server couldn't be reached */
    readonly status: number
  ) {
    super(message)
  }
}

type Params = Record<string, string | number | boolean | string[] | undefined>
type Options = { method?: string; body?: unknown; params?: Params }

async function send(path: string, options: Options, init: RequestInit) {
  const url = new URL(API_URL + path)
  for (const [key, value] of Object.entries(options.params ?? {})) {
    // A list is sent as a repeated parameter
    for (const v of Array.isArray(value) ? value : [value])
      if (v !== undefined && v !== '') url.searchParams.append(key, String(v))
  }
  const headers = new Headers(init.headers)
  if (options.body !== undefined)
    headers.set('Content-Type', 'application/json')
  let response: Response
  try {
    response = await fetch(url, {
      ...init,
      method: options.method ?? 'GET',
      headers,
      body:
        options.body === undefined ? undefined : JSON.stringify(options.body),
      // Connection tests make several cloud API calls
      signal: AbortSignal.timeout(60_000),
    })
  } catch {
    throw new ApiError("Can't reach the server.", 0)
  }
  if (response.ok) return response.status === 204 ? undefined : response.json()
  // Show the API's own message
  const problem = await response.json().catch(() => null)
  throw new ApiError(
    typeof problem?.title === 'string'
      ? problem.title
      : 'Something went wrong. Try again.',
    response.status
  )
}

/** For /auth calls: sends the refresh cookie, and never retries on a 401. */
export function authRequest<T>(path: string, body?: unknown): Promise<T> {
  return send(path, { method: 'POST', body }, { credentials: 'include' })
}

let refreshing: Promise<boolean> | null = null

/**
 * Get a new access token using the refresh cookie. Resolves to false if the
 * session has ended. Each refresh token works once, so calls in this tab share
 * one request, and a lock makes other tabs wait their turn.
 */
export function refreshSession(): Promise<boolean> {
  const refresh = async () => {
    try {
      useSession.getState().start(await authRequest<Session>('/auth/refresh'))
      return true
    } catch (error) {
      // Only a 401 means signed out. Don't sign people out when offline.
      if (!(error instanceof ApiError) || error.status !== 401) throw error
      useSession.getState().end()
      return false
    }
  }
  refreshing ??= (
    navigator.locks
      ? navigator.locks.request('vigilcloud-refresh', refresh)
      : refresh()
  ).finally(() => {
    refreshing = null
  }) as Promise<boolean>
  return refreshing
}

export async function api<T>(path: string, options: Options = {}): Promise<T> {
  const attempt = (): Promise<T> =>
    send(path, options, {
      headers: { Authorization: `Bearer ${useSession.getState().accessToken}` },
    })
  try {
    return await attempt()
  } catch (error) {
    const expired = error instanceof ApiError && error.status === 401
    if (expired && (await refreshSession())) return attempt()
    throw error
  }
}
