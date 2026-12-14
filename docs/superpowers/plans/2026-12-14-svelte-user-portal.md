# Portal User Modexa AI (Svelte) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Menulis ulang portal user prototype React (`/login`, `/register`, `/me/*`) menjadi aplikasi Vite + Svelte 5 + TypeScript dengan tampilan dan perilaku yang sama persis.

**Architecture:** SPA dengan `sv-router` (mode history, base `/app/` saat build). Clean architecture per fitur (`domain` / `data` / `application` / `ui`) dengan aturan import yang dicek dependency-cruiser. State klien di file `.svelte.ts`, state server di TanStack Query dengan semantik cache yang meniru `api.ts` prototype. Paritas dibuktikan oleh harness Playwright yang membandingkan screenshot prototype dan portal baru pada data fixture yang sama.

**Tech Stack:** Svelte 5.61, Vite 8, TypeScript ~6.0, sv-router 0.20, @tanstack/svelte-query 6, Vitest 5 + @testing-library/svelte 5 + jsdom, Playwright 1.66 + pixelmatch 8 + pngjs 7, oxlint, svelte-check 4, dependency-cruiser 18, web-vitals 6, vite-plugin-compression2.

**Spec:** `docs/superpowers/specs/2026-12-14-svelte-user-portal-design.md`

Singkatan di plan ini: `P:` = `../dashboard/src/` (prototype React, commit `14b38d0`, hanya dibaca, jangan diubah).

## Global Constraints

- Sumber kebenaran tampilan dan perilaku: prototype di `P:` commit `14b38d0`. Kalau plan dan prototype berbeda soal perilaku yang terlihat user, ikuti prototype.
- Rute (dev base `/`, build base `/app/`): `/login`, `/register`, `/me`, `/me/usage`, `/me/logs`, `/me/models`, `/me/billing`, `/me/keys`, `/me/guides`, `/me/smart-routing`, `/me/chat`, `/me/profile`, `/me/company`, `/me/prompts`, `/me/skills`. `/` dan rute tak dikenal → `/me` (atau `/login` tanpa token).
- Key storage: token `ai_gateway_token` (localStorage kalau "ingat saya", sessionStorage kalau tidak), tema `ai_gateway_theme`, bahasa `ai_gateway_lang`. Semua akses storage dibungkus try/catch.
- Cache: path cocok `/^\/api\/v1\/me\/(config|profile|models|billing|summary|smart-routing)(\?|$)/` dipakai ulang 15 000 ms; path lain tidak di-cache antar-mount; GET identik yang bersamaan digabung; setiap mutasi (berhasil atau gagal) menandai semua query basi tanpa refetch otomatis; login/logout mengosongkan cache.
- Web-vitals: `POST ${VITE_API_URL ?? ""}/api/v1/rum/vitals` dengan `app: "dashboard"`, dimuat setelah idle.
- Env: `VITE_ADMIN_PANEL_URL` (opsional, tautan "Back to admin" untuk admin platform, sembunyikan kalau kosong), `VITE_API_URL` (opsional, sama seperti prototype). Tidak ada redirect otomatis ke admin panel. Tidak ada serah-terima token.
- CSS disalin byte-per-byte dari `P:`, diimpor dengan `import './x.css'` di `<script>` modul Svelte yang **padanan** dengan modul React yang mengimpornya (supaya pembagian chunk dan urutan cascade sama). Dilarang `<style>` scoped untuk CSS yang disalin.
- Markup: setiap komponen menghasilkan tag, class, atribut `data-*`, ARIA (termasuk `aria-current="page"` yang dipasang `NavLink` React Router pada link aktif), dan teks yang sama dengan padanan React-nya. Mount point `#root` (salin `P:../index.html`).
- Teks UI: hanya lewat `t()` / `ui()` / `label()` / `feedback()` dari `shared/i18n`, kamus disalin dari `P:lib/messages.ts`, `P:lib/i18n.ts`, `P:lib/uiLocale.ts`.
- Layer: `ui` tidak mengimpor `data/`; `domain` tidak mengimpor `svelte`, file `.svelte`, `fetch`, atau storage; `shared` tidak mengimpor `features`; fitur lain hanya lewat `features/<x>/index.ts`. Komponen `.svelte` tidak memanggil `fetch`/`localStorage` langsung.
- Svelte 5 idiomatis: `$derived` untuk nilai turunan, `$effect` hanya untuk side effect keluar (DOM, timer, event window).
- Setiap file di bawah 500 baris.
- Pesan commit berbahasa Indonesia, kalimat pendek, gaya sama dengan repo `dashboard`. Tanpa trailer `Co-Authored-By`.

## Review Focus

1. **Storage diblokir** (Safari private, cookie dimatikan): app tetap terbuka, login tanpa "ingat saya" tetap jalan, tema/bahasa jatuh ke default. Tes di Task 2.
2. **Token kedaluwarsa (401 di request pertama):** halaman menampilkan pesan error terjemahan dari kode error, tidak logout otomatis, tidak loop redirect. Tes di Task 5.
3. **Respons bukan JSON** (nginx 502 HTML): resource menampilkan `common.error.generic`, tidak crash. Tes di Task 2 dan Task 5.
4. **Ganti rentang/filter cepat:** jawaban lama yang lambat tidak boleh menimpa data rentang terbaru. Tes di Task 5.
5. **Refresh di deep link produksi** (`/app/me/keys`): nginx mengembalikan `index.html` dan router membuka halaman yang benar. Tes di Task 22.

---

### Task 1: Scaffold proyek dan tooling

**Files:**
- Create: `package.json`, `vite.config.ts`, `svelte.config.js`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `index.html` (salin `P:../index.html`, ganti entry ke `/src/app/main.ts`), `.oxlintrc.json` (salin), `.dependency-cruiser.cjs`, `vitest.config.ts`, `.gitignore`, `src/app/main.ts`, `src/app/App.svelte`, `public/*` (salin `P:../public`), `src/assets/*` (salin `P:assets`)
- Test: `src/app/smoke.test.ts`

