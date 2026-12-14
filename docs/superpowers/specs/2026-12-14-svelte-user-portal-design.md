# Desain: Portal User Modexa AI di Vite + Svelte 5 + TypeScript

Tanggal: 2026-12-14
Repo: `modexa-fe-web-user-dashboard`
Sumber kebenaran perilaku dan tampilan: repo `dashboard` (prototype React) commit `14b38d0` (branch `main`).

## 1. Intent dan alasan

Repo `dashboard` adalah prototype React yang nantinya dihapus. Modexa AI pindah ke arsitektur baru yang memisahkan frontend user (`modexa-fe-web-user-dashboard`) dan admin (`modexa-fe-web-admin-panel`). Repo ini adalah versi final portal user: bagian `/me/*` beserta login dan register dari prototype, ditulis ulang dengan Vite + Svelte 5 + TypeScript, tampilannya sama persis, dan disusun dengan clean architecture yang umum di Svelte.

## 2. Goals

1. **Paritas rute.** Rute berikut ada dengan URL yang sama (di bawah base `/app/` saat build produksi):
   `/login`, `/register`, `/me`, `/me/usage`, `/me/logs`, `/me/models`, `/me/billing`, `/me/keys`, `/me/guides`, `/me/smart-routing`, `/me/chat`, `/me/profile`, `/me/company`, `/me/prompts`, `/me/skills`.
2. **Paritas tampilan.** Untuk data yang sama, setiap rute tidak bisa dibedakan secara visual dari prototype: struktur elemen dan nama class sama, CSS sama, aset sama, teks ID/EN sama, tema terang/gelap, sidebar collapse, dan layar sempit (menu mobile).
3. **Paritas perilaku.** Semua perilaku yang terlihat user ikut dipindah, termasuk:
   - "Ingat saya": token di `localStorage` kalau dicentang, di `sessionStorage` kalau tidak (key `ai_gateway_token`).
   - Login/logout di tab lain memuat ulang shell (event `storage`).
   - Redirect ke `/login` kalau tidak ada token. Token kedaluwarsa baru gagal di panggilan API pertama, sama seperti prototype.
   - Menu Smart Routing disembunyikan kecuali `GET /api/v1/me/config` melaporkan modulnya aktif.
   - Pemilik perusahaan: menu "API keys" disembunyikan dan "Company Management" (`/me/company`) muncul.
   - Query param yang dipakai halaman (tab di usage, smart routing, company) dan hash `#verify=` / `?token=` di register.
   - Bahasa dan tema tersimpan di `localStorage` dengan key yang sama (`ai_gateway_theme` dan `ai_gateway_lang`), jadi preferensi user tidak hilang saat pindah dari prototype (berlaku kalau portal ini menggantikan prototype di origin yang sama, lihat bagian 9).
   - Setiap halaman jadi chunk terpisah yang dimuat saat rutenya pertama dibuka. Login, register, dan shell ada di bundle awal.
   - Pelaporan web-vitals setelah halaman idle, ke `POST /api/v1/rum/vitals` dengan `app: "dashboard"`. Keputusan saya: nilai `app` tetap `"dashboard"` karena gateway hanya menerima `dashboard` dan `landing` (`internal/httpapi/rum.go`), dan goal 4 melarang perubahan backend. Memisahkan metrik user dan admin (nilai `app` baru) dicatat sebagai pekerjaan lanjutan di gateway.
4. **Kontrak backend sama.** Endpoint `/api/v1/auth/*`, `/api/v1/me/*`, `/api/v1/org/*`, dan endpoint lain yang dipakai halaman user di prototype, dengan envelope `{"data","error"}` yang sama. Tidak ada perubahan di gateway.
5. **Clean architecture** seperti di bagian 6, dengan aturan dependensi yang dicek otomatis.

## 3. Non-goals

- Halaman admin (observability, providers, model catalog, budgets, users, organizations, MCP gateway, prompt/skills repository versi admin, dan seterusnya). Itu bagian `modexa-fe-web-admin-panel`.
- Perubahan backend, desain ulang tampilan, atau fitur baru.
- Pindah dari token di `localStorage` ke cookie httpOnly. Tetap seperti prototype, sudah tercatat sebagai hardening tahap berikutnya.
- Menghapus repo prototype React. Itu langkah terpisah setelah portal ini dipakai.
- SSR atau SvelteKit (sudah diputuskan, lihat bagian 5).

## 4. Anti-goals (gagal walau secara teknis jalan)

