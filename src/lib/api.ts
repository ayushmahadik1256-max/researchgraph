export type SessionUser = {
  id: string
  username: string
  email: string
  createdAt: string
}

export type WorkspaceRecord = {
  state: unknown | null
  revision: number
  updatedAt: string
}

export type AuthResponse = {
  user: SessionUser
  workspace: WorkspaceRecord
}

export type SaveResponse = {
  revision: number
  updatedAt: string
}

export class ApiError extends Error {
  status: number
  code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      credentials: 'same-origin',
      ...init,
      headers: {
        ...(init?.body ? { 'content-type': 'application/json' } : {}),
        ...init?.headers,
      },
    })
  } catch {
    throw new ApiError(
      0,
      'network_error',
      'Could not reach the ResearchGraph server. Restart `npm run dev` and try again.',
    )
  }

  let payload: Record<string, unknown> = {}
  try {
    payload = (await response.json()) as Record<string, unknown>
  } catch {
    payload = {}
  }

  if (!response.ok) {
    throw new ApiError(
      response.status,
      typeof payload.error === 'string' ? payload.error : 'request_failed',
      typeof payload.message === 'string'
        ? payload.message
        : 'The server could not complete that request.',
    )
  }

  return payload as T
}

export function signUp(input: { username: string; email: string; password: string }) {
  return request<AuthResponse>('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function signIn(input: { email: string; password: string }) {
  return request<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function getSession(): Promise<AuthResponse | null> {
  try {
    return await request<AuthResponse>('/api/auth/me')
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 503)) return null
    return null
  }
}

export async function signOut() {
  return request<{ ok: true }>('/api/auth/logout', { method: 'POST' })
}

export async function getWorkspace(): Promise<WorkspaceRecord> {
  const response = await request<{ workspace: WorkspaceRecord }>('/api/workspace')
  return response.workspace
}

export function saveWorkspace(state: unknown) {
  return request<SaveResponse>('/api/workspace', {
    method: 'PUT',
    body: JSON.stringify({ state }),
  })
}

export function friendlyApiError(error: unknown): string {
  if (error instanceof ApiError) return error.message
  if (error instanceof Error) return error.message
  return 'Something went wrong. Try again.'
}
