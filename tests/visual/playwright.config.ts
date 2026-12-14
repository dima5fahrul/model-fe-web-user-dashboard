import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from '@playwright/test'

// Visual parity: every case opens the React prototype (5173) and this portal (5174) side by side
// and compares screenshots and #root markup. See README.md.
// PROTOTYPE_DIR is relative to the repo root (or absolute); webServer cwd would otherwise resolve against this folder.
const repoRoot = fileURLToPath(new URL('../..', import.meta.url))
const prototypeDir = resolve(repoRoot, process.env.PROTOTYPE_DIR ?? '../dashboard')

export default defineConfig({
  testDir: '.',
  testMatch: '*.spec.ts',
  outputDir: '../../test-results',
  fullyParallel: true,
  reporter: [['list']],
  timeout: 60_000,
  use: { browserName: 'chromium', deviceScaleFactor: 1 },
  webServer: [
    {
      command: 'npm run dev -- --port 5173 --strictPort',
      cwd: prototypeDir,
      url: 'http://localhost:5173',
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
    {
      command: 'npm run dev',
      cwd: repoRoot,
      url: 'http://localhost:5174',
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
    {
      // Second portal with the "Back to admin" link configured. "/" is where the prototype's own
      // link points, so href matches. Separate cacheDir: two dev servers must not share deps optimizing.
      command: 'npx vite --port 5175 --strictPort',
      cwd: repoRoot,
      env: { VITE_ADMIN_PANEL_URL: '/', VITE_CACHE_DIR: 'node_modules/.vite-admin-url' },
      url: 'http://localhost:5175',
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
  ],
})