**Interfaces:**
- Produces: skrip npm `dev`, `build` (`svelte-check --fail-on-warnings=false && vite build`), `lint` (`oxlint && depcruise src`), `test` (`vitest run`), `test:visual` (`playwright test -c tests/visual`), `preview`.

- [ ] **Step 1:** `package.json` dengan dependensi di Tech Stack (versi minor terbaru yang disebut). `vite.config.ts` meniru `P:../vite.config.ts`: `base: command === 'build' ? '/app/' : '/'`, proxy dev `/api` dan `/v1` ke `http://localhost:8080`, kompresi gzip, `manualChunks` vendor (`vendor-svelte` untuk `svelte`/`sv-router`/`@tanstack`). Port dev default 5174 (`strictPort: true`) supaya bisa jalan berdampingan dengan prototype di 5173.
- [ ] **Step 2:** `.dependency-cruiser.cjs` berisi aturan `forbidden`: (a) `/ui/` → `/data/`; (b) `/domain/` → `svelte`, `\.svelte$`, `/data/`, `/application/`, `/ui/`; (c) `/data/` → `/application/`, `/ui/`; (d) `/application/` → `/ui/`; (e) `src/shared/` → `src/features/`; (f) `src/features/A/` → `src/features/B/` kecuali `src/features/B/index.ts` (A ≠ B). Tulis satu file contoh pelanggaran sementara (`src/features/x/ui/Bad.svelte` mengimpor `../data/y`), jalankan `npx depcruise src`, harus FAIL, lalu hapus file contoh.
- [ ] **Step 3:** Tes asap `smoke.test.ts`: `expect(1 + 1).toBe(2)` hanya untuk memastikan Vitest + jsdom jalan. `App.svelte` sementara merender `<p>ok</p>`, di-mount ke `#root`.
- [ ] **Step 4:** Jalankan `npm install && npm run build && npm run lint && npm test`. Expected: semua sukses.
- [ ] **Step 5:** Commit `Scaffold Vite + Svelte 5 + TS`.

### Task 2: Storage, token, dan ApiClient (`shared/data`)

**Files:**
- Create: `src/shared/data/storage.ts`, `src/shared/data/token.ts`, `src/shared/data/apiClient.ts`, `src/shared/data/invoice.ts`
- Test: `src/shared/data/storage.test.ts`, `token.test.ts`, `apiClient.test.ts`
- Sumber: `P:lib/api.ts`, `P:lib/invoice.ts`

**Interfaces:**
- Produces:
  - `readStorage(kind: "local" | "session", key: string): string | null`, `writeStorage(kind, key, value: string): void`, `removeStorage(kind, key): void`
  - `TOKEN_KEY = "ai_gateway_token"`, `getToken(): string | null` (local dulu, lalu session), `setToken(token: string, remember = true): void` (hapus dulu dari keduanya), `clearToken(): void`, `onTokenChangedElsewhere(handler: () => void): () => void`
  - `class ApiError extends Error { code: string; status: number }`, `isAbortError(err: unknown): boolean`
  - `apiGet<T>(path: string, opts?: { signal?: AbortSignal }): Promise<T>`, `apiPost<T>(path, body?)`, `apiPatch<T>(path, body?)`, `apiDelete<T>(path)`, `apiBlob(path): Promise<{ blob: Blob; filename: string }>`
  - `onMutationSettled(listener: () => void): () => void` (dipanggil di `finally` setiap post/patch/delete)
  - `openInvoice(path: string, download: boolean): Promise<void>`
- ApiClient **tanpa cache** (cache milik Task 5). Header `Authorization: Bearer <token>` kalau ada token, `Content-Type: application/json`.

- [ ] **Step 1: Tes gagal.**
  - `storage.test.ts`: dengan `localStorage.getItem` di-mock melempar error, `readStorage("local","k")` → `null`; `writeStorage` tidak melempar.
  - `token.test.ts`: `setToken("a", true)` → `localStorage.getItem("ai_gateway_token") === "a"` dan sessionStorage kosong; `setToken("b", false)` → sessionStorage `"b"`, localStorage kosong; `getToken()` mengutamakan localStorage; dengan storage diblokir, `setToken("c", false)` tidak melempar dan `getToken()` → `null`; event `storage` dengan `key: "ai_gateway_token"` dan `newValue !== oldValue` memanggil handler, `key: "other"` tidak; `key: null` (clear) memanggil handler.
  - `apiClient.test.ts` (mock `fetch`): envelope `{data:{x:1},error:null}` status 200 → `{x:1}`; `{data:null,error:{code:"INVALID_TOKEN",message:"m"}}` status 401 → `ApiError` code `INVALID_TOKEN` status 401; respons HTML (json() melempar `SyntaxError`) → rejection **bukan** `ApiError`; status 500 tanpa error body → code `UNKNOWN_ERROR`; header Authorization ada hanya saat token ada; `apiPost` gagal tetap memanggil listener `onMutationSettled`; `apiBlob` membaca filename dari `Content-Disposition: attachment; filename="INV-1.pdf"`, default `invoice.pdf`; signal yang di-abort → `isAbortError(err) === true`.
- [ ] **Step 2:** `npx vitest run src/shared/data` → FAIL (modul belum ada).
- [ ] **Step 3:** Implementasikan sesuai Interfaces, pindahkan logika `request`, `fetchBlob`, `openInvoice` dari prototype.
- [ ] **Step 4:** `npx vitest run src/shared/data` → PASS.
- [ ] **Step 5:** Commit `Storage, token, dan ApiClient`.

### Task 3: Domain bersama (`shared/domain`)

**Files:**
- Create: `src/shared/domain/me.ts` (tipe `MeProfile`, `MeOrganization`, `MeConfig`, `MeBudget`, `MeModel`, `MeKey`, `MeBilling`, `MeBalanceTx`, `MeBalanceTxPage`, `MeSummary`, `MeSmart*` dari `P:lib/me.ts`; `ownedCompany`, `formatLimit`, `PERIOD_LABEL`), `src/shared/domain/org.ts` (salin `P:lib/org.ts`), `src/shared/domain/smart.ts` (salin `P:lib/smart.ts`), `src/shared/domain/session.ts`, `src/shared/domain/dateRange.ts`, `src/shared/domain/pagination.ts`, `src/shared/domain/tags.ts`
- Test: `*.test.ts` di folder yang sama