- Ada perbedaan visual yang terlihat di rute mana pun dibanding prototype.
- Ada rute, teks, atau data yang dikarang dan tidak ada di prototype.
- Komponen UI memanggil `fetch` atau `localStorage` langsung, melewati layer data.
- Pola React disalin mentah (rantai `$effect` yang meniru `useEffect` untuk data turunan). Kode harus idiomatis Svelte 5: `$derived` untuk nilai turunan, `$effect` hanya untuk side effect ke luar.
- CSS diubah jadi `<style>` scoped Svelte sehingga cascade berbeda dari prototype.

## 5. Approaches

### 5.1 Routing (diputuskan user)

| Opsi | Ringkasan | Status |
|---|---|---|
| A. Vite + Svelte + library router | Sesuai permintaan awal, SPA murni | **Dipilih user** |
| B. SvelteKit mode SPA (`adapter-static`, `ssr = false`) | Routing berbasis folder, guard di layout, base path resmi | Ditolak user, tetap ingin Vite + Svelte tanpa SvelteKit |

**Library router (keputusan saya):** `sv-router` 0.20.x. Alasan: dibuat khusus Svelte 5 (runes), mode history (URL tetap `/app/me/keys`, bukan `/#/me/keys`), mendukung base path, lazy loading per rute, nested layout, hook untuk guard, search params reaktif, ukuran sekitar 5 kB, dan rilis terakhir November 2026.
Yang ditolak: `svelte-spa-router` (berbasis hash, URL berubah), `svelte-routing` (tidak diperbarui sejak 2024, belum runes), `@dvcol/svelte-simple-router` (rilis terakhir Mei 2025).
Risiko: masih versi 0.x. Mitigasi: semua pemakaian router dibungkus di `src/shared/routing/` (navigate, link, search params, guard), jadi kalau library harus diganti, perubahannya hanya di satu folder.

### 5.2 State management (keputusan saya, sudah direkomendasikan ke user tanpa keberatan)

| Opsi | Trade-off | Status |
|---|---|---|
| 1. Runes + state bersama di `.svelte.ts` + TanStack Query untuk data API | Cache, dedupe request, stale-while-revalidate, dan invalidasi sudah tersedia | **Dipilih** |
| 2. Runes saja, cache `api.ts` prototype dipindah apa adanya | Dependensi lebih sedikit, tapi cache dirawat sendiri | Ditolak |
| 3. Svelte stores klasik (`writable`) | Masih didukung, tapi cara lama di Svelte 5 | Ditolak |

Pembagian:
- **State lokal komponen** (form, modal terbuka, input): `$state` / `$derived` di komponen.
- **State global klien** (session/token, tema, bahasa, sidebar collapse): class atau objek ber-runes di file `.svelte.ts`, satu per concern, dengan adapter storage di layer infrastructure.
- **State server** (profile, config, usage, keys, billing, dan seterusnya): `@tanstack/svelte-query` v6. Semantik cache disamakan dengan prototype: data bersama (path yang cocok dengan `SHARED_PATHS`: `/api/v1/me/{config,profile,models,billing,summary,smart-routing}`) dipakai ulang selama 15 detik (`SHARED_TTL_MS`), request yang sama digabung, dan **setiap mutasi, berhasil maupun gagal, menandai semua query basi** (sama seperti `resetApiCache()` di blok `finally` prototype). Query yang sedang tampil tidak di-refetch otomatis; data baru diambil saat halaman memanggil reload atau saat query dipasang ulang, sama seperti prototype. Ganti token (login/logout) mengosongkan seluruh cache.

## 6. Arsitektur

Clean architecture per fitur. Aturan dependensi: `ui → application → domain`, dan `data` mengimplementasikan akses ke luar (HTTP, storage) untuk `application`. `domain` tidak mengimpor Svelte, `fetch`, atau storage.

