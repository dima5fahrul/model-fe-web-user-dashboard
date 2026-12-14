import { expect, type Page } from '@playwright/test'
import { apiError } from './mockApi.ts'
import type { Fixtures } from './mockApi.ts'
import type { Lang, Persona, Theme } from './personas.ts'
import { dashboardEmptyBalance, dashboardMember, dashboardNoUsage, dashboardOwner } from './dashboardFixtures.ts'
import { modelsData } from './modelsFixtures.ts'
import { guidesData } from './guidesFixtures.ts'
import { profileSaved, renamedProfile } from './profileFixtures.ts'
import { playgroundData, playgroundReply, REPLY } from './playgroundFixtures.ts'
import { keysCreated, keysData, keysEmptyBalance } from './keysFixtures.ts'
import { smartCreated, smartDisabled, smartFull, smartStatsDown } from './smartFixtures.ts'
import { companyData } from './companyFixtures.ts'
import { promptsData, skillsData, skillsEmpty } from './libraryFixtures.ts'
import { lowBilling, memberBilling, ownerBilling } from './billingFixtures.ts'
import { logsData, logsFilteredData, logsPage, performanceFull, providersFull, usageData, usageEmpty, usageFull, usageTabData, usageUnavailable } from './usageFixtures.ts'

export type Side = 'prototype' | 'portal'

export interface VisualCase {
  name: string
  path: string
  persona: Persona
  /** Selector that appears once the page has its data on screen. */
  ready: string
  /** Runs on both pages after `ready` (open a dialog, type, hover...); `side` says which app the page is. */
  act?: (page: Page, side: Side) => Promise<void>
  /** true: widths {1440, 390} x themes x languages. Otherwise 1440 / light / id. */
  full?: boolean
  /** Extra or replacing fixtures for this case, keyed "METHOD /api/v1/path". */
  overrides?: Fixtures
  /** Selectors whose content is left out of both comparisons (DOM: `[masked]`, screenshot: hidden + painted over). */
  mask?: string[]
  /** true: run the portal built with VITE_ADMIN_PANEL_URL="/" (port 5175) instead of without it (5174). */
  adminPanelUrl?: boolean
  /** Viewport width when not `full` (default 1440). */
  width?: number
}

const SHELL_MASK = ['main.app-content']
// Profile chip filled in, and the page under it past its lazy-load fallback: in the prototype the
// page chunk brings user.css, which styles the chip, so a screenshot before it would differ.
const shellReady = (name: string) => `#root:has(main.app-content > :not([role="status"])) .app-user-chip:has-text("${name}")`
// The prototype's page under the shell still loads its data; it is masked, so an error state will do.
const pageDown = apiError(503, 'SERVICE_UNAVAILABLE')
const SHELL_PAGE_DATA: Fixtures = {
  'GET /api/v1/me/billing': pageDown,
  'GET /api/v1/me/keys': pageDown,
  'GET /api/v1/me/logs': pageDown,
  'GET /api/v1/me/usage': pageDown,
}

// Smart Routing: the period stats load after the key list that `ready` waits for.
const smartStatsShown = async (page: Page) => {
  await expect(page.locator('.smart-kpis .overview-kpi-value').nth(2)).not.toHaveText('-')
}
const smartReady = '.smart-keys-table tbody tr'
const openSmartWizard = async (page: Page) => {
  await smartStatsShown(page)
  await page.click('.smart-keys-head .admin-button')
  await page.fill('dialog[open] input[maxlength="60"]', 'Support bot 2')
  await page.click('dialog[open] button[type="submit"]')
  await page.locator('dialog[open] .smart-setup').waitFor()
}

// Playground: the picker has the "auto" option (config) and the chat models.
// The prototype's playground does not import user.css (its chat styles live there): opened directly it
// renders unstyled, so both apps are compared after a client-side visit from the guides page, as a user arrives.
const guidesReady = '.overview-panel pre.user-code'
const openPlayground = async (page: Page) => {
  // dispatchEvent: at 390 the menu is closed and the link hidden; both routers handle the click.
  await page.locator('.app-nav a[href$="/me/chat"]').first().dispatchEvent('click')
  await page.locator('.user-composer-model select:has(option[value="auto"] + option[value="gpt-4o-v1"])').waitFor()
}

