import { execSync } from 'node:child_process'
import { defineConfig } from 'vite'
import preact from '@preact/preset-vite'
import { VitePWA } from 'vite-plugin-pwa'

const version = () => { try { return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() } catch { return '' } }

export default defineConfig({
  define: { __VERSION__: JSON.stringify(version()) }, // told along with what breaks
  build: { sourcemap: 'hidden' }, // for tools/where.mjs
  server: { proxy: { '/api': { target: 'http://localhost:8787', ws: true } } }, // npm run server
  plugins: [
    preact(),
    VitePWA({
      registerType: 'prompt', // never reload mid-sale; the cashier taps Update
      includeAssets: ['icon.svg'],
      workbox: { globPatterns: ['**/*.{js,css,html,woff2,wasm}'] },
      manifest: {
        name: 'POS',
        short_name: 'POS',
        lang: 'en-US',
        display: 'standalone',
        background_color: '#f2f3f5',
        theme_color: '#f2f3f5',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
