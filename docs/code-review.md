# Panduan Code Review

Format dan label severity mengikuti `CODE_REVIEW.md` di `simasfin-app`, supaya reviewer web dan
mobile berbicara dengan bahasa yang sama.

## Label Severity

| Label      | Arti                                                                     |
| ---------- | ------------------------------------------------------------------------ |
| 🔴 BLOCKER | Wajib difix sebelum merge. Bug, runtime crash, data palsu di production. |
| 🟠 MAJOR   | Sebaiknya difix di PR ini. Masalah arsitektur, celah UX signifikan.      |
| 🟡 MINOR   | Boleh difix nanti. Keterbacaan, penamaan, gaya.                          |
| 🔵 NIT     | Opsional. Preferensi pribadi.                                            |
| ✅ PRAISE  | Hal baik yang layak diapresiasi.                                         |

## Format Laporan Review

```markdown
# Code Review — Branch: <branch>

> **Tanggal:** YYYY-MM-DD
> **Branch:** `<sumber>` ← `<tujuan>`
> **Scope:** feat/<a>, fix/<b>

## Ringkasan Eksekutif

<2–4 kalimat: apa yang direview, kualitas umum, jumlah blocker.>

## 🔴 BLOCKER — Harus Difix Sebelum Merge

### 1. <Judul singkat masalah>

**File:** `src/path/to/file.ts:42`

<Penjelasan, potongan kode, dampak nyata, usulan perbaikan.>

## 🟠 MAJOR — Sebaiknya Difix di PR Ini

## 🟡 MINOR

## 🔵 NIT

## ✅ PRAISE
```

## Yang Selalu Dicek (pola blocker yang pernah terjadi di simasfin-app)

- **Signature dipanggil tidak sesuai** — fungsi/hook dengan parameter wajib dipanggil dengan argumen
  kurang. `tsc` strict harus lulus; jangan dibungkam dengan `!` atau `as`.
- **Data placeholder/hardcoded** yang akan tampil di production.
- **Field API salah dipetakan** — cek schema Zod terhadap respons nyata, bukan asumsi.
- **Tombol tanpa aksi** — CTA yang terlihat tapi tidak melakukan apa-apa.
- **Kegagalan ditelan diam-diam** — `catch` tanpa pesan ke pemakai, alur tetap lanjut tanpa data wajib.
- **Tidak ada state loading/kosong/error** di layar yang mengambil data.
- **`useEffect` untuk sinkronisasi UI** yang bisa diturunkan dari state/props (anti-pattern).

## Khusus Next.js

- `'use client'` hanya di leaf; tidak ada `useEffect` untuk data fetching awal.
- Komponen View tidak memanggil `fetch`, API client, atau `queries.ts`.
- Env server-only tidak memakai prefix `NEXT_PUBLIC_`.
- Mutasi memanggil `revalidateTag`/`revalidatePath`.
- `next/link`, `next/image`, `next/font` — bukan `<a>`, `<img>`, `<link>` font.
- Data per-request dibungkus `<Suspense>` (Cache Components aktif).
