import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import askHandler from './api/ask.js'

// Serve /api/ask in `npm run dev` using the same handler as Vercel.
function devAskApi() {
  return {
    name: 'dev-ask-api',
    configureServer(server) {
      server.middlewares.use('/api/ask', async (req, res) => {
        try {
          await askHandler(req, res)
        } catch (error) {
          console.error('dev /api/ask error:', error)
          if (!res.headersSent) res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: 'Server error' }))
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  if (env.GROQ_API_KEY && !process.env.GROQ_API_KEY) {
    process.env.GROQ_API_KEY = env.GROQ_API_KEY
  }

  return {
    plugins: [react(), devAskApi()],
  }
})
