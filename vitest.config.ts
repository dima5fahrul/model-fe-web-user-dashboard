import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [svelte()],
  resolve: { conditions: ['browser'] },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.ts', 'tests/visual/**/*.test.ts', 'tests/depcruise/*.test.ts'],
    setupFiles: ['src/test/setup.ts'],
  },
})
