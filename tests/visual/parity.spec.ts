import { expect, test, type Browser, type Page } from '@playwright/test'
import { cases, variants, type Side, type Variant, type VisualCase } from './cases.ts'
import { expectSameDom, expectSameScreenshot } from './compare.ts'
import { mockApi, unmatched } from './mockApi.ts'
import { prepare } from './personas.ts'

const PROTOTYPE = 'http://localhost:5173'
const PORTAL = 'http://localhost:5174'
// Same portal built with VITE_ADMIN_PANEL_URL set (second webServer, see playwright.config.ts).
const PORTAL_ADMIN_URL = 'http://localhost:5175'
const HEIGHT = 900
const READY_TIMEOUT = 15_000

async function open(browser: Browser, baseURL: string, side: Side, c: VisualCase, v: Variant): Promise<Page> {
  const context = await browser.newContext({ baseURL, viewport: { width: v.width, height: HEIGHT }, reducedMotion: 'reduce' })
  const page = await context.newPage()
  await prepare(page, { persona: c.persona, theme: v.theme, lang: v.lang })
  await mockApi(page, c.persona, c.overrides)
  await page.goto(c.path)
  // Soft: a page that never gets ready (e.g. still a placeholder) is still compared, so the diffs get written.
  const ready = await page.locator(c.ready).first().waitFor({ state: 'visible', timeout: READY_TIMEOUT }).then(() => true, () => false)
  expect.soft(ready, `${baseURL}${c.path}: ready selector "${c.ready}" never became visible`).toBe(true)
  if (c.act) await c.act(page, side)
  // Masked areas render no content on either side, so both pages get the same height for the
  // full-page screenshot (Playwright's mask only paints over boxes, it does not resize them).
  if (c.mask?.length) await page.addStyleTag({ content: c.mask.map((s) => `${s} > * { display: none !important; }`).join('\n') })
  await page.evaluate(() => document.fonts.ready)
  return page
}

for (const c of cases) {
  for (const v of variants(c)) {
    const label = `${c.name} ${v.width} ${v.theme} ${v.lang}`
    test(label, async ({ browser }) => {
      const [proto, portal] = await Promise.all([open(browser, PROTOTYPE, 'prototype', c, v), open(browser, c.adminPanelUrl ? PORTAL_ADMIN_URL : PORTAL, 'portal', c, v)])
      try {
        expect(unmatched.get(proto), 'prototype hit endpoints without fixture').toEqual([])
        expect(unmatched.get(portal), 'portal hit endpoints without fixture').toEqual([])
        await expectSameDom(proto, portal, c.mask)
        const shot = (p: Page) => p.screenshot({ fullPage: true, animations: 'disabled', caret: 'hide', mask: (c.mask ?? []).map((s) => p.locator(s)) })
        const [a, b] = await Promise.all([shot(proto), shot(portal)])
        await expectSameScreenshot(a, b, label.replace(/\s+/g, '-'))
        // Again: requests fired late (after ready/act, during screenshots) must have fixtures too.
        expect(unmatched.get(proto), 'prototype hit endpoints without fixture').toEqual([])
        expect(unmatched.get(portal), 'portal hit endpoints without fixture').toEqual([])
      } finally {
        await Promise.all([proto.context().close(), portal.context().close()])
      }
    })
  }
}
