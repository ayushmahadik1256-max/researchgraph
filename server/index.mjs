import { createServer } from 'node:http'
import { promises as fs } from 'node:fs'
import { extname, join, normalize, resolve } from 'node:path'
import { apiHandler } from './api.mjs'
import { databaseConfigured } from './db.mjs'

const DIST = resolve(process.cwd(), 'dist')
const PORT = Number(process.env.PORT ?? 4173)
const HOST = process.env.HOST ?? '0.0.0.0'

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
}

const SECURITY_HEADERS = {
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
}

function send(res, status, body, headers = {}) {
  res.writeHead(status, { ...SECURITY_HEADERS, ...headers })
  res.end(body)
}

async function serveStatic(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return send(res, 405, 'Method Not Allowed', { 'content-type': 'text/plain; charset=utf-8' })
  }

  let pathname
  try {
    pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname)
  } catch {
    return send(res, 400, 'Bad Request', { 'content-type': 'text/plain; charset=utf-8' })
  }

  if (pathname === '/') pathname = '/index.html'

  const filePath = normalize(join(DIST, pathname))
  if (!filePath.startsWith(DIST)) {
    return send(res, 403, 'Forbidden', { 'content-type': 'text/plain; charset=utf-8' })
  }

  let data
  let servedPath = pathname
  try {
    data = await fs.readFile(filePath)
  } catch {
    const looksLikeAsset = extname(pathname) !== ''
    if (looksLikeAsset) {
      return send(res, 404, 'Not Found', { 'content-type': 'text/plain; charset=utf-8' })
    }
    try {
      data = await fs.readFile(join(DIST, 'index.html'))
      servedPath = '/index.html'
    } catch {
      return send(res, 503, 'Build output not found. Run `npm run build` first.', {
        'content-type': 'text/plain; charset=utf-8',
      })
    }
  }

  const ext = extname(servedPath).toLowerCase()
  const isAsset = servedPath.startsWith('/assets/')
  return send(res, 200, req.method === 'HEAD' ? undefined : data, {
    'content-type': MIME[ext] ?? 'application/octet-stream',
    'cache-control': isAsset ? 'public, max-age=31536000, immutable' : 'no-cache',
  })
}

/**
 * Main request handler — works for both Node HTTP server and Vercel serverless.
 */
export async function handler(req, res) {
  try {
    const pathname = new URL(req.url ?? '/', `http://${req.headers.host}`).pathname
    if (pathname === '/api' || pathname.startsWith('/api/')) {
      await apiHandler(req, res)
      return
    }
    await serveStatic(req, res)
  } catch (error) {
    console.error('[researchgraph:http]', error)
    if (!res.headersSent) {
      send(res, 500, 'Internal Server Error', {
        'content-type': 'text/plain; charset=utf-8',
      })
    } else {
      res.end()
    }
  }
}

// Standalone server mode (npm run start / npm run preview)
// Use a simpler check that works cross-platform
if (process.argv[1] && import.meta.url.endsWith('server/index.mjs')) {
  const server = createServer(handler)
  server.listen(PORT, HOST, () => {
    const shown = HOST === '0.0.0.0' ? '127.0.0.1' : HOST
    console.log(`ResearchGraph running at http://${shown}:${PORT}`)
    console.log(
      databaseConfigured()
        ? 'Neon: DATABASE_URL detected. Schema will be checked on the first API request.'
        : 'Neon: DATABASE_URL missing. Demo still works; sign-up/login will return 503 until .env.local is configured.',
    )
  })
}