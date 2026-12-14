import type { Page } from '@playwright/test'
import type { Fixtures } from './mockApi.ts'
import type { Lang, Persona, Theme } from './personas.ts'

export interface VisualCase {
  name: string
  path: string
  persona: Persona
  /** Selector that appears once the page has its data on screen. */
  ready: string
  /** Runs on both pages after `ready` (open a dialog, type, hover...). */
  act?: (page: Page) => Promise<void>
  /** true: widths {1440, 390} x themes x languages. Otherwise 1440 / light / id. */
  full?: boolean
  /** Extra or replacing fixtures for this case, keyed "METHOD /api/v1/path". */
  overrides?: Fixtures
}

export const cases: VisualCase[] = [
  { name: 'login', path: '/login', persona: 'anon', ready: 'form', full: true },
]

export interface Variant { width: number; theme: Theme; lang: Lang }

export function variants(c: VisualCase): Variant[] {
  if (!c.full) return [{ width: 1440, theme: 'light', lang: 'id' }]
  const out: Variant[] = []
  for (const width of [1440, 390]) for (const theme of ['light', 'dark'] as const) for (const lang of ['id', 'en'] as const) out.push({ width, theme, lang })
  return out
}
