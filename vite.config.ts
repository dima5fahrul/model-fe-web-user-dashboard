import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vite'
import { compression } from 'vite-plugin-compression2'

// base is '/app/' in production because the dashboard deploys at
// modexa.linkit360.ai/app. Dev stays at '/' on port 5174 so it can run
// next to the React prototype on 5173.
// `vite --mode mock` (npm run dev:mock) answers the API from fixtures instead of the gateway.
export default defineConfig(async ({ command, mode }) => ({
  base: command === 'build' ? '/app/' : '/',
  // The visual harness runs a second dev server (with VITE_ADMIN_PANEL_URL) and gives it its own cache.
  cacheDir: process.env.VITE_CACHE_DIR ?? 'node_modules/.vite',
  plugins: [
    svelte(),
    ...(command === 'serve' && mode === 'mock' ? [(await import('./mock/plugin.ts')).mockApi()] : []),
    // `vite build --mode mock` (npm run build:mock): static prototype with the mock inside the page.
    ...(command === 'build' && mode === 'mock' ? [(await import('./mock/plugin.ts')).mockBuild()] : []),
    // Precompressed .gz/.br next to every text asset: nginx serves them with gzip_static (and brotli_static where available).
    ...(command === 'build' ? [compression({ algorithms: ['gzip', 'brotliCompress'], exclude: [/\.(png|jpe?g|webp|avif|woff2?)$/i], threshold: 1024 })] : []),
  ],
  build: {
    rolldownOptions: {
      output: {
        // Long-cache vendor chunk: it changes far less often than app code.
        codeSplitting: {
          groups: [
            { name: 'vendor-svelte', test: /node_modules[\\/](svelte|sv-router|@tanstack)[\\/]/, priority: 20 },
          ],
        },
      },
    },
  },
  server: {
    port: 5174,
    strictPort: true,
    proxy: mode === 'mock' ? undefined : {
      '/api': 'http://localhost:8080',
      // OpenAI-compatible inference endpoint, so the base URL shown in the integration guides works locally.
      '/v1': 'http://localhost:8080',
    },
  },
}))
