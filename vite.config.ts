import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'

/** Emits sw.js with the build's own file list, so the app shell works offline. */
function serviceWorker(): Plugin {
  return {
    name: 'kiwi-sw',
    apply: 'build',
    generateBundle(_, bundle) {
      const built = Object.keys(bundle)
        .filter((f) => !f.endsWith('.map') && !f.endsWith('.html'))
        .map((f) => `/${f}`)
      const shell = ['/', '/manifest.webmanifest', '/favicon.svg', '/icons/icon-192.png', ...built]
      const data = ['/places/index.geojson', '/places/land-cells.json']
      const version = createHash('sha256').update(shell.join('\n')).digest('hex').slice(0, 10)
      const source = readFileSync(new URL('./pwa/sw.js', import.meta.url), 'utf8')
        .replace('__VERSION__', version)
        .replace('__SHELL__', JSON.stringify(shell))
        .replace('__DATA__', JSON.stringify(data))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), serviceWorker()],
})