**Interfaces:**
- Produces:
  - `decodeJwtPayload(token: string | null): Record<string, unknown> | null`, `isPlatformAdminToken(token: string | null): boolean` (payload tanpa `customer_id`)
  - `RangePreset`, `DateRange`, `isoDay(d: Date): string`, `shiftDay(s: string, days: number): string`, `validRange(r: DateRange): boolean`, `fallbackRange(dataRange: {first: string; last: string} | null, today: string): { preset: RangePreset; range: DateRange }`, `presetRange(preset: Exclude<RangePreset,"custom">, today: string, dataRange): DateRange`
  - `PAGE_SIZES = [10, 20, 50, 100] as const`, `paginate<T>(items: readonly T[], page: number, pageSize: number): { pageItems: T[]; page: number; pageCount: number; total: number }` (page di-clamp)
  - `parseTags(input: string): string[]`

- [ ] **Step 1: Tes gagal.** `isPlatformAdminToken(jwt({}))` → `true`; `isPlatformAdminToken(jwt({customer_id:"c1"}))` → `false`; `isPlatformAdminToken("garbage")` → `false`; `isPlatformAdminToken(null)` → `false`. `fallbackRange(null, "2026-12-10")` → `{preset:"30", range:{from:"2026-11-11", to:"2026-12-10"}}`; `fallbackRange({first:"2026-12-01",last:"2026-12-09"}, …)` → preset `"all"`, range sama dengan data; `fallbackRange({first:"2026-01-01",last:"2026-12-09"}, …)` → preset `"custom"`, `from:"2026-09-11"`. `presetRange("7","2026-12-10",null)` → `from:"2026-12-04"`. `paginate([1..45], 5, 20)` → page 3, pageCount 3, 5 item. `parseTags("a, b,, A ")` → `["a","b"]`. `formatLimit` cost `5` locale `en-US` → `"$5.00"`, tokens `2_500_000` → `"2.5M"`. `unitTree`/`unitPath` dengan 3 level.
- [ ] **Step 2:** `npx vitest run src/shared/domain` → FAIL.
- [ ] **Step 3:** Implementasikan. Logika `fallbackRange`/`presetRange` diambil dari `useUsageRange` di `P:lib/usageRange.ts` (versi murni, `today` jadi parameter).
- [ ] **Step 4:** → PASS.
- [ ] **Step 5:** Commit `Domain bersama: sesi, rentang tanggal, paging`.

### Task 4: i18n dan tema (`shared/i18n`, `shared/theme`)

**Files:**
- Create: `src/shared/i18n/messages.ts`, `i18n.ts`, `uiLocale.ts` (salin dari `P:lib`, buang semua yang React), `src/shared/i18n/locale.svelte.ts`, `src/shared/theme/theme.svelte.ts`
- Test: `src/shared/i18n/locale.test.ts`, `src/shared/theme/theme.test.ts`

**Interfaces:**
- Produces:
  - `locale` (objek ber-runes): `lang: Lang` (getter reaktif), `setLang(next: Lang): void`, `t(key: TranslationKey): string`, `ui(key: UiMessage, values?: MessageValues): string`, `label(value: string): string`, `feedback(value: string): string`, `intlLocale: "id-ID" | "en-US"` (padanan `locale` di `useTranslation`)
  - `theme`: `value: Theme`, `set(next: Theme): void`, `applyStoredTheme(): void` (dipanggil di `main.ts` sebelum mount)
  - Event `LANG_CHANGE_EVENT`/`THEME_CHANGE_EVENT` tidak dipakai lagi; reaktivitas lewat runes.

- [ ] **Step 1: Tes gagal.** Default `locale.lang` sama dengan default `getLang()` prototype; `setLang("en")` menulis `ai_gateway_lang`; `ui("30 days")` → `"30 hari"` saat `id`; `ui("{count} failed",{count:2})` → `"2 gagal"`; `feedback("TOKEN_EXPIRED")` → `ui("Session expired. Sign in again.")` (sama dengan `translateApiError` prototype). `theme.set("dark")` → `document.documentElement.dataset.theme === "dark"` dan storage `ai_gateway_theme === "dark"`; dengan storage diblokir, `theme.set("dark")` tetap memasang atribut.
- [ ] **Step 2:** → FAIL. **Step 3:** implementasi. **Step 4:** → PASS.
- [ ] **Step 5:** Commit `i18n dan tema berbasis runes`.

### Task 5: Query, resource, dan sesi (`shared/application`)

**Files:**
- Create: `src/shared/application/queryClient.ts`, `src/shared/application/resource.svelte.ts`, `src/shared/application/session.svelte.ts`
- Test: `queryClient.test.ts`, `resource.test.ts`, `session.test.ts` (render komponen uji kecil `ResourceProbe.svelte` di folder test)

**Interfaces:**
- Consumes: Task 2 (`apiGet`, `onMutationSettled`, token fns), Task 3 (`isPlatformAdminToken`), Task 4 (`locale.feedback`, `locale.t`).
- Produces:
  - `queryClient: QueryClient` dengan default `retry: false`, `refetchOnWindowFocus: false`, `refetchOnReconnect: false`
  - `SHARED_PATHS: RegExp`, `queryOptionsFor(path: string): { staleTime: number; gcTime: number }` → shared: `{staleTime: 15_000, gcTime: Infinity}`, lainnya `{staleTime: 0, gcTime: 0}`
  - `installMutationInvalidation(): () => void` → `onMutationSettled(() => queryClient.invalidateQueries({ refetchType: "none" }))`
  - `createApiResource<T>(path: () => string | null): ApiResource<T>` dengan getter `data: T | null`, `error: string | null` (`ApiError` → `locale.feedback(code)`, lainnya → `locale.t("common.error.generic")`), `loading: boolean` (true kalau path null atau belum ada data untuk key aktif), `reload(): Promise<void>` (refetch tanpa skeleton kalau data sudah ada), `mutate(next: T | null): void` (`setQueryData`). Query key `["api", path]`.
  - `session`: `token`, `isAuthenticated`, `isPlatformAdmin` (getter), `signIn(token: string, remember: boolean): void`, `signOut(): void` (keduanya `queryClient.clear()`), `watchElsewhere(onChange: () => void): () => void`

