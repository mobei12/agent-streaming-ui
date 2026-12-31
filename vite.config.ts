import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const pagesBase = process.env.GITHUB_PAGES === 'true' ? '/agent-streaming-ui/' : '/'

export default defineConfig({
  plugins: [react()],
  base: pagesBase,
})
