import { randomUUID } from 'node:crypto'
import {
  clearSessionCookie,
  createSession,
  destroySession,
  hashPassword,
  readSession,
  sessionCookie,
  verifyPassword,
} from './auth.mjs'
import { databaseConfigured, query, withClient } from './db.mjs'

const MAX_BODY_BYTES = 4 * 1024 * 1024
const USERNAME = /^[A-Za-z0-9_.-]{3,24}$/
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

class ApiError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}

function json(res, status, payload, headers = {}) {
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    ...headers,
  })
  res.end(body)
}

function isSecure(req) {
  const forwarded = req.headers['x-forwarded-proto']
  if (typeof forwarded === 'string' && forwarded.split(',')[0].trim() === 'https') {
    return true
  }
  return Boolean(req.socket?.encrypted)
}

function assertSameOrigin(req) {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method ?? '')) return
  const origin = req.headers.origin
  if (!origin) return

  const host = req.headers.host
  if (!host) throw new ApiError(403, 'origin_rejected', 'Missing host header.')

  const proto = isSecure(req) ? 'https' : 'http'
  if (origin !== `${proto}://${host}`) {
    throw new ApiError(403, 'origin_rejected', 'Cross-origin writes are not allowed.')
  }
}

async function readJson(req) {
  const length = Number(req.headers['content-length'] ?? 0)
  if (Number.isFinite(length) && length > MAX_BODY_BYTES) {
    throw new ApiError(413, 'payload_too_large', 'That workspace is too large to sync.')
  }

  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY_BYTES) {
      throw new ApiError(413, 'payload_too_large', 'That workspace is too large to sync.')
    }
    chunks.push(chunk)
  }

  if (!size) throw new ApiError(400, 'empty_body', 'A JSON body is required.')

  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new ApiError(400, 'invalid_json', 'The request body must be valid JSON.')
  }
}

function publicUser(row) {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    createdAt:
      row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  }
}

function workspaceView(row) {
  if (!row) {
    return { state: null, revision: 0, updatedAt: new Date().toISOString() }
  }
  return {
    state: row.state ?? null,
    revision: Number(row.revision ?? 0),
    updatedAt:
      row.updated_at instanceof Date
        ? row.updated_at.toISOString()
        : String(row.updated_at ?? new Date().toISOString()),
  }
}

async function getWorkspace(userId) {
  const { rows } = await query(
    'SELECT state, revision, updated_at FROM workspaces WHERE user_id = $1',
    [userId],
  )
  return workspaceView(rows[0])
}

function validateSignup(body) {
  const username = typeof body?.username === 'string' ? body.username.trim() : ''
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body?.password === 'string' ? body.password : ''

  if (!USERNAME.test(username)) {
    throw new ApiError(
      400,
      'invalid_username',
      'Username must be 3–24 characters using letters, numbers, dot, dash or underscore.',
    )
  }
  if (!EMAIL.test(email) || email.length > 254) {
    throw new ApiError(400, 'invalid_email', 'Enter a valid email address.')
  }
  if (password.length < 8 || password.length > 200) {
    throw new ApiError(400, 'invalid_password', 'Password must be between 8 and 200 characters.')
  }

  return { username, email, password }
}

function validateLogin(body) {
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body?.password === 'string' ? body.password : ''
  if (!email || !password) {
    throw new ApiError(400, 'missing_credentials', 'Email and password are required.')
  }
  return { email, password }
}

function validateWorkspaceState(state) {
  if (!state || typeof state !== 'object' || Array.isArray(state)) {
    throw new ApiError(400, 'invalid_workspace', 'Workspace state must be an object.')
  }

  const limits = [
    ['nodes', 2000],
    ['edges', 5000],
    ['suggestions', 1000],
    ['agents', 100],
    ['memories', 1000],
    ['logs', 400],
  ]
  for (const [key, max] of limits) {
    if (state[key] === undefined) continue
    if (!Array.isArray(state[key])) {
      throw new ApiError(400, 'invalid_workspace', `Workspace.${key} must be an array.`)
    }
    if (state[key].length > max) {
      throw new ApiError(400, 'invalid_workspace', `Workspace.${key} exceeds the limit.`)
    }
  }

  let serialized
  try {
    serialized = JSON.stringify(state)
  } catch {
    throw new ApiError(400, 'invalid_workspace', 'Workspace state could not be serialized.')
  }
  if (Buffer.byteLength(serialized, 'utf8') > MAX_BODY_BYTES) {
    throw new ApiError(413, 'payload_too_large', 'That workspace is too large to sync.')
  }
  return serialized
}

async function handleSignup(req, res) {
  const body = await readJson(req)
  const { username, email, password } = validateSignup(body)
  const { hash, salt } = hashPassword(password)
  const userId = randomUUID()

  try {
    await withClient(async (client) => {
      await client.query('BEGIN')
      try {
        await client.query(
          `INSERT INTO users (id, username, email, password_hash, password_salt)
           VALUES ($1, $2, $3, $4, $5)`,
          [userId, username, email, hash, salt],
        )
        await client.query(
          `INSERT INTO workspaces (user_id, name, state)
           VALUES ($1, $2, NULL)`,
          [userId, `${username}'s workspace`],
        )
        await client.query('COMMIT')
      } catch (error) {
        await client.query('ROLLBACK')
        throw error
      }
    })
  } catch (error) {
    if (error?.code === '23505') {
      throw new ApiError(
        409,
        'account_exists',
        'That email or username is already registered. Sign in instead.',
      )
    }
    throw error
  }

  const session = await createSession(userId)
  const { rows } = await query(
    'SELECT id, username, email, created_at FROM users WHERE id = $1',
    [userId],
  )

  json(
    res,
    201,
    {
      user: publicUser(rows[0]),
      workspace: await getWorkspace(userId),
    },
    {
      'set-cookie': sessionCookie(session.token, session.expiresAt, isSecure(req)),
    },
  )
}