- [ ] **Step 1: Tes gagal.**
  - Dua resource dengan path sama dipasang bersamaan → `fetch` dipanggil sekali.
  - Path shared: mount, unmount, mount lagi dalam 15 detik (fake timers) → `fetch` sekali, `loading` langsung false. Path non-shared → `fetch` dua kali dan `loading` true di mount kedua.
  - Setelah `apiPost` (berhasil atau gagal), mount ulang path shared → `fetch` lagi. Resource yang sedang tampil **tidak** refetch otomatis.
  - 401 `INVALID_TOKEN` → `error === locale.feedback("INVALID_TOKEN")`, `data === null`, tidak ada navigasi (Review Focus 2).
  - Respons HTML → `error === locale.t("common.error.generic")` (Review Focus 3).
  - Path A (respons ditahan 200 ms) lalu path B (10 ms): setelah keduanya selesai `data` adalah milik B (Review Focus 4).
  - `path()` null → `loading === true`, `fetch` tidak dipanggil.
  - `session.signIn("t", false)` → token di sessionStorage, cache kosong; `isPlatformAdmin` mengikuti payload; event `storage` dari tab lain memanggil callback `watchElsewhere`.
- [ ] **Step 2:** → FAIL. **Step 3:** implementasi di atas `createQuery` (`@tanstack/svelte-query` v6, opsi berbentuk fungsi). **Step 4:** → PASS.
- [ ] **Step 5:** Commit `Query client, resource API, dan sesi`.

### Task 6: Routing dan bootstrap app

**Files:**
- Create: `src/shared/routing/router.ts`, `src/shared/routing/guards.ts`, `src/shared/routing/searchParam.svelte.ts`, `src/app/routes.ts`, `src/app/Placeholder.svelte`; Modify: `src/app/main.ts`, `src/app/App.svelte`
- Test: `src/shared/routing/guards.test.ts`, `searchParam.test.ts`

**Interfaces:**
- Consumes: Task 5 (`session`, `queryClient`, `installMutationInvalidation`), Task 4 (`theme.applyStoredTheme`).
- Produces:
  - `router` dari `createRouter(routes, { base: import.meta.env.BASE_URL })`; re-export `p`, `navigate`, `isActive`, `route`
  - `requireAuth(ctx): void` (hook `beforeLoad`: `throw navigate("/login")` kalau `!session.isAuthenticated`)
  - `searchParam(name: string): { value: string | null; set(v: string): void }` (ganti URL dengan `replace`, meniru `setParams(..., {replace:true})`)
  - `routes.ts`: `/login`, `/register` eager; grup `/` dengan `layout` shell (sementara `Placeholder`) dan `hooks.beforeLoad: requireAuth`; semua rute `/me*` lazy (`() => import(...)`, sementara `Placeholder`); `/` dan `*` redirect ke `/me`.
  - `main.ts`: `theme.applyStoredTheme()` → import `index.css` → mount `App` (QueryClientProvider + Router) ke `#root` → `installMutationInvalidation()` → `reportVitals` via `requestIdleCallback` (fallback `setTimeout` 2000) seperti `P:main.tsx`.
  - `src/shared/data/vitals.ts`: salin `P:lib/vitals.ts` apa adanya (`app: "dashboard"`).

- [ ] **Step 1: Tes gagal.** `requireAuth` tanpa token melempar `Navigation` ke `/login`; dengan token tidak melempar. `searchParam("tab").set("logs")` → `location.search === "?tab=logs"` dan `history.length` tidak bertambah.
- [ ] **Step 2:** → FAIL. **Step 3:** implementasi. **Step 4:** → PASS. Lalu `npm run dev`, buka `/me` tanpa token → pindah ke `/login`; `npm run build` → `dist/index.html` memuat aset dari `/app/assets/`.
- [ ] **Step 5:** Commit `Router, guard, dan bootstrap`.

### Task 7: Komponen UI dasar (`shared/ui`)

**Files:**
- Create di `src/shared/ui/`: `Icon.svelte` (+ `icons.ts` dengan `IconName`), `Skeleton*.svelte` (`SkeletonPage`, `SkeletonCards`, `SkeletonChart`, `SkeletonTable`, `SkeletonLines`, `SkeletonHeading`, `SkeletonCard`, `SkeletonRegion`), `Modal.svelte`, `ConfirmDialog.svelte`, `portal.ts`, `LocalizedForm.svelte`, `SegmentedTabs.svelte`, `Pagination.svelte`, `SourceLine.svelte`, `AuthControls.svelte`, `SocialAuthButtons.svelte`, `Async.svelte`, `MockNote.svelte`, `Meter.svelte`, `ActivityChart.svelte` (empat terakhir dari `P:pages/user/UserBits.tsx`), plus CSS komponen yang disalin
- Test: `Modal.test.ts`, `LocalizedForm.test.ts`, `Pagination.test.ts`, `Async.test.ts`
- Sumber: `P:components/*` dengan nama sama, `P:pages/user/UserBits.tsx`

**Interfaces:**
- Produces: props setiap komponen = props React padanannya (children → snippet `children`). `portal.ts`: `setPortalContainer(el: HTMLElement)` / `getPortalContainer(): HTMLElement | null` lewat context Svelte (pengganti `PortalContainerContext`). `Async` props: `loading, error, empty?, emptyText?, onRetry?, skeleton?: SkeletonKind`.

