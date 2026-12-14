import type { Page } from '@playwright/test'

export type Persona = 'anon' | 'member' | 'owner' | 'admin'
export type Theme = 'light' | 'dark'
export type Lang = 'id' | 'en'

// Frozen clock for both apps so dates, "x minutes ago" and token expiry render identically.
export const FIXED_NOW = new Date('2026-12-10T09:00:00Z')

function b64url(value: unknown): string {
  return Buffer.from(JSON.stringify(value)).toString('base64url')
}

// The apps only read `customer_id` from the payload (empty means platform admin, see
// P:lib/session.ts); the other claims mirror the gateway's token so nothing looks odd.
const exp = Math.floor(FIXED_NOW.getTime() / 1000) + 24 * 3600
const claims: Record<Exclude<Persona, 'anon'>, Record<string, unknown>> = {
  member: { sub: 'usr_member', email: 'member@acme.test', customer_id: 'cus_acme', exp },
  owner: { sub: 'usr_owner', email: 'owner@acme.test', customer_id: 'cus_acme', exp },
  admin: { sub: 'usr_admin', email: 'admin@modexa.test', exp },
}

export function tokenFor(persona: Persona): string | null {
  if (persona === 'anon') return null
  return `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url(claims[persona])}.c2lnbmF0dXJl`
}

export interface PrepareOptions { persona: Persona; theme: Theme; lang: Lang }

// Seeds storage before any app script runs: token (localStorage, i.e. "remember me"), theme, language.
export async function prepare(page: Page, { persona, theme, lang }: PrepareOptions): Promise<void> {
  await page.clock.setFixedTime(FIXED_NOW)
  await page.addInitScript(
    ({ token, theme, lang }) => {
      try {
        if (token) localStorage.setItem('ai_gateway_token', token)
        localStorage.setItem('ai_gateway_theme', theme)
        localStorage.setItem('ai_gateway_lang', lang)
      } catch { /* storage blocked */ }
    },
    { token: tokenFor(persona), theme, lang },
  )
}
