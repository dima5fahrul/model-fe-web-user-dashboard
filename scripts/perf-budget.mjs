#!/usr/bin/env node
// Bundle budget guard (perf toolkit item 31). Run after `npm run build`:  npm run perf:budget
// Prints every JS/CSS chunk (raw and gzip) and exits 1 when the first-load JS (the entry chunk plus the
// chunks index.html preloads) is larger than BUDGET_KB gzip. First-load JS is what a slow phone must
// download before anything is interactive, so keep it small and push the rest into lazy route chunks.
//
// Manual checks on slow phones and networks (do these before a demo):
//  - Chrome/Edge DevTools > Network > throttling "Slow 4G" (or "Fast 3G"), tick "Disable cache", reload:
//    the skeleton should appear quickly, then content. Performance tab > CPU "6x slowdown" for a mid phone.
//  - Chrome DevTools > Lighthouse > mobile > Performance: aim for LCP < 2.5 s, INP < 200 ms, CLS < 0.1.
//  - Safari (Mac): Develop > Enter Responsive Design Mode, pick an iPhone; Develop > Network Link
//    Conditioner (from Xcode "Additional Tools") for 3G/Edge; Web Inspector > Timelines for CPU.
//  - A real, cheap Android phone on mobile data is worth more than any emulator.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'

const BUDGET_KB = Number(process.env.BUDGET_KB ?? 100) // measured first-load JS is about 82.6 KB gzip
const dist = new URL('../dist/', import.meta.url).pathname
const assets = join(dist, 'assets')
let files
try { files = readdirSync(assets) } catch { console.error('dist/assets not found, run `npm run build` first'); process.exit(2) }

const kb = (n) => (n / 1024).toFixed(1).padStart(8) + ' KB'
const rows = files.filter((f) => /\.(js|css)$/.test(f)).map((f) => {
  const buf = readFileSync(join(assets, f))
  return { f, raw: statSync(join(assets, f)).size, gz: gzipSync(buf).length }
}).sort((a, b) => b.gz - a.gz)
console.log('chunk'.padEnd(46), '     raw   ', '    gzip')
for (const r of rows) console.log(r.f.padEnd(46), kb(r.raw), kb(r.gz))

const html = readFileSync(join(dist, 'index.html'), 'utf8')
const first = new Set([...html.matchAll(/(?:src|href)="[^"]*\/assets\/([^"]+\.js)"/g)].map((m) => m[1]))
const firstGz = rows.filter((r) => first.has(r.f)).reduce((a, r) => a + r.gz, 0)
console.log(`\nfirst-load JS: ${(firstGz / 1024).toFixed(1)} KB gzip across ${first.size} files (budget ${BUDGET_KB} KB)`)
if (firstGz / 1024 > BUDGET_KB) { console.error('OVER BUDGET: move code into lazy routes or drop a dependency'); process.exit(1) }
console.log('within budget')