- [ ] **Step 1: Tes gagal.** Modal: `open=true` memanggil `showModal()`, Escape memanggil `onClose` dan tidak menutup sendiri, klik backdrop memanggil `onClose`. LocalizedForm: input `required` kosong saat submit → `validationMessage === ui("Required field.")`; setelah `locale.setLang("en")` pesan ikut berganti; mengetik menghapus `data-localized-invalid`. Pagination: klik halaman berikutnya memanggil `onPage(2)`, ganti ukuran memanggil `onPageSize(50)`. Async: `loading` → render skeleton; `error` + `onRetry` → tombol "Try again" terjemahan.
- [ ] **Step 2:** → FAIL. **Step 3:** port komponen. CSS diimpor dari modul padanan. **Step 4:** → PASS. `npm run lint` bersih.
- [ ] **Step 5:** Commit `Komponen UI dasar`.

### Task 8: Select dan SearchMultiSelect

**Files:**
- Create: `src/shared/ui/Select.svelte`, `src/shared/ui/SearchMultiSelect.svelte`, salin `Select.css`, `SearchMultiSelect.css`
- Test: `Select.test.ts`, `SearchMultiSelect.test.ts`
- Sumber: `P:components/Select.tsx` (Radix), `P:components/SearchMultiSelect.tsx`

**Interfaces:**
- Produces: props sama dengan versi React. Popup Select di-portal ke `getPortalContainer() ?? document.body`.
- Wajib: atribut `data-state="open"|"closed"`, `data-highlighted`, `data-placeholder`, `data-disabled`, `data-current` dan struktur class yang sama dengan output Radix di prototype (cek DOM prototype di browser), supaya `Select.css` jalan tanpa diubah. Bits UI boleh dipakai kalau DOM-nya bisa disamakan; kalau tidak, buat sendiri.

- [ ] **Step 1: Tes gagal.** Select: Enter/Space membuka, ArrowDown memindah `data-highlighted`, Enter memilih dan memanggil `onChange(value)`, Escape menutup dan fokus kembali ke trigger, placeholder memasang `data-placeholder`; di dalam Modal, popup dirender di dalam `<dialog>`. SearchMultiSelect: mengetik memfilter opsi, memilih dua opsi memanggil `onChange([a,b])`.
- [ ] **Step 2:** → FAIL. **Step 3:** implementasi. **Step 4:** → PASS.
- [ ] **Step 5:** Commit `Select dan SearchMultiSelect`.

### Task 9: Harness paritas visual (Playwright)

**Files:**
- Create: `tests/visual/playwright.config.ts`, `tests/visual/personas.ts`, `tests/visual/mockApi.ts`, `tests/visual/compare.ts`, `tests/visual/cases.ts`, `tests/visual/parity.spec.ts`, `tests/visual/fixtures/*.json`, `tests/visual/README.md`

**Interfaces:**
- `playwright.config.ts`: dua `webServer`: prototype (`npm run dev -- --port 5173 --strictPort`, `cwd: process.env.PROTOTYPE_DIR ?? "../dashboard"`) dan portal (`npm run dev`, port 5174). Setiap test membuka dua page (prototype dan portal) dengan viewport, persona, tema, bahasa, dan jam yang sama. Prototype butuh `node_modules` sendiri (`npm ci` di `../dashboard` kalau belum).
- `personas.ts`: `type Persona = "anon" | "member" | "owner" | "admin"`; token JWT palsu (header.payload.signature base64url; `member`/`owner` punya `customer_id`, `admin` tidak).
- `mockApi(page: Page, persona: Persona, overrides?: Record<string, unknown>): Promise<void>`: mencegat `**/api/v1/**`, mencocokkan berdasarkan method + pathname ke fixture, **gagal keras** untuk endpoint tanpa fixture, `POST /api/v1/rum/vitals` → 204.
- `prepare(page, { persona, theme, lang })`: `page.clock.setFixedTime(new Date("2026-12-10T09:00:00Z"))`, `addInitScript` untuk mengisi `ai_gateway_token`, `ai_gateway_theme`, `ai_gateway_lang`.
- `VisualCase = { name: string; path: string; persona: Persona; ready: string /* selector yang menandakan data sudah tampil */; act?: (page: Page) => Promise<void>; full?: boolean }`. `full: true` → matriks lebar {1440, 390} × tema {light, dark} × bahasa {id, en}; selain itu hanya 1440/light/id.
- `compare.ts`: `expectSameScreenshot(a: Buffer, b: Buffer, name: string)` (pixelmatch threshold 0.1, gagal kalau piksel beda > 0,1%, simpan diff PNG ke `test-results/`), `expectSameDom(pageA, pageB)` (outerHTML `#root` dinormalisasi: buang komentar Svelte, atribut `value`/`checked`/`selected`, samakan ID buatan `useId`; `expect.soft` + lampiran diff).

- [ ] **Step 1:** Tulis harness dan kasus pertama `{ name: "login", path: "/login", persona: "anon", ready: "form", full: true }`.
- [ ] **Step 2:** `npm run test:visual -- -g login` → FAIL (portal masih Placeholder). Pastikan diff PNG dan diff DOM muncul di `test-results/`.
- [ ] **Step 3:** Commit `Harness paritas visual`.

### Resep tugas fitur (berlaku untuk Task 10 sampai Task 21)

Setiap tugas fitur mengikuti langkah yang sama. Bagian tiap tugas hanya menyebut yang berbeda.
1. **Tes gagal:** unit test untuk logika murni baru di `domain/` (disebut per tugas) dan kasus paritas baru di `tests/visual/cases.ts` beserta fixture-nya. Jalankan `npx vitest run src/features/<x>` dan `npm run test:visual -- -g <x>` → FAIL.
2. **Implementasi:** `domain/` (tipe + logika murni) → `data/` (builder path + fungsi repository memakai `apiGet`/`apiPost`/…) → `application/` (resource `createApiResource` dan aksi mutasi) → `ui/` (komponen Svelte, markup sama dengan sumber) → `index.ts` (ekspor publik) → daftarkan rute lazy di `src/app/routes.ts`.
3. **Verifikasi:** unit test PASS, paritas PASS, `npm run lint` dan `npm run build` bersih.
4. **Commit** dengan pesan yang disebut per tugas.

### Task 10: Fitur auth (`/login`, `/register`)

