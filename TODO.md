# TODO

Gap yang diketahui saat setup awal. Tulis alasan dan syarat konkret, bukan "nanti diperbaiki".

## Setup

- [ ] **Branch `develop` belum ada di remote.** Alur di `CONTRIBUTING.md` mengandaikan `develop` sebagai
      tujuan PR fitur. Syarat: buat dari `main` setelah commit awal (`git switch -c develop && git push -u origin develop`).
- [ ] **Branch protection belum diatur** untuk `main`/`develop` (wajib PR, wajib CI hijau, wajib review
      CODEOWNERS). Hanya admin repo yang bisa mengaturnya di GitHub Settings → Branches.
- [ ] **CODEOWNERS baru berisi @Ryghas.** Tambahkan reviewer tim web setelah mereka menjadi collaborator.
- [ ] **`API_BASE_URL` backend belum diketahui.** Selama kosong, beranda menampilkan banner
      "Backend belum dikonfigurasi". Syarat: URL backend + path health dari tim backend.
- [ ] **Node lokal minimal 22.12.** Vitest 5 tidak mendukung Node 20; CI sudah memakai `.nvmrc` (22).

## Fondasi yang belum dibuat (sengaja, menunggu kebutuhan nyata)

- [ ] **Autentikasi & proteksi route (`proxy.ts`)** — menunggu keputusan apakah web memakai endpoint auth
      yang sama dengan `simasfin-app` atau SSO internal.
- [ ] **Design tokens & komponen UI dasar** (`components/ui`) — sebaiknya diturunkan dari `@simasfin/theme`
      mobile supaya warna/spacing identik. Butuh akses ke repo `simasfin-app`.
- [ ] **Database (Prisma + PostgreSQL)** — tidak dipasang karena web saat ini hanya mengonsumsi backend.
      Tambahkan hanya bila ada modul yang butuh penyimpanan sendiri.
- [ ] **E2E Playwright** memakai `data-testid` format `page_type_name` — belum ada alur pemakai untuk dites.