// The account cards load separately from the usage data that `ready` waits for.
const dashCardsFilled = async (page: Page) => {
  for (const v of await page.locator('.dash-kpis .overview-kpi-value').all()) await expect(v).not.toHaveText('-')
}

export const cases: VisualCase[] = [
  { name: 'login', path: '/login', persona: 'anon', ready: 'form', full: true },
  {
    name: 'login-error', path: '/login', persona: 'anon', ready: 'form',
    overrides: { 'POST /api/v1/auth/login': apiError(401, 'AUTH_INVALID_CREDENTIALS') },
    act: async (page) => {
      await page.fill('input[name="email"]', 'member@acme.test')
      await page.fill('input[name="password"]', 'wrong-password')
      await page.click('button[type="submit"]')
      await page.locator('[role="alert"]').waitFor()
    },
  },
  { name: 'register', path: '/register', persona: 'anon', ready: 'form', full: true },
  {
    name: 'register-company', path: '/register', persona: 'anon', ready: 'form',
    act: async (page) => {
      await page.click('.seg-tabs button:nth-child(2)')
      await page.locator('input[autocomplete="organization"]').waitFor()
    },
  },
  { name: 'register-verify', path: '/register#verify=abc', persona: 'anon', ready: 'input[autocomplete="new-password"]' },
  // Shell (AppLayout). Pages are not ported yet, so the page area is masked; ready waits for the profile chip.
  { name: 'shell-member', path: '/me', persona: 'member', ready: shellReady('Mina Member'), full: true, mask: SHELL_MASK, overrides: SHELL_PAGE_DATA },
  { name: 'shell-owner', path: '/me/usage', persona: 'owner', ready: shellReady('Oscar Owner'), mask: SHELL_MASK, overrides: SHELL_PAGE_DATA },
  { name: 'shell-admin-link', path: '/me/profile', persona: 'admin', ready: shellReady('Ayu Admin'), mask: SHELL_MASK, overrides: SHELL_PAGE_DATA, adminPanelUrl: true },
  {
    name: 'shell-admin-nolink', path: '/me', persona: 'admin', ready: shellReady('Ayu Admin'), mask: SHELL_MASK, overrides: SHELL_PAGE_DATA,
    // The prototype always links back for a platform admin; the portal hides it without VITE_ADMIN_PANEL_URL.
    act: async (page, side) => { if (side === 'prototype') await page.locator('.app-collapse-toggle').evaluateAll((els) => els.forEach((el) => el.remove())) },
  },
  {
    name: 'shell-collapsed', path: '/me', persona: 'member', ready: shellReady('Mina Member'), mask: SHELL_MASK, overrides: SHELL_PAGE_DATA,
    act: async (page) => {
      await page.click('.app-brand-collapse')
      await page.locator('.app-sidebar.collapsed').waitFor()
    },
  },
  {
    name: 'shell-mobile-open', path: '/me', persona: 'member', ready: shellReady('Mina Member'), mask: SHELL_MASK, overrides: SHELL_PAGE_DATA, width: 390,
    act: async (page) => {
      await page.click('.app-menu-toggle')
      await page.locator('.app-sidebar.open').waitFor()
      await page.locator('.app-sidebar-close:focus').waitFor()
    },
  },
  // Usage page (Usage tab). No mask: the whole page is compared.
  { name: 'usage', path: '/me/usage', persona: 'member', ready: '.usage-grid-2 .usage-donut-ring', full: true, overrides: usageData(usageFull) },
  { name: 'usage-unavailable', path: '/me/usage', persona: 'member', ready: '.usage-note', overrides: usageData(usageUnavailable) },
  { name: 'usage-provider', path: '/me/usage?tab=provider', persona: 'member', ready: '.usage-table tbody tr', full: true, overrides: usageTabData('providers', providersFull) },
  { name: 'usage-performance', path: '/me/usage?tab=performance', persona: 'member', ready: '.usage-perf-charts .usage-dot', full: true, overrides: usageTabData('performance', performanceFull) },
  { name: 'logs', path: '/me/logs', persona: 'member', ready: '.logs-table tbody tr', full: true, overrides: logsData },
  {
    name: 'logs-detail', path: '/me/logs', persona: 'member', ready: '.logs-table tbody tr', overrides: logsData,
    act: async (page) => {
      await page.locator('.logs-table tbody tr').first().locator('button').click()
      await page.locator('dialog .logs-meta').waitFor()
    },
  },
  {
    name: 'logs-filtered', path: '/me/logs', persona: 'member', ready: '.logs-table tbody tr', overrides: logsFilteredData,
    act: async (page) => {
      await page.locator('.logs-filters [role="combobox"]').nth(2).click()
      await page.locator('[role="option"]:has-text("Gagal")').click()
      await expect(page.locator('.logs-table tbody tr')).toHaveCount(5)
      await page.fill('.logs-filters input[type="search"]', 'laporan')
      await expect(page.locator('.logs-table tbody tr')).toHaveCount(2)
    },
  },
  {
    // A Select dropdown left open on a real page: the popup position must match the prototype's.
    // No rows, so the page fits the 900 px viewport: the full-page screenshot then needs no resize,
    // which would close the popup (Radix and the portal both close a Select on window resize).
    name: 'logs-select-open', path: '/me/logs', persona: 'member', ready: '.logs-filters + .user-empty', overrides: { ...logsData, 'GET /api/v1/me/logs': { ...logsPage, total: 0, items: [] } },
    act: async (page) => {
      await page.locator('.logs-filters [role="combobox"]').first().click()
      await page.locator('[role="listbox"] [role="option"]').last().waitFor()
    },
  },
  { name: 'usage-empty', path: '/me/usage', persona: 'member', ready: '.usage-analytics .user-note', overrides: usageData(usageEmpty) },
  // Billing page: personal wallet (member) and company wallet (owner).
  { name: 'billing-member', path: '/me/billing', persona: 'member', ready: '.billing .admin-table tbody tr', full: true, overrides: memberBilling },
  { name: 'billing-owner', path: '/me/billing', persona: 'owner', ready: '.billing .admin-table tbody tr', full: true, overrides: ownerBilling },
  {
    name: 'billing-topup', path: '/me/billing', persona: 'member', ready: '.billing .admin-table tbody tr', overrides: memberBilling,
    act: async (page) => {
      await page.click('.billing-chip:has-text("100")')
      await page.click('.billing-form button[type="submit"]')
      await page.locator('.billing-done').waitFor()
      await expect(page.locator('.billing-form button[type="submit"]')).toBeEnabled()
    },
  },
  {
    name: 'billing-other', path: '/me/billing', persona: 'member', ready: '.billing .admin-table tbody tr', overrides: memberBilling,
    act: async (page) => {
      await page.click('.billing-other .billing-chip')
      await page.fill('.billing-form input[type="number"]', '75.5')
      await expect(page.locator('.billing-summary-amount')).not.toHaveText('-')
    },
  },
  { name: 'billing-low', path: '/me/billing', persona: 'member', ready: '.billing .admin-table tbody tr', overrides: lowBilling },
  {
    name: 'billing-tx-page2', path: '/me/billing', persona: 'member', ready: '.billing .admin-table tbody tr', overrides: memberBilling,
    act: async (page) => {
      await page.click('.billing .admin-modal-actions button:last-child')
      await page.locator('.billing .admin-modal-actions span:has-text("2 /")').waitFor()
      await page.locator('.billing .admin-table tbody tr td:has-text("REF-1020")').waitFor()
    },
  },
  // Dashboard (/me): account cards, usage of the range, shortcuts. `act` waits until every card has its value.
  { name: 'dashboard-member', path: '/me', persona: 'member', ready: '.dash-page .usage-grid-2 .usage-donut-ring', full: true, overrides: dashboardMember, act: dashCardsFilled },
  { name: 'dashboard-owner', path: '/me', persona: 'owner', ready: '.dash-page .usage-grid-2 .usage-donut-ring', full: true, overrides: dashboardOwner, act: dashCardsFilled },
  { name: 'dashboard-empty-balance', path: '/me', persona: 'member', ready: '.dash-page .user-balance-banner ~ .usage-grid-2 .usage-donut-ring', overrides: dashboardEmptyBalance, act: dashCardsFilled },
  { name: 'dashboard-no-usage', path: '/me', persona: 'member', ready: '.dash-page .user-empty h2', overrides: dashboardNoUsage, act: dashCardsFilled },
  // Models & pricing: the catalog, a search, and the second page.
  { name: 'models', path: '/me/models', persona: 'member', ready: '.user-model-grid .user-model-card', full: true, overrides: modelsData },
  {
    name: 'models-search', path: '/me/models', persona: 'member', ready: '.user-model-grid .user-model-card', overrides: modelsData,
    act: async (page) => {
      await page.fill('.user-toolbar input[type="search"]', '  GPT ')
      await expect(page.locator('.user-model-card')).toHaveCount(4)
    },
  },
  {
    name: 'models-page2', path: '/me/models', persona: 'member', ready: '.user-model-grid .user-model-card', overrides: modelsData,
    act: async (page) => {
      await page.click('.pager .pager-btn:last-child')
      await expect(page.locator('.user-model-card')).toHaveCount(8)
    },
  },
  // API keys: the list in every state, the create dialog with limits on, the new key shown once,
  // the revoke confirmation and the empty-balance state (create disabled).
  { name: 'keys', path: '/me/keys', persona: 'member', ready: '.user-list .user-list-row', full: true, overrides: keysData },
  {
    name: 'keys-create', path: '/me/keys', persona: 'member', ready: '.user-list .user-list-row', overrides: keysData,
    act: async (page) => {
      await page.click('.overview-heading .admin-button')
      await page.locator('dialog[open] .limit-master .admin-switch').click()
      await page.locator('dialog[open] .limit-row').nth(0).locator('.admin-switch').click()
      await page.locator('dialog[open] .limit-row').nth(4).locator('.admin-switch').click()
      await page.locator('dialog[open] .model-pick-row').first().click()
      await page.locator('dialog[open] .model-pick-row.is-on').waitFor()
    },
  },
  {
    name: 'keys-created', path: '/me/keys', persona: 'member', ready: '.user-list .user-list-row', overrides: keysCreated,
    act: async (page) => {
      await page.click('.overview-heading .admin-button')
      await page.fill('dialog[open] input[maxlength="60"]', 'New laptop')
      await page.click('dialog[open] button[type="submit"]')
      await page.locator('dialog[open] pre.user-code').waitFor()
    },
  },
  {
    name: 'keys-revoke', path: '/me/keys', persona: 'member', ready: '.user-list .user-list-row', overrides: keysData,
    act: async (page) => {
      await page.click('.user-list-row:nth-child(2) .admin-button-danger')
      await page.locator('dialog[open] .admin-modal-message').waitFor()
    },
  },
  // Smart Routing: console with stats, key detail (savings, edit limits), wizard steps, the new key,
  // the about dialog, stats unavailable, and smart_routing off (the route still opens, like the prototype).
  { name: 'smart', path: '/me/smart-routing', persona: 'member', ready: smartReady, full: true, overrides: smartFull, act: smartStatsShown },
  {
    name: 'smart-stats', path: '/me/smart-routing', persona: 'member', ready: smartReady, overrides: smartFull,
    act: async (page) => {
      await smartStatsShown(page)
      await page.locator('.smart-key-row').first().click()
      await page.locator('dialog[open] .smart-tier-table tbody tr').first().waitFor()
    },
  },
  {
    name: 'smart-edit-limits', path: '/me/smart-routing', persona: 'member', ready: smartReady, overrides: smartFull,
    act: async (page) => {
      await smartStatsShown(page)
      await page.locator('.smart-key-row').nth(1).locator('.smart-key-open').click()
      await page.locator('dialog[open] .smart-section-head:has(h3) .admin-button').nth(1).click()
      await page.locator('dialog[open] .smart-detail form .limit-row').first().waitFor()
    },
  },
  {
    name: 'smart-change-setup', path: '/me/smart-routing', persona: 'member', ready: smartReady, overrides: smartFull,
    act: async (page) => {
      await smartStatsShown(page)
      await page.locator('.smart-key-row').nth(1).click()
      await page.locator('dialog[open] .smart-section-head .admin-button').first().click()
      await page.locator('dialog[open] .smart-detail .smart-setup').waitFor()
    },
  },
  {
    name: 'smart-create-key', path: '/me/smart-routing', persona: 'member', ready: smartReady, overrides: smartFull,
    act: async (page) => {
      await openSmartWizard(page)
      await page.locator('dialog[open] .smart-tier-row').nth(2).locator('.smart-change').click()
      await page.locator('dialog[open] .smart-tier-row').nth(2).locator('[role="combobox"]').waitFor()
    },
  },
  {
    name: 'smart-create-limits', path: '/me/smart-routing', persona: 'member', ready: smartReady, overrides: smartFull,
    act: async (page) => {
      await openSmartWizard(page)
      await page.click('dialog[open] button[type="submit"]')
      await page.locator('dialog[open] .smart-summary').waitFor()
      await page.locator('dialog[open] .limit-master .admin-switch').click()
      await page.locator('dialog[open] .limit-row').first().waitFor()
    },
  },
  {
    name: 'smart-created', path: '/me/smart-routing', persona: 'member', ready: smartReady, overrides: smartCreated,
    act: async (page) => {
      await openSmartWizard(page)
      await page.click('dialog[open] button[type="submit"]')
      await page.locator('dialog[open] .smart-summary').waitFor()
      await page.click('dialog[open] button[type="submit"]')
      await page.locator('dialog[open] pre.user-code').waitFor()
    },
  },
  {
    name: 'smart-about', path: '/me/smart-routing', persona: 'member', ready: smartReady, overrides: smartFull,
    act: async (page) => {
      await smartStatsShown(page)
      await page.click('.smart-howto .admin-button')
      await page.locator('dialog[open] .smart-diagram').waitFor()
    },
  },
  {
    // ?new=1 (the API keys page's link) opens the wizard and drops the parameter.
    name: 'smart-new', path: '/me/smart-routing?new=1', persona: 'member', ready: smartReady, overrides: smartFull,
    act: async (page) => {
      await smartStatsShown(page)
      await page.locator('dialog[open] .smart-stepper').waitFor()
      await expect(page).not.toHaveURL(/new=1/)
    },
  },
  { name: 'smart-stats-unavailable', path: '/me/smart-routing', persona: 'member', ready: `.usage-note ~ .smart-keys-panel ${smartReady}`, overrides: smartStatsDown },
  { name: 'smart-disabled', path: '/me/smart-routing', persona: 'member', ready: '.overview-panel.user-empty p', full: true, overrides: smartDisabled },
  { name: 'guides', path: '/me/guides', persona: 'member', ready: guidesReady, full: true, overrides: guidesData },
  {
    // Claude Code tab, model picker open and filtered by a search.
    name: 'guides-filtered', path: '/me/guides', persona: 'member', ready: guidesReady, overrides: guidesData,
    act: async (page) => {
      await page.getByRole('tab', { name: 'Claude Code' }).click()
      await page.click('.user-model-select .msel-trigger')
      await page.fill('.msel-panel input', 'claude')
      // claude-sonnet-v1..v4 and the long preview id that contains "claude".
      await expect(page.locator('.msel-list li')).toHaveCount(5)
    },
  },
  { name: 'playground', path: '/me/guides', persona: 'member', ready: guidesReady, full: true, overrides: playgroundData, act: openPlayground },
  {
    name: 'playground-reply', path: '/me/guides', persona: 'member', ready: guidesReady, overrides: playgroundReply,
    act: async (page) => {
      await openPlayground(page)
      await page.fill('.user-composer-box textarea', 'Beri saya ide judul artikel')
      await page.press('.user-composer-box textarea', 'Enter')
      await expect(page.locator('.user-msg.bot .user-bubble')).toHaveText(REPLY)
      await page.locator('.user-msg.bot .user-routed').waitFor()
    },
  },
  { name: 'profile', path: '/me/profile', persona: 'member', ready: '.profile-form input[autocomplete="name"]', full: true },
  {
    // Rename, save: the PATCH answer, the reloaded profile (page and shell chip) and the notice.
    name: 'profile-saved', path: '/me/profile', persona: 'member', ready: '.profile-form input[autocomplete="name"]', overrides: profileSaved,
    act: async (page) => {
      await page.fill('.profile-form input[autocomplete="name"]', 'Mina Baru')
      // Registered last, so it wins over mockApi for the reload; anything else falls back to the fixtures.
      await page.route('**/api/v1/me/profile', (route) => route.request().method() === 'GET'
        ? route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: renamedProfile, error: null }) })
        : route.fallback())
      await page.click('.profile-form button[type="submit"]')
      await page.locator('.profile-saved').waitFor()
      await expect(page.locator('.app-user-chip span')).toContainText('Mina Baru')
    },
  },
  { name: 'keys-empty-balance', path: '/me/keys', persona: 'member', ready: '.user-balance-banner ~ .user-list .user-list-row', overrides: keysEmptyBalance },
  // Company Management: the structure chart (list on phones), the add-unit dialog, the company keys,
  // their create and edit-limits dialogs, and an owner opening /me/keys landing on the company keys.
  { name: 'company', path: '/me/company', persona: 'owner', ready: '.org-board :is(.chart-card, .org-rows li)', full: true, overrides: companyData },
  {
    name: 'company-hierarchy-add', path: '/me/company', persona: 'owner', ready: '.org-board .chart-card', overrides: companyData,
    act: async (page) => {
      await page.click('.org-sub-head .org-add')
      await page.locator('dialog[open] input[maxlength="80"]').waitFor()
    },
  },
  { name: 'company-keys', path: '/me/company?tab=keys', persona: 'owner', ready: '.org-keys .user-list-row', full: true, overrides: companyData },
  {
    name: 'company-keys-create', path: '/me/company?tab=keys', persona: 'owner', ready: '.org-keys .user-list-row', overrides: companyData,
    act: async (page) => {
      await page.click('.org-section-head .admin-button')
      await page.locator('dialog[open] .limit-master .admin-switch').click()
      await page.locator('dialog[open] .limit-row').nth(4).locator('.admin-switch').click()
      await page.locator('dialog[open] .model-pick-row').first().waitFor()
    },
  },
  {
    name: 'company-keys-edit-limits', path: '/me/company?tab=keys', persona: 'owner', ready: '.org-keys .user-list-row', overrides: companyData,
    act: async (page) => {
      await page.locator('.org-keys .user-list-row').first().locator('.admin-button-secondary').first().click()
      await page.locator('dialog[open] .model-pick-row.is-on').waitFor()
    },
  },
  {
    name: 'company-keys-redirect', path: '/me/keys', persona: 'owner', ready: '.org-keys .user-list-row', overrides: companyData,
    act: async (page) => {
      await expect(page).toHaveURL(/\/me\/company\?tab=keys$/)
      await expect(page.locator('.org-tabs-row button[aria-pressed="true"]')).toHaveText(/API/)
    },
  },
  // Prompts and skills libraries: the card grids (prompts span two pages), a prompt opened with its
  // versions and source, and a library with nothing published.
  { name: 'prompts', path: '/me/prompts', persona: 'member', ready: '.library-grid .library-card', full: true, overrides: promptsData },
  {
    name: 'prompts-detail', path: '/me/prompts', persona: 'member', ready: '.library-grid .library-card', overrides: promptsData,
    act: async (page) => {
      await page.locator('.library-card').first().click()
      await page.locator('dialog[open] .library-source').waitFor()
    },
  },
  { name: 'skills', path: '/me/skills', persona: 'member', ready: '.library-grid .library-card', full: true, overrides: skillsData },
  { name: 'skills-empty', path: '/me/skills', persona: 'member', ready: '.user-note:has-text("Belum ada skill")', overrides: skillsEmpty },
]

export interface Variant { width: number; theme: Theme; lang: Lang }

export function variants(c: VisualCase): Variant[] {
  if (!c.full) return [{ width: c.width ?? 1440, theme: 'light', lang: 'id' }]
  const out: Variant[] = []
  for (const width of [1440, 390]) for (const theme of ['light', 'dark'] as const) for (const lang of ['id', 'en'] as const) out.push({ width, theme, lang })
  return out
}