- Sumber: `P:pages/LoginPage.tsx`, `P:pages/RegisterPage.tsx`, `P:pages/CompanyRegister.tsx`, `LoginPage.css`.
- Target: `src/features/auth/{domain,data,application,ui}`, `index.ts`.
- Interfaces: `login(email: string, password: string): Promise<{ token: string }>` (POST `/api/v1/auth/login`), `activate(token: string, password: string)` (POST `/api/v1/auth/activate`), `registerCompany(input: CompanyRegisterInput)` (POST `/api/v1/auth/company/register`), `verifyCompany(token: string)` (POST `/api/v1/auth/company/verify`). Setelah login: `session.signIn(token, remember)` lalu `navigate("/me")` untuk semua akun.
- Unit test: login sukses dengan "ingat saya" mati → token di sessionStorage dan navigasi ke `/me`; error `AUTH_INVALID_CREDENTIALS` (401) → pesan `locale.feedback("AUTH_INVALID_CREDENTIALS")` tampil di form; `?token=` mengisi field token; hash `#verify=abc` memanggil `verifyCompany("abc")`.
- Paritas: `login` (full), `login-error` (setelah submit gagal), `register` (full), `register-company` (tab perusahaan), `register-verify` (`/register#verify=abc`).
- Commit: `Halaman login dan register`.

### Task 11: Shell (`AppLayout`)

- Sumber: `P:layout/AppLayout.tsx` (hanya cabang user: `USER_NAV`, `COMPANY_ITEM`, `userNav`, topbar, footer sidebar, menu mobile), `AppLayout.css`, `App.css`, `admin.css`. Abaikan `NAV_GROUPS` admin dan `P:data/modules.ts`.
- Target: `src/features/shell/{application,ui}` dan `src/features/shell/navigation.ts` (konfigurasi `USER_NAV`); ganti layout Placeholder di `routes.ts`.
- Perilaku: profil (`/api/v1/me/profile`) dan config (`/api/v1/me/config`) lewat resource bersama; Smart Routing tampil hanya kalau `smart_routing` true; pemilik perusahaan → item `/me/keys` hilang dan `COMPANY_ITEM` muncul; chip profil menampilkan "Admin"/"Company owner"/"Member"; tautan "Back to admin" hanya untuk `session.isPlatformAdmin && VITE_ADMIN_PANEL_URL`, `href` = env, label `ui("Back to admin")`; logout → `session.signOut()` lalu `location.href = BASE_URL + "login"`; `session.watchElsewhere(() => location.reload())`; link aktif memakai class dan `aria-current="page"` seperti `NavLink`. Event `PROFILE_CHANGED` diganti refetch resource profil (Task 19 memanggil `reload`).
- Unit test: konfigurasi nav untuk member/owner/admin dengan `smart_routing` true/false (fungsi murni `userNavFor(profile, config, adminUrl)` di `navigation.ts`).
- Paritas (halaman di-mask ke area konten): `shell-member` (full), `shell-owner`, `shell-admin-link` (env diisi), `shell-admin-nolink`, `shell-collapsed`, `shell-mobile-open` (390).
- Commit: `Shell dan navigasi portal user`.

### Task 12: Usage, bagian 1 (komponen usage, tab Usage)

- Sumber: `P:pages/user/UsageBits.tsx`, `P:pages/user/UsageTabs.tsx` (`FilterBar`, `UsageTab`, `filterQuery`), `P:pages/user/UserUsagePage.tsx`, `P:lib/usageRange.ts`, `usage.css`, `HomePage.css`, `user.css`.
- Target: `src/features/usage/`. `application/usageRange.svelte.ts`: `createUsageRange(): { range: DateRange | null; preset: RangePreset; setPreset(p); setCustom(r); dataRange; bootError }` di atas `fallbackRange`/`presetRange` (Task 3) dan resource `/api/v1/me/usage?days=1`; preset `"all"` mengikuti `dataRange` begitu datang (padanan `useEffect` prototype, sebagai `$derived`, bukan `$effect`). Komponen: `RangeBar`, `UnavailableNote`, `UsageKpis`, `Donut`, `Trend`, `ModelAnalytics`, `BarList`, `TierPanel`, `FilterBar`, `UsageTab`; `formatters(intlLocale)` pengganti `useFmt`; `colorFor`; `elementWidth` (action/attachment pengganti `useWidth`). Halaman `UsagePage.svelte` dengan tab dari `searchParam("tab")`, default `logs` kalau path `/me/logs`.
- `index.ts` mengekspor `RangeBar`, `UnavailableNote`, `UsageKpis`, `ModelAnalytics`, `TierPanel`, `Donut`, `Trend`, `formatters`, `colorFor`, `createUsageRange` (dipakai dashboard, keys, smart routing).
- Unit test: `filterQuery("2026-12-01","2026-12-10",{key:"k1",model:""})` → `"from=2026-12-01&to=2026-12-10&key_id=k1"`; dengan `model:"m1"` juga → `"from=2026-12-01&to=2026-12-10&key_id=k1&model_id=m1"`; `colorFor` deterministik untuk input sama; `createUsageRange` memilih preset `"all"` dan mengikuti `dataRange` yang datang setelah klik.
- Paritas: `usage` (full), `usage-unavailable` (`available:false`), `usage-empty`.
- Commit: `Halaman usage: tab Usage`.

### Task 13: Usage, bagian 2 (Provider, Performance, Logs)

- Sumber: `ProviderTab`, `PerformanceTab` di `P:pages/user/UsageTabs.tsx`, `P:pages/user/UserLogsTab.tsx`.
- Target: `src/features/usage/ui/{ProviderTab,PerformanceTab,LogsTab,LogDetail}.svelte`; debounce pencarian logs 300 ms (padanan `useDebouncedValue`) di `application/`.
- Unit test: `logsPath(range: DateRange | null, f: { model: string; tier: string; status: string; key: string; q: string }, page: number, pageSize: number): string | null` → `null` tanpa range; `logsPath({from:"2026-12-01",to:"2026-12-10"}, {model:"m1",tier:"",status:"error",key:"",q:"halo"}, 2, 20)` → `"/api/v1/me/logs?from=2026-12-01&to=2026-12-10&page=2&page_size=20&model_id=m1&status=error&q=halo"`. Mengganti filter apa pun mengembalikan halaman ke 1 (padanan `sig`/`lastSig` di sumber, sebagai logika di `application/`, bukan `$effect`).
- Paritas: `usage-provider` (full), `usage-performance` (full), `logs` (`/me/logs`, full), `logs-detail` (modal detail terbuka), `logs-filtered`.
- Commit: `Halaman usage: Provider, Performance, Logs`.

