/// <reference types="vite/client" />
// Browser stand-in for tests/visual/mockApi.ts in the mock build (`npm run build:mock`). The fixture
// files import respond/apiError/sse/loadFixtures from there, but that file reads JSON with node:fs,
// so mock/plugin.ts (mockBuild) points those imports here instead.

export interface FixtureResponse { $status: number; $body: unknown; $contentType?: string; $headers?: Record<string, string> }
export type Fixtures = Record<string, unknown>

export function respond(status: number, body: unknown): FixtureResponse {
  return { $status: status, $body: body }
}
export function apiError(status: number, code: string, message = code): FixtureResponse {
  return respond(status, { data: null, error: { code, message } })
}
export function sse(body: string, headers: Record<string, string> = {}): FixtureResponse {
  return { $status: 200, $body: body, $contentType: 'text/event-stream', $headers: headers }
}

const files = import.meta.glob<Fixtures>('../../tests/visual/fixtures/*.json', { eager: true, import: 'default' })

export function loadFixtures(name: string): Fixtures {
  return files[`../../tests/visual/fixtures/${name}.json`] ?? {}
}
