import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { Page } from '@playwright/test'
import type { Persona } from './personas.ts'

// A fixture value is the envelope `data`. Wrap it with `respond()` for another status or an error.
export interface FixtureResponse { $status: number; $body: unknown; $contentType?: string; $headers?: Record<string, string> }
export type Fixtures = Record<string, unknown> // key: "METHOD /api/v1/path"

export function respond(status: number, body: unknown): FixtureResponse {
  return { $status: status, $body: body }
}
export function apiError(status: number, code: string, message = code): FixtureResponse {
  return respond(status, { data: null, error: { code, message } })
}

// A server-sent event stream (the playground's POST /api/v1/me/chat): `body` is sent as is.
export function sse(body: string, headers: Record<string, string> = {}): FixtureResponse {
  return { $status: 200, $body: body, $contentType: 'text/event-stream', $headers: headers }
}

function isResponse(v: unknown): v is FixtureResponse {
  return typeof v === 'object' && v !== null && '$status' in v
}

function load(name: string): Fixtures {
  const file = fileURLToPath(new URL(`./fixtures/${name}.json`, import.meta.url))
  return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Fixtures) : {}
}

// Unmatched requests recorded per page; parity.spec fails the test with this list.
export const unmatched = new WeakMap<Page, string[]>()

// Layering: fixtures/common.json < fixtures/<persona>.json < overrides.
// Matching is by method + pathname (query ignored, unless a key with the exact "?query" exists).
export async function mockApi(page: Page, persona: Persona, overrides: Fixtures = {}): Promise<void> {
  const table: Fixtures = { ...load('common'), ...load(persona), ...overrides }
  const misses: string[] = []
  unmatched.set(page, misses)
  await page.route('**/api/v1/**', async (route) => {
    const req = route.request()
    const url = new URL(req.url())
    const method = req.method()
    if (method === 'POST' && url.pathname === '/api/v1/rum/vitals') return route.fulfill({ status: 204 })
    const exact = `${method} ${url.pathname}${url.search}`
    const key = exact in table ? exact : `${method} ${url.pathname}`
    if (!(key in table)) {
      misses.push(exact)
      return route.fulfill({ status: 599, contentType: 'application/json', body: JSON.stringify({ data: null, error: { code: 'NO_FIXTURE', message: exact } }) })
    }
    const value = table[key]
    if (isResponse(value) && value.$contentType) {
      return route.fulfill({ status: value.$status, contentType: value.$contentType, headers: value.$headers, body: String(value.$body) })
    }
    const { status, body } = isResponse(value)
      ? { status: value.$status, body: value.$body }
      : { status: 200, body: { data: value, error: null } }
    return route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) })
  })
}