```
src/
  app/                 bootstrap: main.ts, App.svelte, definisi rute, QueryClient, import CSS global
  shared/
    domain/            helper murni: format angka/tanggal, parseTags, usageRange, invoice, jwt payload
    data/              ApiClient (fetch + envelope + ApiError + abort), adapter storage (token, tema, bahasa)
    i18n/              messages.ts, i18n.ts, uiLocale.ts (disalin), state bahasa .svelte.ts, helper t/ui/label/feedback
    theme/             state tema .svelte.ts (atribut data-theme diterapkan sebelum paint pertama)
    routing/           pembungkus sv-router: navigate, link, search params, guard auth
    ui/                Icon, Modal, Select, Pagination, SearchMultiSelect, SegmentedTabs, Skeleton,
                       LocalizedForm, SourceLine, AuthControls, SocialAuthButtons + CSS-nya
  features/
    auth/              login, register, register perusahaan, aktivasi, verifikasi
    shell/             AppLayout (sidebar, topbar, menu mobile), konfigurasi navigasi user
    dashboard/         /me (AccountSummary, BalanceBits)
    usage/             /me/usage dan /me/logs (UsageTabs, UsageBits, LogsTab)
    models/            /me/models
    billing/           /me/billing (BillingView, OwnerBillingPage)
    keys/              /me/keys (SmartKeyBits dipakai ulang oleh company)
    guides/            /me/guides
    smart-routing/     /me/smart-routing
    playground/        /me/chat
    profile/           /me/profile
    company/           /me/company (Hierarchy, OrgKeys, CompanyKeysTab, CompanyBillingTab)
    library/           /me/prompts dan /me/skills (satu halaman library, dua konfigurasi)
```

Isi setiap folder fitur:
- `domain/`: tipe (diambil dari `lib/me.ts`, `lib/org.ts`, `lib/smart.ts`, dan lain-lain) dan logika murni.
- `data/`: fungsi repository yang memanggil `ApiClient` (misalnya `listKeys`, `createKey`, `revokeKey`).
- `application/`: query/mutation TanStack dan state `.svelte.ts` milik fitur.
- `ui/`: komponen `.svelte` dan halaman.
- `index.ts`: API publik fitur. Fitur lain hanya boleh mengimpor lewat `index.ts` (contoh: `company` memakai `BillingView` dari `billing` dan `SmartKeyBits` dari `keys`).

Aturan dependensi (ui tidak mengimpor `data/` langsung, `domain/` tidak mengimpor Svelte/HTTP, tidak ada impor lintas fitur selain lewat `index.ts`) dicek otomatis oleh `dependency-cruiser` di `npm run lint`.

## 7. Paritas tampilan: cara kerja

- **CSS disalin apa adanya** dan diimpor sebagai CSS global (bukan `<style>` scoped), dengan urutan impor yang menghasilkan cascade sama. CSS yang dibawa: semua file yang dimuat oleh halaman user, shell, auth, dan komponen di prototype: `index.css`, `App.css`, `AppLayout.css`, `LoginPage.css`, `user.css`, `usage.css`, `org.css`, `hierarchy.css`, `billing.css`, `library.css`, `smart.css`, `HomePage.css`, `admin.css` (selector yang dipakai halaman user), serta CSS komponen (`Pagination`, `SearchMultiSelect`, `SegmentedTabs`, `Select`, `Skeleton`).
- **Markup sama:** setiap komponen Svelte menghasilkan pohon elemen, class, atribut `data-*`, dan atribut ARIA yang sama dengan komponen React padanannya.
- **Select:** prototype memakai `@radix-ui/react-select`, dan `Select.css` bergantung pada atribut Radix (`data-state="open"`, `data-highlighted`, `data-placeholder`, `data-disabled`, `data-current`). Versi Svelte harus mengeluarkan atribut dan class yang sama dan mempertahankan perilaku keyboard serta posisi popup, supaya `Select.css` jalan tanpa diubah.
- **Aset:** `public/` (favicon, apple-touch-icon, modexa-mark) dan `src/assets/` (logo terang, logo gelap, mark) disalin.
- **i18n:** `messages.ts`, `i18n.ts`, dan `uiLocale.ts` disalin, hanya hook React-nya yang diganti state runes.

## 8. Build, deploy, dan tooling

- Svelte 5.61.x, Vite 8.x, TypeScript ~6.0 (sama dengan prototype), `@sveltejs/vite-plugin-svelte`, `svelte-check`.
- `vite.config.ts`: `base` jadi `/app/` saat `build` dan `/` saat `dev`. Proxy dev `/api` dan `/v1` ke `http://localhost:8080`, sama dengan prototype. Kompresi gzip (`vite-plugin-compression2`) dan manual chunk vendor seperti prototype.
- Router diberi base dari `import.meta.env.BASE_URL`.
- `Dockerfile` (`node:22-alpine` → `nginx:1.27-alpine`), `nginx.conf` (layanan di `/app/`, cache aset), `.gitlab-ci.yml` (job test: `npm ci`, lint, test, build; job image di branch `dev`, memakai `$CI_REGISTRY_IMAGE`), `scripts/perf-budget.mjs`: disalin dan disesuaikan dari prototype.
- Skrip npm: `dev`, `build` (`svelte-check` + `vite build`), `lint` (oxlint + dependency-cruiser), `test` (Vitest), `test:visual` (Playwright), `preview`, `perf:budget`.
- Ukuran file di bawah 500 baris (aturan `CLAUDE.md` workspace).
- `README.md` berbahasa Indonesia dengan gaya sama seperti repo lain (cara jalan lokal, deploy, struktur).

