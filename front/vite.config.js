import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { crx } from '@crxjs/vite-plugin'
import manifest from './manifest.json' with { type: 'json' }
import fs from 'fs'
import path from 'path'

export default defineConfig({
  plugins: [
    react(),
    crx({ manifest }),
    {
      name: 'fix-crxjs-service-worker',
      apply: 'build',
      closeBundle() {
        const distDir = path.resolve(import.meta.dirname, 'dist')
        const loaderPath = path.join(distDir, 'service-worker-loader.js')
        if (!fs.existsSync(loaderPath)) return

        const assetsDir = path.join(distDir, 'assets')
        const swFile = fs.readdirSync(assetsDir).find(f => f.startsWith('service-worker.js-') && f.endsWith('.js'))
        if (!swFile) return

        fs.writeFileSync(loaderPath, `import './assets/${swFile}';\n`)
        console.log(`[fix-crxjs] Patched service-worker-loader.js → ./assets/${swFile}`)
      },
    },
  ],
})
