# Visual parity harness

Compares the React prototype (source of truth, `PROTOTYPE_DIR`, default `../dashboard`) with this
Svelte portal, page by page: normalized `#root` markup (soft) and full-page screenshots.

## Run

```sh
(cd ../dashboard && npm ci)          # once, the prototype needs its own node_modules
npx playwright install chromium      # once
npm run test:visual                  # all cases
npm run test:visual -- -g login      # one case (all its variants)
PROTOTYPE_DIR=/path/to/dashboard npm run test:visual
```

Playwright starts both dev servers (prototype on 5173, portal on 5174) or reuses running ones.

## Files

- `cases.ts`: the list of `VisualCase`s. `full: true` expands to widths {1440, 390} x themes
  {light, dark} x languages {id, en}; otherwise 1440 / light / id. Test titles are
  `<name> <width> <theme> <lang>`, so `-g "login 390 dark"` picks one variant.
- `personas.ts`: `anon | member | owner | admin`, fake JWTs (`member`/`owner` carry `customer_id`,
  `admin` does not), `prepare()` freezes the clock at 2026-12-10T09:00:00Z and seeds
  `ai_gateway_token` / `ai_gateway_theme` / `ai_gateway_lang` in localStorage.
- `mockApi.ts`: intercepts `**/api/v1/**`. Fixtures are layered `fixtures/common.json` <
  `fixtures/<persona>.json` < `case.overrides`, keyed `"METHOD /api/v1/path"` (an exact
  `"GET /api/v1/x?days=7"` key wins over the bare path). A value is the envelope `data`; use
  `respond(status, body)` or `apiError(status, code)` for anything else. `POST /api/v1/rum/vitals`
  answers 204. **Any request without a fixture fails the test**, and the message lists every
  missing `METHOD /path?query`.
- `compare.ts`: `expectSameDom` (comments, `value`/`checked`/`selected` stripped, generated ids
  renamed by order) and `expectSameScreenshot` (pixelmatch threshold 0.1, fails above 0.1% of
  pixels or on a size mismatch).

## Adding a case (Tasks 10-21)

1. Add the fixtures the page needs to `fixtures/<persona>.json` (or `common.json`).
2. Append `{ name, path, persona, ready, full?, act?, overrides? }` to `cases`. `ready` must be a
   selector that only exists once data is on screen.
3. `npm run test:visual -- -g <name>`.

## Reading failures

Artifacts land in `test-results/<test>/`: `dom.diff` (line diff, `-` prototype, `+` portal),
`dom-prototype.html`, `dom-portal.html`, and `<variant>-prototype.png`, `-portal.png`, `-diff.png`
(red pixels differ). Both folders (`test-results/`, `playwright-report/`) are gitignored.