async function handleLogin(req, res) {
  const body = await readJson(req)
  const { email, password } = validateLogin(body)

  const { rows } = await query(
    `SELECT id, username, email, created_at, password_hash, password_salt
       FROM users
      WHERE lower(email) = lower($1)`,
    [email],
  )
  const user = rows[0]

  if (!user || !verifyPassword(password, user.password_hash, user.password_salt)) {
    await new Promise((resolve) => setTimeout(resolve, 250))
    throw new ApiError(401, 'invalid_credentials', 'Email or password is incorrect.')
  }

  const session = await createSession(user.id)

  json(
    res,
    200,
    {
      user: publicUser(user),
      workspace: await getWorkspace(user.id),
    },
    {
      'set-cookie': sessionCookie(session.token, session.expiresAt, isSecure(req)),
    },
  )
}

async function handleMe(req, res) {
  const session = await readSession(req)
  if (!session) {
    throw new ApiError(401, 'unauthenticated', 'Sign in to open your workspace.')
  }

  json(res, 200, {
    user: publicUser(session),
    workspace: await getWorkspace(session.id),
  })
}

async function handleWorkspaceGet(req, res) {
  const session = await readSession(req)
  if (!session) {
    throw new ApiError(401, 'unauthenticated', 'Sign in to open your workspace.')
  }
  json(res, 200, { workspace: await getWorkspace(session.id) })
}

async function handleWorkspacePut(req, res) {
  const session = await readSession(req)
  if (!session) {
    throw new ApiError(401, 'unauthenticated', 'Sign in to open your workspace.')
  }

  const body = await readJson(req)
  const serialized = validateWorkspaceState(body?.state)

  const { rows } = await query(
    `UPDATE workspaces
        SET state = $1::jsonb,
            revision = revision + 1,
            updated_at = now()
      WHERE user_id = $2
      RETURNING revision, updated_at`,
    [serialized, session.id],
  )

  if (!rows[0]) {
    throw new ApiError(404, 'workspace_missing', 'That workspace no longer exists.')
  }

  json(res, 200, {
    revision: Number(rows[0].revision),
    updatedAt:
      rows[0].updated_at instanceof Date
        ? rows[0].updated_at.toISOString()
        : String(rows[0].updated_at),
  })
}

async function handleLogout(req, res) {
  await destroySession(req)
  json(
    res,
    200,
    { ok: true },
    { 'set-cookie': clearSessionCookie(isSecure(req)) },
  )
}

async function handleHealth(req, res) {
  let database = 'not_configured'
  let message = 'Add DATABASE_URL to .env.local, then restart the server.'

  if (databaseConfigured()) {
    try {
      await query('SELECT 1')
      database = 'connected'
      message = 'Neon connection is ready.'
    } catch {
      database = 'unavailable'
      message = 'DATABASE_URL is set but Neon could not be reached.'
    }
  }

  json(res, database === 'unavailable' ? 503 : 200, {
    ok: database !== 'unavailable',
    database,
    message,
    time: new Date().toISOString(),
  })
}

export async function apiHandler(req, res) {
  try {
    const url = new URL(req.url ?? '/', 'http://localhost')
    const path = url.pathname.replace(/^\/api(?=\/|$)/, '') || '/'
    const method = (req.method ?? 'GET').toUpperCase()

    assertSameOrigin(req)

    if (method === 'GET' && path === '/health') return await handleHealth(req, res)

    if (method === 'POST' && path === '/auth/signup') return await handleSignup(req, res)
    if (method === 'POST' && path === '/auth/login') return await handleLogin(req, res)
    if (method === 'POST' && path === '/auth/logout') return await handleLogout(req, res)
    if (method === 'GET' && path === '/auth/me') return await handleMe(req, res)

    if (method === 'GET' && path === '/workspace') return await handleWorkspaceGet(req, res)
    if (method === 'PUT' && path === '/workspace') return await handleWorkspacePut(req, res)

    if (['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      throw new ApiError(404, 'not_found', 'Unknown API route.')
    }
    throw new ApiError(405, 'method_not_allowed', 'Method not allowed.')
  } catch (error) {
    if (error instanceof ApiError) {
      return json(res, error.status, { error: error.code, message: error.message })
    }

    if (error?.code === 'DB_NOT_CONFIGURED') {
      return json(res, 503, {
        error: 'database_not_configured',
        message: 'Neon is not connected. Add DATABASE_URL to .env.local and restart the server.',
      })
    }

    if (
      error?.code === 'ECONNREFUSED' ||
      error?.code === 'ENOTFOUND' ||
      error?.code === 'ETIMEDOUT' ||
      error?.code === '28P01' ||
      error?.code === '3D000' ||
      error?.code === '57P01'
    ) {
      console.error('[researchgraph:api] database error:', error.code)
      return json(res, 503, {
        error: 'database_unavailable',
        message: 'The Neon database is unavailable. Check DATABASE_URL and try again.',
      })
    }

    console.error('[researchgraph:api]', error)
    return json(res, 500, {
      error: 'server_error',
      message: 'The server could not complete that request.',
    })
  }
}
