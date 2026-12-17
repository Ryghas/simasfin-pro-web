# TODO

Gap yang diketahui saat setup awal. Tulis alasan dan syarat konkret, bukan "nanti diperbaiki".

## Setup

- [x] **Branch `develop` dibuat di remote** dan dijadikan branch default; `main` diganti nama menjadi
      `production`.
- [x] **Branch protection terpasang** (admin dikecualikan):
  - `develop`: wajib PR (0 approval), CI `quality` hijau + branch up to date, komentar review resolved.
  - `production`: CI `quality` hijau, tanpa wajib PR — diperbarui dengan fast-forward dari `develop`.
  - Keduanya: force push dan hapus branch diblokir.
- [ ] **Naikkan approval `develop` ke 1 + wajib review CODEOWNERS** setelah reviewer tim ditambahkan (saat ini
      CODEOWNERS hanya @Ryghas, dan GitHub tidak mengizinkan approve PR sendiri).
- [ ] **CODEOWNERS baru berisi @Ryghas.** Tambahkan reviewer tim web setelah mereka menjadi collaborator.
- [ ] **`API_BASE_URL` backend belum diketahui.** Selama kosong, halaman `/status` menampilkan banner
      "Backend belum dikonfigurasi". Syarat: URL backend + path health dari tim backend.
- [ ] **Node lokal minimal 22.12.** Vitest 5 tidak mendukung Node 20; CI sudah memakai `.nvmrc` (22).

## Fondasi yang belum dibuat (sengaja, menunggu kebutuhan nyata)

- [ ] **Login masih demo.** `proxy.ts` + sesi cookie bertanda tangan sudah ada, tapi akun berasal dari
      `features/auth/demo-users.ts` (fiktif, kata sandi `demo123`) dan hanya aktif bila `DEMO_AUTH=true`.
      Ganti dengan endpoint login backend setelah diputuskan: endpoint auth yang sama dengan `simasfin-app`
      atau SSO internal.
- [ ] **Design tokens** saat ini diport dari prototipe "SimasFin PRO Revamp" (`src/styles/simasfin.css`).
      Selaraskan dengan `@simasfin/theme` mobile bila tim desain meminta satu sumber token.
- [ ] **Database (Prisma + PostgreSQL)** — tidak dipasang karena web saat ini hanya mengonsumsi backend.
      Tambahkan hanya bila ada modul yang butuh penyimpanan sendiri.
- [ ] **E2E Playwright** memakai `data-testid` format `page_type_name` — belum ada alur pemakai untuk dites.

## Slicing UI dari prototipe "SimasFin PRO Revamp" (satu PR per menu)

Data di setiap layar masih data contoh sampai endpoint backend tersedia.

- [x] Fondasi: token desain, login, sidebar + topbar, dialog keluar.
- [x] Dashboard: tiga tingkat (CA; CA Sec. Head / BM / Korwil / Dept Head; manajemen), periode di URL.
      Angka dihitung di server dari `src/features/pengajuan/data/sample-cases.json` (snapshot prototipe, per
      20 Okt 2026 09.00 WIB) dan diuji sama dengan prototipe. Sisa:
  - [ ] Ganti `getCases()` ke endpoint backend; "saat ini" masih memakai `now` snapshot, bukan jam server.
  - [ ] Target KPI masih konstanta default (`KPI_TARGETS`), belum per orang dari Pengaturan › Target KPI.
  - [ ] Peringatan "CA sedang cuti" untuk CA Sec. Head menunggu data Cuti & Delegasi.
  - [ ] Link tile/peringatan ke `/laporan/*` masih 404 sampai PR Laporan masuk (`/pekerjaan/*` dan
        `/pengajuan/*` sudah ada).
- [x] Pekerjaan Saya: Worklist, Antrian (CA) / Assign ke CA (CA Sec. Head), Sudah Diproses, Reassign (BM/Korwil).
      Filter & paginasi di URL, aksi lewat server action, angka badge sidebar dari server. Sisa:
  - [ ] Aksi (ambil, assign, reassign) mengubah store demo di memori (`src/features/pengajuan/store.ts`):
        hilang saat server restart dan tidak dibagi antar-instance. Ganti ke endpoint backend.
  - [ ] Aksi belum tercatat di Audit Trail (prototipe memanggil `audit()`); menunggu menu Pengaturan › Audit Trail
        dan tabel log di backend.
  - [ ] Pilihan CA di dialog assign belum menyaring CA yang cuti; menunggu data Cuti & Delegasi.
  - [ ] Jadwal & task survey di Reassign Surveyor masih turunan dari nomor aplikasi (seperti prototipe), dan daftar
        marketing/surveyor masih konstanta. Perlu data dari SIMFAST / master cabang.
- [ ] Pengajuan (dicicil, workspace prototipe sangat besar):
  - [x] PR 1: Semua Pengajuan (tab berjalan/cair/ditolak, filter + rentang tanggal + paginasi di URL, cakupan BM
        per cabang / Korwil per wilayah) dan kerangka workspace `/pengajuan/<id>`: header, catatan posisi,
        ringkasan risiko, tab Ringkasan (RAC, aplikasi, skema, Rapindo) dan Application Progress (pemegang,
        notes per peran, timeline), kartu Alur persetujuan + Return Notes, tombol Ambil kasus (CA).
        Kasus di luar cakupan = 404 supaya nomor aplikasi cabang lain tidak bocor.
  - [ ] Tab Debitur, Pekerjaan, Analisa Keuangan, Account Statement, Jaminan & Dokumen, SLIK & Scoring, Survey,
        Deviasi.
  - [ ] Aksi keputusan di workspace (rekomendasi CA, approve/reject/kembalikan, RFU per field, form scoring,
        skema baru, banding) + badge "n ditandai RFU" di header.
  - [ ] Skor Customer di ringkasan risiko butuh form scoring (scoreCalc) dari tab SLIK & Scoring.
  - [ ] Tombol "Cetak PDF halaman ini" / "Unduh semua (Excel)" (hak `dl`) belum ada: di prototipe hanya simulasi,
        perlu endpoint ekspor di backend.
  - [ ] Riwayat repeat order / jaminan di Application Progress belum ada; data contoh belum memuat riwayat
        nasabah lama.
- [ ] Laporan: Pipeline & TAT, Ringkasan Status.
- [ ] Pengaturan: Matriks Kewenangan, SLA, Target KPI, Cuti & Delegasi, Pointing, Hak Akses, Log Email, Audit Trail.
- [ ] Topbar: pencarian global dan lonceng notifikasi SLA. Menunggu data pengajuan (PR Pengajuan / Pekerjaan Saya),
      karena tanpa data keduanya tidak punya isi.
- [ ] Logout otomatis setelah 15 menit tidak aktif + peringatan hitung mundur (ada di prototipe).
