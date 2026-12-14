import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import pixelmatch from 'pixelmatch'
import { PNG } from 'pngjs'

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

// Normalized outerHTML of #root: no comments (Svelte anchors), no live form state attributes,
// generated ids (React useId «r0» / Svelte $props.id) renamed by order of appearance.
async function normalizedRoot(page: Page): Promise<string> {
  return page.evaluate(() => {
    const root = document.getElementById('root')
    if (!root) return '<no #root>'
    const clone = root.cloneNode(true) as HTMLElement
    const walker = document.createTreeWalker(clone, NodeFilter.SHOW_COMMENT)
    const comments: Node[] = []
    while (walker.nextNode()) comments.push(walker.currentNode)
    for (const c of comments) c.parentNode?.removeChild(c)
    const ids = new Map<string, string>()
    const els = [clone, ...clone.querySelectorAll('*')]
    for (const el of els) {
      for (const attr of ['value', 'checked', 'selected']) el.removeAttribute(attr)
      const id = el.getAttribute('id')
      if (id && !ids.has(id)) ids.set(id, `id-${ids.size}`)
    }
    const refAttrs = ['id', 'for', 'aria-labelledby', 'aria-describedby', 'aria-controls', 'aria-owns', 'aria-activedescendant', 'aria-errormessage', 'list', 'form']
    for (const el of els) {
      for (const attr of refAttrs) {
        const v = el.getAttribute(attr)
        if (v) el.setAttribute(attr, v.split(/\s+/).map((t) => ids.get(t) ?? t).join(' '))
      }
    }
    // One element per line so the diff is readable.
    return clone.outerHTML.replace(/></g, '>\n<')
  })
}

function lineDiff(a: string, b: string): string {
  const la = a.split('\n')
  const lb = b.split('\n')
  const out: string[] = []
  const n = Math.max(la.length, lb.length)
  for (let i = 0; i < n; i++) {
    if (la[i] === lb[i]) continue
    if (la[i] !== undefined) out.push(`${i + 1} - ${la[i]}`)
    if (lb[i] !== undefined) out.push(`${i + 1} + ${lb[i]}`)
  }
  return out.join('\n')
}

// pageA = prototype, pageB = portal. Soft assertion: the screenshot comparison still runs.
export async function expectSameDom(pageA: Page, pageB: Page): Promise<void> {
  const [a, b] = await Promise.all([normalizedRoot(pageA), normalizedRoot(pageB)])
  if (a !== b) {
    const diff = `--- prototype\n+++ portal\n${lineDiff(a, b)}\n`
    writeFileSync(artifact('dom-prototype.html'), a)
    writeFileSync(artifact('dom-portal.html'), b)
    writeFileSync(artifact('dom.diff'), diff)
    await test.info().attach('dom.diff', { body: diff, contentType: 'text/plain' })
  }
  expect.soft(b, 'DOM of #root differs, see dom.diff').toBe(a)
}
