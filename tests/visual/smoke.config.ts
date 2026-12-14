import { defineConfig } from '@playwright/test'

// Build smoke: every route of the production build served by nginx (scripts/deep-link-check.sh --keep
// leaves it on :8089). Catches lazy routes that render nothing in a production build. See README.md.
export default defineConfig({
  testDir: '.',
  testMatch: '*.smoke.ts',
  outputDir: '../../test-results',
  fullyParallel: true,
  reporter: [['list']],
  timeout: 30_000,
  use: { browserName: 'chromium', baseURL: 'http://localhost:8089' },
  // SMOKE_PREVIEW=1 (CI): serve dist with `vite preview` on the same port instead of the nginx container.
  webServer: process.env.SMOKE_PREVIEW
    ? { command: 'npx vite preview --base /app/ --port 8089 --strictPort', cwd: '../..', url: 'http://localhost:8089/app/', timeout: 30_000 }
    : undefined,
})
