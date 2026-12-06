import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Runs the same Node API used in production inside the Vite dev server.
 * Only requests beginning with /api are intercepted.
 */
function researchGraphApi(): Plugin {
  return {
    name: 'researchgraph-neon-api',
    configureServer(server) {
      const entry = pathToFileURL(resolve(process.cwd(), 'server/api.mjs')).href

      server.middlewares.use((req, res, next) => {
        const url = req.url ?? ''
        if (url !== '/api' && !url.startsWith('/api/')) return next()

        void import(/* @vite-ignore */ entry)
          .then(({ apiHandler }) => apiHandler(req, res))
          .catch(next)
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), researchGraphApi()],
  server: { port: 5173, host: '127.0.0.1' },
  build: { target: 'es2020' },
})
