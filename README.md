# Simasfin Pro Web

Aplikasi web Simasfin Pro berbasis **Next.js 16 (App Router)**, **React 19**, **TypeScript strict**, dan
**Tailwind CSS v4**. Standar engineering repo ini (konvensi commit, nama branch, ESLint, git hooks, test
ID automation, pola service ber-Zod, label severity code review) **diturunkan dari aplikasi mobile
`simasfin-app`** supaya tim web dan mobile bekerja dengan aturan yang sama.

---

## Daftar Isi

- [Quick Start](#quick-start)
- [Scripts](#scripts)
- [Environment Variables](#environment-variables)
- [Struktur Folder](#struktur-folder)
- [Arsitektur](#arsitektur)
- [Standar yang Diadopsi dari simasfin-app](#standar-yang-diadopsi-dari-simasfin-app)
- [Health Check](#health-check)
- [Kontribusi](#kontribusi)

---

## Quick Start

### Prasyarat

- Node.js **>= 22.12** (lihat `.nvmrc`; Vitest 5 tidak mendukung Node 20)
- pnpm **10.x** (`corepack enable`)

### Setup

```bash
pnpm install          # sekaligus memasang git hooks (husky) lewat script `prepare`
cp .env.example .env.local
pnpm dev              # http://localhost:3000
```

Untuk masuk selama endpoint login backend belum ada, isi `DEMO_AUTH=true` dan `SESSION_SECRET`
(minimal 32 karakter, mis. `openssl rand -base64 32`) di `.env.local`, lalu pilih salah satu akun demo
di halaman `/login` (semua fiktif, kata sandi `demo123`). Tanpa kedua nilai itu, login menampilkan pesan
"Login belum aktif".

Halaman `/status` (tanpa login) menampilkan status koneksi ke backend. Selama `API_BASE_URL` belum diisi,
halaman itu menampilkan banner kuning **"Backend belum dikonfigurasi"**, bukan data palsu.

---

## Scripts

| Script              | Fungsi                                                     |
| ------------------- | ---------------------------------------------------------- |
| `pnpm dev`          | Dev server                                                 |
| `pnpm build`        | Build produksi (`output: 'standalone'`)                    |
| `pnpm start`        | Menjalankan hasil build                                    |
| `pnpm lint`         | ESLint (flat config, aturan disamakan dengan simasfin-app) |
| `pnpm lint:fix`     | ESLint + auto-fix                                          |
| `pnpm format`       | Prettier write                                             |
| `pnpm format:check` | Prettier check (dipakai CI)                                |
| `pnpm typecheck`    | `next typegen` + `tsc --noEmit`                            |
| `pnpm test`         | Vitest (sekali jalan)                                      |
| `pnpm test:watch`   | Vitest mode watch                                          |

---

## Environment Variables

Semua env **server-only** (tanpa prefix `NEXT_PUBLIC_`) dan divalidasi Zod di `src/lib/env.ts`.

| Nama              | Wajib | Default   | Keterangan                                   |
| ----------------- | ----- | --------- | -------------------------------------------- |
| `API_BASE_URL`    | Ya    | —         | URL dasar backend, tanpa slash di akhir      |
| `API_HEALTH_PATH` | Tidak | `/health` | Endpoint health backend, relatif ke base URL |
| `API_TIMEOUT_MS`  | Tidak | `15000`   | Batas waktu request ke backend (milidetik)   |

`.env.local` tidak pernah di-commit (`.gitignore` menolak semua `.env*` kecuali `.env.example`).

---

## Struktur Folder

```
src/
├── app/                         # Route (App Router)
│   ├── layout.tsx               # Root layout, metadata, font
│   ├── page.tsx                 # Redirect ke /dashboard
│   ├── (auth)/login/            # Halaman masuk
│   ├── (app)/                   # Halaman setelah login: layout = sidebar + topbar
│   │   ├── _components/         # View kolokasi route (belum dipakai layar lain)
│   │   └── dashboard/ …         # Satu folder per menu
│   ├── status/                  # Status koneksi backend (publik)
│   ├── api/health/route.ts      # Health check untuk load balancer / uptime monitor
│   └── loading.tsx · error.tsx · not-found.tsx
├── proxy.ts                     # Redirect ke /login bila belum ada cookie sesi
├── styles/simasfin.css          # Token + kelas komponen dari prototipe desain
│
├── components/                  # View bersama — atomic design
│   ├── ui/                      # atoms: Button/ButtonLink, Pill, Input/Select, ikon.
│   │                            # Jangan tulis class btn/pill/inp/sel mentah di layar.
│   ├── molecules/
│   ├── organisms/
│   └── templates/
│
├── features/<modul>/            # MODEL + VIEWMODEL per modul
│   ├── schema.ts                # Kontrak Zod, tipe diturunkan via z.infer
│   ├── queries.ts               # Baca (server-only)
│   ├── actions.ts               # Tulis ('use server')
│   └── use-<modul>.ts           # ViewModel client, tanpa JSX (hanya layar interaktif)
│
├── lib/
│   ├── api/client.ts            # createApiClient — fetch + requestZod + X-Request-ID
│   ├── api/errors.ts            # ApiError + isRetryableError
│   ├── env.ts                   # Validasi env server
│   └── test-id.ts               # buildTestId (format page_type_name)
│
├── store/                       # Zustand — hanya state lintas layar
└── test/setup.ts                # Setup Vitest + Testing Library
```

---

## Arsitektur

**MVVM di atas App Router** — ViewModel terbelah dua karena App Router punya dua runtime:

| Lapisan          | Lokasi                                                               |
| ---------------- | -------------------------------------------------------------------- |
| Model            | `features/<modul>/schema.ts`, `queries.ts`, `actions.ts`             |
| ViewModel server | `app/**/page.tsx` — komposisi data awal                              |
| ViewModel client | `features/<modul>/use-<modul>.ts` — tanpa JSX                        |
| View             | `components/**`, `app/**/_components/**` — props masuk, event keluar |

Aturan inti:

1. View tidak memanggil `fetch`, API client, atau `queries.ts`.
2. Server Component secara default; `'use client'` sedalam mungkin di leaf.
3. Mutasi lewat Server Actions; setiap mutasi memanggil `revalidateTag`/`revalidatePath`.
4. Respons backend **selalu** divalidasi Zod lewat `requestZod`; kontrak dilanggar = `ApiError`
   `INVALID_RESPONSE`, bukan data setengah jadi ke UI.
5. Kegagalan wajib terlihat pemakai. Tidak ada `catch` yang menelan error diam-diam.

Contoh referensi lengkap ada di modul `features/health` + `app/status/page.tsx`.

> Repo ini **belum** memakai database. Jika modul butuh penyimpanan sendiri, gunakan Prisma +
> PostgreSQL (lihat `TODO.md`).

---

## Standar yang Diadopsi dari simasfin-app

| Area               | simasfin-app (mobile)                        | simasfin-pro-web                                    |
| ------------------ | -------------------------------------------- | --------------------------------------------------- |
| Commit message     | Conventional Commits + commitlint            | Sama persis (`commitlint.config.mjs`)               |
| Nama branch        | `<type>/<deskripsi>` dicek `pre-push`        | Sama, + `develop`/`production` dikecualikan         |
| Git hooks          | husky: pre-commit, commit-msg, pre-push      | Sama                                                |
| Lint staged files  | `eslint --fix` + `prettier --write`          | Sama (`.lintstagedrc.json`)                         |
| ESLint rules       | ES6+, hooks, `consistent-type-imports`       | Sama + preset Next.js, `no-explicit-any` = error    |
| Prettier           | `bracketSpacing: true`, `trailingComma: es5` | **Berbeda**: gaya web `{foo}`, `trailingComma: all` |
| Test ID automation | `testID` format `page_type_name`             | `data-testid` format sama, via `buildTestId`        |
| API layer          | Service + `requestZod` (axios)               | `createApiClient` + `requestZod` (fetch)            |
| Error API          | `ApiError` + `isRetryableError`              | Sama                                                |
| Code review        | Label 🔴🟠🟡🔵✅ di `CODE_REVIEW.md`         | Sama (`docs/code-review.md`)                        |
| VS Code            | format on save + ESLint fix                  | Sama (`.vscode/`)                                   |
| CODEOWNERS         | Ada                                          | Ada (`.github/CODEOWNERS`)                          |
| CI                 | Build per platform                           | Lint, format, typecheck, test, build, commitlint PR |

---

## Health Check

```bash
curl http://localhost:3000/api/health
```

```json
{
  "status": "ok",
  "service": "simasfin-pro-web",
  "timestamp": "2026-12-16T07:00:00.000Z",
  "backend": {
    "state": "unconfigured",
    "issues": ["API_BASE_URL belum diisi di .env.local"]
  }
}
```

`status` mencerminkan proses web; kondisi backend dilaporkan terpisah di `backend.state`
(`up` / `down` / `unconfigured`).

---

## Kontribusi

Baca [`CONTRIBUTING.md`](CONTRIBUTING.md) untuk alur branch, format commit, test ID, dan checklist PR,
serta [`docs/code-review.md`](docs/code-review.md) untuk label severity saat review.
