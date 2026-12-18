# Modexa User Portal

Portal pengguna Modexa (Svelte 5 + Vite). Port dari prototype React di repo `dashboard`
(sumber kebenaran tampilan dan perilaku). Di produksi tersaji di `https://modexa.linkit360.ai/app/`.

## Jalan lokal

Butuh Node 22 dan gateway Modexa di `http://localhost:8080`.

```sh
(cd ../gateway && docker compose up -d)   # gateway lokal
npm ci
npm run dev                               # http://localhost:5174
```

Dev server berjalan di port **5174** (prototype React di 5173, jadi keduanya bisa jalan berdampingan).
Request `/api` dan `/v1` diteruskan (proxy) ke gateway `localhost:8080`, lihat `vite.config.ts`.

### Tanpa gateway (data mock)

```sh
npm run dev:mock                          # http://localhost:5174, API dijawab dari fixture
```

Login dengan password apa saja. Email berawalan `member` (misalnya `member@acme.test`) masuk sebagai
anggota, email lain masuk sebagai pemilik perusahaan (dengan menu Manajemen Perusahaan). Datanya diambil
dari fixture tes visual (`tests/visual/*Fixtures.ts`, digabung di `mock/fixtures.ts`). Perubahan data
(buat kunci, isi saldo, ubah nama) hanya pura-pura dan hilang saat server dimatikan. Build biasa
(`npm run build`) tidak membawa mock ini.

### Prototipe di Vercel (build mock)

```sh
npm run build:mock                        # dist/ statis, API dijawab di browser dari fixture yang sama
```

`https://modexa-user-dashboard.vercel.app/app/` dibangun dengan `build:mock` (lihat `vercel.json`): tidak
ada gateway, tidak ada request ke server asli. `mock/plugin.ts` (`mockBuild`) memuat
`mock/browser/install.ts` sebelum aplikasi. File itu mengganti `fetch` untuk `/api` dan `/v1`, lalu langsung
memasang sesi pemilik perusahaan demo (`owner@acme.test`), jadi pengunjung tidak perlu login atau daftar.
Setelah Keluar, login dan registrasi menerima data apa saja (email berawalan `member` = tampilan anggota).
Setiap push ke `main` di GitHub langsung di-deploy.

## Env

Dibaca Vite **saat build** (bukan saat container jalan). Salin `.env.example` ke `.env.local` kalau perlu.

| Variabel | Fungsi |
| --- | --- |
| `VITE_ADMIN_PANEL_URL` | Opsional. Tautan "Back to admin" untuk admin platform. Kosong = tautan disembunyikan. |
| `VITE_API_URL` | Opsional. Origin gateway untuk laporan web-vitals (`POST {VITE_API_URL}/api/v1/rum/vitals`). Kosong = origin yang sama. |

Jangan commit nilai rahasia. `.env.example` hanya berisi kunci kosong.

## Skrip

| Perintah | Isi |
| --- | --- |
| `npm run lint` | oxlint, aturan layer (dependency-cruiser), typecheck tes visual, config, dan mock |
| `npm test` | Vitest (unit dan komponen) |
| `npm run build` | svelte-check lalu build ke `dist/` dengan base `/app/` |
| `npm run perf:budget` | Ukuran chunk; gagal kalau JS first-load > 100 KB gzip (`BUDGET_KB`) |
| `npm run test:visual` | Paritas visual melawan prototype (lihat di bawah) |
| `npm run test:smoke` | Semua rute build produksi di Chromium, API di-mock |

`vite preview` biasa tidak jalan karena base `/app/` hanya dipakai saat build (sama dengan prototype).
Pakai `npx vite preview --base /app/` lalu buka `http://localhost:4173/app/`.

## Deploy di `/app`

Image dua tahap: `node:22-alpine` build, lalu `nginx:1.27-alpine` menyajikan `dist/` di
`/usr/share/nginx/html/app` dengan `nginx.conf`:

- `/app/assets/*` (nama ber-hash): `Cache-Control: public, max-age=31536000, immutable`.
- Ikon/logo: cache sebulan. `index.html`: `no-cache`, jadi deploy baru langsung terpakai.
- Semua rute SPA di bawah `/app/` jatuh ke `index.html`. `/app` dialihkan 301 ke `/app/`.
- `gzip_static` menyajikan file `.gz` yang dibuat saat build.

```sh
docker build \
  --build-arg VITE_ADMIN_PANEL_URL=https://admin.example/ \
  --build-arg VITE_API_URL= \
  -t modexa-user-portal .
docker run -d -p 8089:80 modexa-user-portal     # http://localhost:8089/app/
```

CI (`.gitlab-ci.yml`): job `test` (lint, test, build, perf:budget) dan `smoke` (semua rute build
produksi lewat `vite preview`) di setiap push; job `build` di branch `dev` membangun dan mendorong
image ke `$CI_REGISTRY_IMAGE`, dengan `VITE_ADMIN_PANEL_URL`/`VITE_API_URL` dari variabel CI/CD
lewat `--build-arg`.

### Cek deploy lokal

```sh
scripts/deep-link-check.sh --keep   # build image, jalankan di :8089, cek deep link, cache, redirect
npm run test:smoke                  # semua rute lewat nginx di :8089
docker rm -f portal-test
```

Tanpa `--keep` container langsung dihapus setelah cek.

## Struktur folder dan aturan layer

```
src/
  app/          bootstrap, App.svelte, routes.ts (setiap halaman di-lazy-load di sini saja)
  features/<x>/ satu folder per fitur: ui/, application/, domain/, data/, index.ts
  shared/       data (HTTP, cache, storage), domain, i18n, routing, theme, ui
tests/visual/   harness paritas visual dan smoke build
```

Aturan (dicek `npm run lint` lewat dependency-cruiser):

- `ui` tidak mengimpor `data/`.
- `domain` tidak mengimpor `svelte`, file `.svelte`, `fetch`, atau storage.
- `shared` tidak mengimpor `features`.
- Fitur lain hanya diakses lewat `features/<x>/index.ts`.
- Komponen `.svelte` tidak memanggil `fetch`/`localStorage` langsung.
- Halaman hanya diimpor sebagai `() => import(...)` dari `src/app/routes.ts`.
- CSS disalin byte-per-byte dari prototype dan diimpor di modul padanan, tanpa `<style>` scoped.
- Teks UI hanya lewat `t()` / `ui()` / `label()` / `feedback()` dari `shared/i18n`.

## Tes visual

Membandingkan setiap halaman dengan prototype React (markup `#root` dan screenshot). Butuh checkout
repo `dashboard` di sebelah repo ini (atau `PROTOTYPE_DIR`).

```sh
(cd ../dashboard && npm ci)          # sekali
npx playwright install chromium      # sekali
npm run test:visual                  # semua kasus
npm run test:visual -- -g login      # satu kasus
```

Tidak dijalankan di CI karena runner tidak punya checkout prototype. Detail: `tests/visual/README.md`.

Versi `@playwright/test` di `package.json` (dipin persis, 1.66.0) dan tag image CI `mcr.microsoft.com/playwright:v1.66.0-noble` di `.gitlab-ci.yml` harus selalu dinaikkan bersamaan.
