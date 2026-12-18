// `npm run dev:mock` (vite --mode mock): answers /api/v1 from fixtures instead of the gateway, so the
// portal can be browsed without a backend. `npm run build:mock` (mockBuild below) bakes the same mock
// into a static build instead (mock/browser/install.ts); the normal build carries none of it.
// Log in with any password: an email starting with "member" gets the member view, anything else the owner.
import { readFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'
import type { FixtureResponse, Fixtures } from '../tests/visual/mockApi.ts'
import { fixturesFor, type MockPersona } from './fixtures.ts'

const b64url = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url')

function tokenFor(persona: MockPersona, email: string): string {
  const claims = { sub: `usr_${persona}`, email, customer_id: 'cus_acme', persona, exp: Math.floor(Date.now() / 1000) + 7 * 24 * 3600 }
  return `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url(claims)}.bW9jaw`
}

function personaOf(req: IncomingMessage): MockPersona | null {
  const token = /^Bearer (.+)$/.exec(req.headers.authorization ?? '')?.[1]
  if (!token) return null
  try {
    const claims = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8')) as { persona?: string }
    return claims.persona === 'member' ? 'member' : 'owner'
  } catch {
    return null
  }
}

async function readJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  let raw = ''
  for await (const chunk of req) raw += String(chunk)
  try {
    return JSON.parse(raw || '{}') as Record<string, unknown>
  } catch {
    return {}
  }
}

function send(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(body))
}
const ok = (res: ServerResponse, data: unknown) => send(res, 200, { data, error: null })
const fail = (res: ServerResponse, status: number, code: string, message: string) => send(res, status, { data: null, error: { code, message } })

function isResponse(v: unknown): v is FixtureResponse {
  return typeof v === 'object' && v !== null && '$status' in v
}

function reply(res: ServerResponse, value: unknown): void {
  if (!isResponse(value)) return ok(res, value)
  if (!value.$contentType) return send(res, value.$status, value.$body)
  res.statusCode = value.$status
  res.setHeader('Content-Type', value.$contentType)
  for (const [name, v] of Object.entries(value.$headers ?? {})) res.setHeader(name, v)
  res.end(String(value.$body))
}

// Public auth endpoints: login always succeeds, registration pretends the email went out.
async function handleAuth(req: IncomingMessage, res: ServerResponse, path: string): Promise<boolean> {
  if (req.method !== 'POST' || !path.startsWith('/api/v1/auth/')) return false
  const body = await readJson(req)
  const email = typeof body.email === 'string' && body.email ? body.email : 'owner@acme.test'
  if (path === '/api/v1/auth/login') {
    const persona: MockPersona = email.toLowerCase().startsWith('member') ? 'member' : 'owner'
    ok(res, { access_token: tokenFor(persona, email), token_type: 'Bearer', expires_in: 7 * 24 * 3600 })
  } else if (path === '/api/v1/auth/company/register') {
    ok(res, { status: 'sent' })
  } else {
    ok(res, { email })
  }
  return true
}

function personaFile(root: string, persona: MockPersona): Fixtures {
  return JSON.parse(readFileSync(join(root, 'tests/visual/fixtures', `${persona}.json`), 'utf8')) as Fixtures
}

export function mockApi(): Plugin {
  const tables = new Map<MockPersona, Fixtures>()
  return {
    name: 'modexa-mock-api',
    apply: 'serve',
    configureServer(server) {
      const table = (persona: MockPersona): Fixtures => {
        if (!tables.has(persona)) tables.set(persona, fixturesFor(persona, personaFile(server.config.root, persona)))
        return tables.get(persona) as Fixtures
      }
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url ?? '/', 'http://mock.local')
        const path = url.pathname
        if (!path.startsWith('/api/') && !path.startsWith('/v1/')) return next()
        if (path === '/api/v1/rum/vitals') return void res.writeHead(204).end()
        if (await handleAuth(req, res, path)) return
        const persona = personaOf(req)
        if (!persona) return fail(res, 401, 'UNAUTHORIZED', 'login required')
        const rows = table(persona)
        const method = req.method ?? 'GET'
        if (method === 'PATCH' && path === '/api/v1/me/profile') {
          // Kept for the rest of the session, so a renamed profile shows up everywhere.
          rows['GET /api/v1/me/profile'] = { ...(rows['GET /api/v1/me/profile'] as object), ...(await readJson(req)) }
          return ok(res, rows['GET /api/v1/me/profile'])
        }
        const exact = `${method} ${path}${url.search}`
        const key = exact in rows ? exact : `${method} ${path}`
        if (key in rows) return reply(res, rows[key])
        server.config.logger.warn(`[mock] no fixture: ${exact}`, { timestamp: true })
        if (method === 'GET') return fail(res, 404, 'NOT_FOUND', 'no mock data for this request')
        return fail(res, 501, 'MOCK_READ_ONLY', 'Mock mode: changes are not saved')
      })
    },
  }
}

// `npm run build:mock`: the page loads mock/browser/install.ts before the app, and the fixture files'
// imports of tests/visual/mockApi.ts (node:fs) resolve to its browser twin.
export function mockBuild(): Plugin {
  const browserApi = fileURLToPath(new URL('./browser/visualApi.ts', import.meta.url))
  return {
    name: 'modexa-mock-build',
    apply: 'build',
    enforce: 'pre',
    resolveId(source, importer) {
      return importer && /(^|\/)mockApi(\.ts)?$/.test(source) ? browserApi : null
    },
    transformIndexHtml: {
      order: 'pre',
      handler: () => [{ tag: 'script', attrs: { type: 'module', src: '/mock/browser/install.ts' }, injectTo: 'head' }],
    },
  }
}
