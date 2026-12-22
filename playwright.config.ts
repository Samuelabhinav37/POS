import { defineConfig } from '@playwright/test'

const size = (name: string, width: number, height: number, touch = true) => ({ name, use: { viewport: { width, height }, hasTouch: touch, isMobile: touch } })
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: '40%',
  webServer: { command: 'npm run build && npx wrangler dev --port 4199 --persist-to test-results/server --var NEW_SHOPS:100000 --var MAILS:100000 --var SHOW_CODES:1 --show-interactive-dev-session=false', url: 'http://localhost:4199', reuseExistingServer: false },
  expect: { timeout: 3000 },
  use: { baseURL: 'http://localhost:4199', channel: 'chrome', actionTimeout: 3000 },
  projects: [
    size('small-phone', 360, 640), size('phone', 390, 844), size('tablet', 820, 1180), size('tablet-side', 1180, 820), size('computer', 1440, 900, false),
  ],
})