### Task 14: Billing (`/me/billing`)

- Sumber: `P:pages/billing/BillingView.tsx`, `P:pages/user/UserBillingPage.tsx`, `P:pages/user/BalanceBits.tsx`, `P:pages/org/OwnerBillingPage.tsx`, `P:pages/org/CompanyBillingTab.tsx`, `billing.css`, `org.css`.
- Target: `src/features/billing/` (termasuk billing dompet perusahaan untuk pemilik). `index.ts` mengekspor `BillingView`, `EmptyBalanceBanner`, `createBalanceEmpty(): { value: boolean }`.
- Logika murni ke `domain/topup.ts`: `SINGLE = [10, 25, 50, 100]`, `BULK = [500, 1000, 5000, 10000]`, `TX_PAGE_SIZE = 20`, `presetGroups(min: number, max: number)` (buang nominal di luar min/max, seperti `TopUpPanel`), `isValidTopup(amount: number, min: number, max: number): boolean` (`Number.isFinite` dan dalam rentang). Pesan error tetap `ui("Choose an amount between {min} and {max}.")`.
- Unit test: `presetGroups(25, 1000)` → SINGLE `[25, 50, 100]`, BULK `[500, 1000]`; `isValidTopup(NaN, 10, 100)` → false; `isValidTopup(10, 10, 100)` → true; `isValidTopup(101, 10, 100)` → false.
- Paritas: `billing-member` (full), `billing-owner` (full), `billing-topup` (modal/konfirmasi top up), `billing-low` (`low_balance:true`), `billing-tx-page2`.
- Commit: `Halaman billing`.

### Task 15: Dashboard (`/me`)

- Sumber: `P:pages/user/UserDashboardPage.tsx`, `P:pages/user/AccountSummary.tsx`.
- Target: `src/features/dashboard/`. Memakai `features/usage` dan `features/billing` lewat `index.ts`.
- Unit test: tidak ada (halaman hanya merangkai komponen yang sudah dites di Task 12 dan 14); paritas menjadi bukti utama.
- Paritas: `dashboard-member` (full), `dashboard-owner` (full), `dashboard-empty-balance`, `dashboard-no-usage`.
- Commit: `Halaman dashboard user`.

### Task 16: Models (`/me/models`)

- Sumber: `P:pages/user/UserModelsPage.tsx`.
- Target: `src/features/models/`. Paging klien memakai `paginate` (Task 3), kembali ke halaman 1 saat pencarian berubah.
- Unit test: `filterModels(models: MeModel[], q: string)` (cocok ke `` `${display_name} ${external_model_id}` `` lowercase, `q` di-trim) → `filterModels(list, "  GPT ")` menemukan model ber-id `gpt-4o`; `q` kosong → semua.
- Paritas: `models` (full), `models-search`, `models-page2`.
- Commit: `Halaman models dan harga`.

### Task 17: API keys (`/me/keys`)

- Sumber: `P:pages/user/UserKeysPage.tsx`, `P:pages/user/SmartKeyBits.tsx`, `smart.css`.
- Target: `src/features/keys/`. Logika murni dari `SmartKeyBits` ke `domain/limits.ts` (signature sama dengan sumber): `LimitsDraft`, `emptyLimits`, `parseIps(text: string): string[]`, `limitsDraftFor(k: MeKey): LimitsDraft`, `limitsPayload(d: LimitsDraft)`, `KeyState`, `keyState(k: MeKey, now = Date.now()): KeyState`, `creditWarning(k: MeKey): boolean`. Komponen `LimitsFields`, `SetupPicker` di `ui/`. `index.ts` mengekspor `LimitsFields`, `SetupPicker`, `limitsPayload`, `limitsDraftFor`, `emptyLimits`, `keyState` (dipakai company dan smart routing).
- Unit test: `parseIps("1.1.1.1, 10.0.0.0/8,,\n")` → `["1.1.1.1","10.0.0.0/8"]`; `limitsPayload({...emptyLimits, limitsOn:false, expiry:"keep"})` → `{quota_usd:null, rpm_limit:null, credit_threshold_pct:null, tpm_limit:null, allowed_models:[], ip_allowlist:[]}`; `limitsDraftFor` lalu `limitsPayload` mengembalikan nilai semula untuk key dengan semua batas terisi; `keyState` → `"revoked"` (status bukan active), `"expired"` (`expires_at` lewat), `"quota"` (spent ≥ quota); `creditWarning` true untuk quota 10, spent 8, threshold 80.
- Paritas: `keys` (full), `keys-create` (modal buat key), `keys-created` (key baru tampil sekali), `keys-revoke` (konfirmasi), `keys-empty-balance`.
- Commit: `Halaman API keys`.

### Task 18: Smart Routing (`/me/smart-routing`)

- Sumber: `P:pages/user/UserSmartRoutingPage.tsx`.
- Target: `src/features/smart-routing/`. Tab dari `searchParam`. Memakai `features/keys`, `features/usage`, `features/billing` lewat `index.ts`. File UI dipecah supaya tiap file < 500 baris.
- Pecahan file: `SmartRoutingPage.svelte`, `AboutModal.svelte`, `WizardModal.svelte`, `KeyDetail.svelte`, `StateBadge.svelte` (padanan fungsi dengan nama sama di sumber). Daftar model chat memakai `NON_CHAT` dari `shared/domain/smart.ts`.
- Unit test: tidak ada logika murni baru di luar yang sudah dites di Task 17; paritas menjadi bukti utama.
- Paritas: `smart` (full), `smart-stats`, `smart-create-key`, `smart-disabled` (config `smart_routing:false` → rute tetap dapat dibuka, sama seperti prototype).
- Commit: `Halaman Smart Routing user`.