## 9. Admin platform yang login di portal ini

Di prototype, admin platform (token tanpa `customer_id`) diarahkan ke CMS di `/`, dan ada tautan "Back to admin" / "Open user dashboard (preview)" di footer sidebar. Halaman admin tidak ada di repo ini. Keputusan saya:
- Variabel env `VITE_ADMIN_PANEL_URL` (opsional): URL admin panel untuk tautan "Back to admin" di footer sidebar.
- Kalau kosong, admin tetap di `/me` (mode pratinjau, sama seperti prototype saat membuka `/me`) dan tautan "Back to admin" disembunyikan.
- Redirect setelah login: semua akun ke `/me`. Guard rute hanya mengecek ada tidaknya token.
- Fixture tes visual untuk profil admin platform cukup mencakup shell `/me` dengan tautan "Back to admin" tampil dan tersembunyi.
- `/` dan rute yang tidak dikenal diarahkan ke `/me` (atau `/login` kalau belum login).

**Hosting (diputuskan user):** portal ini menggantikan prototype di origin yang sama (`modexa.linkit360.ai/app`), sehingga token, tema, dan bahasa user lama tetap terbaca. **Admin panel berada di domain terpisah.** Akibatnya (keputusan saya, menyesuaikan pilihan itu):
- Tidak ada serah-terima token antar domain. Token di URL bocor ke riwayat browser, dan pertukaran kode sekali pakai butuh endpoint gateway baru (melanggar goal 4).
- Karena itu admin platform yang login di portal ini **tidak** diarahkan otomatis setelah login (itu memaksa login dua kali berturut-turut). Admin tetap di `/me` (pratinjau, sama seperti prototype), dan tautan "Back to admin" di footer sidebar membuka `VITE_ADMIN_PANEL_URL`, tempat admin login sendiri. Kalau env kosong, tautan disembunyikan.
- Logout di portal tidak me-logout admin panel, begitu juga sebaliknya. Tema dan bahasa tidak terbagi dengan admin panel.
- Event `storage` lintas tab hanya berlaku di antara tab portal ini.

## 10. Verifikasi

1. **Unit test (Vitest):** `shared/domain`, `domain/` setiap fitur, `ApiClient` (envelope, error, abort), adapter storage (localStorage vs sessionStorage, storage yang diblokir), dan semantik cache/invalidasi di layer application. Ditulis lebih dulu daripada implementasinya (TDD).
2. **Paritas visual (Playwright), kriteria penerimaan utama:**
   - Prototype React (dev server port 5173) dan portal Svelte (port 5174) dijalankan berdampingan.
   - Semua request `/api/**` di kedua app dicegat Playwright dan dijawab dari fixture JSON yang **sama** (profile pengguna biasa, pemilik perusahaan, dan admin platform, plus config, usage, logs, models, billing, keys, smart routing, company, library). Fixture dibuat dari tipe di prototype atau direkam dari gateway lokal.
   - Screenshot setiap rute di lebar 1440 dan 390, tema terang dan gelap, bahasa ID dan EN, ditambah state penting (modal buat key terbuka, Select terbuka, state kosong, state error API, sidebar collapse).
   - Selisih piksel per screenshot maksimal 0,1%. Area yang berubah sendiri (jam, waktu relatif) di-mask.
3. **Smoke end-to-end:** sekali jalan melawan gateway lokal sungguhan (`gateway/docker-compose.yml`): register, login, buat key, lihat usage, logout.
4. **Statis:** `svelte-check` 0 error, oxlint 0 error, dependency-cruiser 0 pelanggaran, `npm run build` sukses, `perf:budget` lolos dengan budget sama seperti prototype.

## 11. Yang diserahkan ke builder

- Cara memetakan setiap hook React (`useMe`, `usePagination`, `useDebouncedValue`, `useTranslation`, `useTheme`) ke runes atau query TanStack, selama perilakunya sama.
- Desain query key TanStack dan nilai `staleTime` per query, selama hasilnya setara dengan cache prototype.
- Implementasi Select: Bits UI atau buatan sendiri, selama syarat di bagian 7 terpenuhi.
- Cara pasti memakai API `sv-router` (rute berbasis kode atau file) di dalam pembungkus `shared/routing`.
- Cara membuat fixture untuk tes visual.
- Urutan pengerjaan fitur.
