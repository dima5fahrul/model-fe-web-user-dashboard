import { afterEach, beforeEach, expect, test, vi } from 'vitest'

beforeEach(() => {
  vi.resetModules()
  localStorage.clear()
  sessionStorage.clear()
  document.documentElement.removeAttribute('data-theme')
  document.body.innerHTML = '<div id="root"></div>'
})

afterEach(() => {
  document.body.innerHTML = ''
  history.replaceState(null, '', '/')
})

test('unauthenticated /me ends on the /login page', async () => {
  history.replaceState(null, '', '/me')
  const { bootstrap } = await import('./bootstrap')
  const { unmount } = await import('svelte')
  const app = bootstrap(document.getElementById('root')!)
  await vi.waitFor(() => {
    expect(location.pathname).toBe('/login')
    expect(document.querySelector('[data-placeholder="/login"]')).not.toBeNull()
  })
  unmount(app)
})

test('a stored dark theme is applied on startup', async () => {
  localStorage.setItem('ai_gateway_theme', 'dark')
  const { bootstrap } = await import('./bootstrap')
  const { unmount } = await import('svelte')
  const app = bootstrap(document.getElementById('root')!)
  expect(document.documentElement.dataset.theme).toBe('dark')
  unmount(app)
})

test('a stored language is used after a fresh import', async () => {
  localStorage.setItem('ai_gateway_lang', 'en')
  const { locale } = await import('../shared/i18n/locale.svelte')
  expect(locale.lang).toBe('en')
})
