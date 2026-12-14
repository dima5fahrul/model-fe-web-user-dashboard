import { expect, test } from '@playwright/test'
import { cases } from './cases.ts'
import { mockApi, unmatched } from './mockApi.ts'
import { prepare, type Persona } from './personas.ts'
import { playgroundData } from './playgroundFixtures.ts'

// One visual case per route, reused for its persona, fixtures and "page has content" selector.
const byName = (name: string) => {
  const c = cases.find((x) => x.name === name)
  if (!c) throw new Error(`no visual case ${name}`)
  return c
}
interface SmokeRoute { path: string; persona: Persona; ready: string; overrides?: Record<string, unknown>; landsOn?: string }
const fromCase = (name: string, landsOn?: string): SmokeRoute => {
  const c = byName(name)
  return { path: c.path, persona: c.persona, ready: c.ready, overrides: c.overrides, landsOn }
}
const routes: SmokeRoute[] = [
  fromCase('login'),
  fromCase('register'),
  fromCase('dashboard-member'),
  fromCase('usage'),
  fromCase('logs'),
  fromCase('billing-member'),
  fromCase('models'),
  fromCase('keys'),
  // Owners keep their keys in Company: /me/keys lands on the keys tab.
  fromCase('company-keys-redirect', '/app/me/company?tab=keys'),
  fromCase('smart'),
  fromCase('guides'),
  { path: '/me/chat', persona: 'member', ready: '.user-composer-model select option[value="gpt-4o-v1"]', overrides: playgroundData },
  fromCase('profile'),
  fromCase('company'),
  fromCase('prompts'),
  fromCase('skills'),
  // Unknown paths and "/" go to /me, or /login without a token.
  { path: '/nope', persona: 'member', ready: byName('dashboard-member').ready, overrides: byName('dashboard-member').overrides, landsOn: '/app/me' },
  { path: '/me/usage', persona: 'anon', ready: 'form', landsOn: '/app/login' },
]

for (const r of routes) {
  test(`${r.persona} ${r.path}`, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await prepare(page, { persona: r.persona, theme: 'light', lang: 'id' })
    await mockApi(page, r.persona, r.overrides)
    await page.goto(`/app${r.path}`)
    await expect(page.locator(r.ready).first()).toBeAttached({ timeout: 15_000 })
    await expect(page.locator('#root')).not.toBeEmpty()
    if (r.landsOn) await expect(page).toHaveURL((u) => `${u.pathname}${u.search}` === r.landsOn)
    expect(errors, 'uncaught page errors').toEqual([])
    expect(unmatched.get(page), 'endpoints without fixture').toEqual([])
  })
}