### Task 19: Guides, Playground, Profile

- Sumber: `P:pages/user/UserGuidesPage.tsx`, `P:pages/user/UserPlaygroundPage.tsx`, `P:pages/user/UserProfilePage.tsx`.
- Target: `src/features/guides/`, `src/features/playground/`, `src/features/profile/` (tiga fitur, satu commit per fitur).
- Perilaku: Guides memakai `gateway_base_url` dari config; simpan profil memanggil `reload()` resource profil sehingga chip di shell ikut berubah.
- Playground: tambah `apiChatStream(body: ChatRequest, onDelta: (piece: string) => void, signal: AbortSignal, onRouted?: (r: { model: string; tier: string }) => void): Promise<void>` di `src/features/playground/data/chat.ts` (memakai `getToken`; pindahkan logika `ask()` dari sumber: header `X-Modexa-Routed-Model`/`X-Modexa-Routed-Tier`, parsing baris `data:` SSE, abaikan `[DONE]` dan baris JSON parsial, error non-OK → `ApiError`). Panggilan ini **tidak** memicu `onMutationSettled` (sama seperti prototype yang memakai `fetch` langsung).
- Unit test: `guideSnippet(baseUrl: string, model: string): string` → persis `` `Base URL: ${baseUrl}\nAPI key: <YOUR_API_KEY>\nModel: ${model}\nProtocol: OpenAI-compatible (chat completions)` ``; `apiChatStream` dengan body stream `data: {"choices":[{"delta":{"content":"Hal"}}]}\n` dipotong di tengah baris + `data: [DONE]\n` → `onDelta` dipanggil dengan `"Hal"` saja; status 402 dengan error `INSUFFICIENT_BALANCE` → `ApiError` code itu.
- Paritas: `guides` (full), `guides-filtered`, `playground` (full), `playground-reply` (setelah satu pesan), `profile` (full), `profile-saved`.
- Commit: `Halaman integration guides`, `Halaman playground`, `Halaman profil`.

### Task 20: Company Management (`/me/company`)

- Sumber: `P:pages/org/CompanyPage.tsx`, `HierarchyTab.tsx`, `OrgKeys.tsx`, `CompanyKeysTab.tsx`, `hierarchy.css`, `org.css`.
- Target: `src/features/company/`. `?tab=billing` → `navigate("/me/billing", { replace: true })`. Bukan pemilik → perilaku sama dengan prototype.
- Logika murni ke `domain/hierarchy.ts`: `ZOOMS = [50, 60, 70, 80, 90, 100, 110, 125]`, `initials(name: string): string`, `unitCode(u: OrgUnit | undefined): "ORG" | "BU" | "DIV" | "DEP"`, `childKind(parent: OrgUnit | null): "business_unit" | "division" | "department"`.
- Unit test: `initials("Divisi  Riset Data")` → `"DR"`; `unitCode(undefined)` → `"ORG"`; `childKind(null)` → `"business_unit"`; `childKind(divisionUnit)` → `"department"`.
- Paritas: `company` (full), `company-hierarchy-add` (modal tambah unit), `company-keys`, `company-keys-create`.
- Commit: `Halaman Company Management`.

### Task 21: Library (`/me/prompts`, `/me/skills`)

- Sumber: `P:pages/user/UserLibraryPage.tsx`, `UserPromptsPage.tsx`, `UserSkillsPage.tsx`, `library.css`.
- Target: `src/features/library/` (satu halaman, dua konfigurasi `kind: "prompts" | "skills"`).
- Logika murni ke `domain/library.ts`: `filterLibrary(items, needle: string)` (cocok ke `` `${name} ${description} ${tags.join(" ")}` `` lowercase) dan `slug(name: string)` (salin dari sumber).
- Unit test: `filterLibrary` menemukan item lewat tag; needle kosong → semua; `slug` untuk nama dengan spasi dan huruf besar sama dengan output fungsi sumber.
- Paritas: `prompts` (full), `skills` (full), `prompts-detail` (modal), `skills-empty`.
- Commit: `Halaman prompts dan skills`.

### Task 22: Deploy, dokumentasi, dan penerimaan akhir

**Files:**
- Create: `Dockerfile`, `nginx.conf`, `.gitlab-ci.yml`, `scripts/perf-budget.mjs` (salin dan sesuaikan dari `P:..`), `.env.example` (`VITE_ADMIN_PANEL_URL=`, `VITE_API_URL=`), `README.md`; Modify: `package.json` (skrip `perf:budget`)

- [ ] **Step 1: Tes gagal (Review Focus 5).** Skrip `scripts/deep-link-check.sh`: `docker build -t portal-test . && docker run -d -p 8089:80 portal-test`, lalu `curl -s localhost:8089/app/me/keys` harus berisi `<div id="root">`, `curl -sI localhost:8089/app/assets/<file>.js` harus `Cache-Control: public, max-age=31536000, immutable`, `curl -sI localhost:8089/app` → 301 ke `/app/`. Jalankan sebelum Dockerfile ada → FAIL.
- [ ] **Step 2:** Tulis Dockerfile (`node:22-alpine` build → `nginx:1.27-alpine`, dist ke `/usr/share/nginx/html/app`), `nginx.conf` (salin), `.gitlab-ci.yml` (job test: `npm ci`, `npm run lint`, `npm test`, `npm run build`; job image di branch `dev` memakai `$CI_REGISTRY_IMAGE`). Jalankan skrip → PASS.
- [ ] **Step 3:** README bahasa Indonesia: jalan lokal (port 5174, proxy gateway 8080), env, deploy di `/app`, struktur folder dan aturan layer, cara menjalankan `test:visual`.
- [ ] **Step 4: Penerimaan.** Jalankan berurutan, semua harus lolos: `npm run lint`, `npm test`, `npm run build`, `npm run perf:budget`, `npm run test:visual` (semua kasus), lalu smoke manual melawan gateway lokal (`cd ../gateway && docker compose up -d`): register, login, buat key, lihat usage, logout. Catat hasil di body commit.
- [ ] **Step 5:** Commit `Deploy, README, dan penerimaan akhir`.
