import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import pixelmatch from 'pixelmatch'
import { PNG } from 'pngjs'
import { createTwoFilesPatch } from 'diff'
import { normalizeRoot } from './normalize.ts'

const MAX_DIFF_RATIO = 0.001

function artifact(name: string): string {
  const path = test.info().outputPath(name)
  mkdirSync(dirname(path), { recursive: true })
  return path
}

// a = prototype, b = portal. Writes prototype/portal/diff PNGs to test-results on mismatch.
export async function expectSameScreenshot(a: Buffer, b: Buffer, name: string): Promise<void> {
  const pa = PNG.sync.read(a)
  const pb = PNG.sync.read(b)
  const width = Math.max(pa.width, pb.width)
  const height = Math.max(pa.height, pb.height)
  const pad = (p: PNG) => {
    if (p.width === width && p.height === height) return p
    const out = new PNG({ width, height })
    out.data.fill(255)
    PNG.bitblt(p, out, 0, 0, p.width, p.height, 0, 0)
    return out
  }
  const ia = pad(pa)
  const ib = pad(pb)
  const diff = new PNG({ width, height })
  const pixels = pixelmatch(ia.data, ib.data, diff.data, width, height, { threshold: 0.1 })
  const ratio = pixels / (width * height)
  const sizeOk = pa.width === pb.width && pa.height === pb.height
  if (ratio > MAX_DIFF_RATIO || !sizeOk) {
    writeFileSync(artifact(`${name}-prototype.png`), a)
    writeFileSync(artifact(`${name}-portal.png`), b)
    const diffPath = artifact(`${name}-diff.png`)
    writeFileSync(diffPath, PNG.sync.write(diff))
    await test.info().attach(`${name}-diff`, { path: diffPath, contentType: 'image/png' })
  }
  expect(sizeOk, `${name}: size prototype ${pa.width}x${pa.height} vs portal ${pb.width}x${pb.height}`).toBe(true)
  expect(ratio, `${name}: ${pixels} px differ (${(ratio * 100).toFixed(3)}%), see ${name}-diff.png`).toBeLessThanOrEqual(MAX_DIFF_RATIO)
}

async function normalizedRoot(page: Page, mask: string[]): Promise<string> {
  return page.locator('#root').evaluate(normalizeRoot, mask)
}

// pageA = prototype, pageB = portal. Soft assertion: the screenshot comparison still runs.
export async function expectSameDom(pageA: Page, pageB: Page, mask: string[] = []): Promise<void> {
  const [a, b] = await Promise.all([normalizedRoot(pageA, mask), normalizedRoot(pageB, mask)])
  if (a !== b) {
    const diff = createTwoFilesPatch('prototype', 'portal', `${a}\n`, `${b}\n`, '', '', { context: 3 })
    writeFileSync(artifact('dom-prototype.html'), a)
    writeFileSync(artifact('dom-portal.html'), b)
    writeFileSync(artifact('dom.diff'), diff)
    await test.info().attach('dom.diff', { body: diff, contentType: 'text/plain' })
  }
  expect.soft(a === b, 'DOM of #root differs, see dom.diff').toBe(true)
}
