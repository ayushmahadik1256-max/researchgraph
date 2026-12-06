import { readFileSync } from 'node:fs'
import { Pool } from 'pg'
import { loadEnv } from './env.mjs'

loadEnv()

let pool
let schemaPromise

export function databaseConfigured() {
  return Boolean(process.env.DATABASE_URL?.trim())
}

function createPool() {
  const connectionString = process.env.DATABASE_URL?.trim()
  if (!connectionString) return null

  const needsSsl = /neon\.tech|sslmode=(require|verify)/i.test(connectionString)

  return new Pool({
    connectionString,
    ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  })
}

export function getPool() {
  if (pool === undefined) pool = createPool()
  return pool
}

export async function ensureSchema() {
  const active = getPool()
  if (!active) {
    const error = new Error('DATABASE_URL is not configured')
    error.code = 'DB_NOT_CONFIGURED'
    throw error
  }

  if (!schemaPromise) {
    const sql = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8')
    schemaPromise = active.query(sql).catch((error) => {
      schemaPromise = undefined
      throw error
    })
  }

  return schemaPromise
}

export async function query(text, params) {
  await ensureSchema()
  return getPool().query(text, params)
}

export async function withClient(fn) {
  await ensureSchema()
  const client = await getPool().connect()
  try {
    return await fn(client)
  } finally {
    client.release()
  }
}
