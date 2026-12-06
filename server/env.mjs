import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

/**
 * Minimal .env loader with no extra dependency.
 * Shell-provided values always win over .env files.
 */
export function loadEnv(cwd = process.cwd()) {
  for (const filename of ['.env.local', '.env']) {
    const file = resolve(cwd, filename)
    if (!existsSync(file)) continue

    let text = ''
    try {
      text = readFileSync(file, 'utf8')
    } catch {
      continue
    }

    for (const rawLine of text.split(/\r?\n/)) {
      const line = rawLine.trim()
      if (!line || line.startsWith('#')) continue

      const eq = line.indexOf('=')
      if (eq <= 0) continue

      const key = line.slice(0, eq).trim()
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue

      let value = line.slice(eq + 1).trim()
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1)
      }
      value = value.replace(/\\n/g, '\n')

      if (process.env[key] === undefined) process.env[key] = value
    }
  }
}
