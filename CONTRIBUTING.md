# Panduan Kontribusi

Aturan di bawah disamakan dengan `simasfin-app` (mobile) dan **ditegakkan otomatis** oleh git hooks
(husky) serta CI. Hook terpasang sendiri saat `pnpm install`.

| Hook         | Aksi                                                           |
| ------------ | -------------------------------------------------------------- |
| `pre-commit` | `lint-staged`: `eslint --fix` + `prettier --write` file staged |
| `commit-msg` | `commitlint`: validasi format pesan commit                     |
| `pre-push`   | Validasi nama branch                                           |

---

## Alur Branch

```
production ◄── develop ◄── feat/<deskripsi>
     ▲
     └──── hotfix/<deskripsi>
```

- `production` — kode yang siap/sudah rilis (pengganti `main`).
- `develop` — branch default; integrasi fitur, semua `feat/*` dan `fix/*` masuk ke sini lewat PR.
- `staging`, `development` — boleh dipakai untuk lingkungan deploy.

### Format nama branch

```
<type>/<deskripsi>
```

| Type        | Keterangan         |
| ----------- | ------------------ |
| `feat/`     | Fitur baru         |
| `fix/`      | Bug fix            |
| `docs/`     | Dokumentasi        |
| `refactor/` | Refactoring        |
| `test/`     | Menambah test      |
| `chore/`    | Pemeliharaan       |
| `release/`  | Persiapan rilis    |
| `hotfix/`   | Perbaikan mendesak |

Deskripsi: huruf kecil, angka, `-`, `_`, atau `.`.

```bash
feat/add-login-page        # ✅
fix/api-timeout-issue      # ✅
release/v1.2.0             # ✅
feature/add-login          # ❌ "feature" bukan type valid
feat/Add-Login             # ❌ harus huruf kecil
```

---

## Format Commit

[Conventional Commits](https://www.conventionalcommits.org/), divalidasi `commitlint`.

```
<type>(<scope opsional>): <deskripsi huruf kecil>
```

| Type       | Keterangan                    |
| ---------- | ----------------------------- |
| `feat`     | Fitur baru                    |
| `fix`      | Bug fix                       |
| `docs`     | Dokumentasi                   |
| `style`    | Formatting, tanpa ubah logika |
| `refactor` | Restrukturisasi kode          |
| `perf`     | Performa                      |
| `test`     | Test                          |
| `build`    | Build system / dependency     |
| `ci`       | Konfigurasi CI                |
| `chore`    | Pemeliharaan                  |
| `revert`   | Revert commit                 |

Aturan: type & subject huruf kecil, subject tidak kosong, header maksimal 100 karakter.

```bash
feat(auth): add login page with otp verification     # ✅
fix(order-form): show error when submit fails         # ✅
Feat: Add Login                                       # ❌ huruf besar
update stuff                                          # ❌ tanpa type
```

---

## Test ID Automation

Mengacu dokumen QA internal yang sama dengan aplikasi mobile: format **`page_type_name`**, dipasang
di atribut `data-testid`.

```tsx
import {buildTestId} from '@/lib/test-id';

<button data-testid={buildTestId('login', 'btn', 'submit')}>Masuk</button>; // login_btn_submit
<input data-testid={buildTestId('login', 'input', 'email')} />; // login_input_email
<p data-testid={buildTestId('login', 'label', 'error')}>…</p>; // login_lbl_error
```

- Huruf kecil, dipisah underscore; unik, deskriptif, stabil walau tampilan berubah.
- Tipe diketik ketat: typo seperti `'buton'` gagal di `tsc`, bukan saat suite QA jalan.
- Alias: `button` → `btn`, `checkbox` → `chk`, `label` → `lbl`.
- Elemen yang wajib punya ID: `input`, `select`, `checkbox`, `radio`, `form`, `button`, `link`,
  `table`, `row`, `cell`, `alert`, `validation_error`, `nav`, `tab`, `modal`, `label`, `icon`, `card`,
  `item`, `list`, `tooltip`, `image`, `title`, `footer`, `header`.

---

## Menambah Modul Baru

1. Buat `src/features/<modul>/schema.ts` — Zod schema untuk request & response; tipe via `z.infer`.
2. Buat `queries.ts` (diawali `import 'server-only'`) yang memanggil backend lewat
   `createApiClient(...).requestZod(Schema, {...})`.
3. Untuk mutasi, buat `actions.ts` dengan `'use server'`; validasi input dengan Zod, lalu
   `revalidateTag`/`revalidatePath`.
4. Rakit di `app/<route>/page.tsx` (ViewModel server). Komponen tampilan di `_components/`; naikkan ke
   `components/` hanya setelah dipakai layar kedua.
5. Layar interaktif (form, filter, CRUD) → ViewModel `use-<modul>.ts` tanpa JSX.
6. Tambahkan test Vitest di sebelah berkasnya (`*.test.ts(x)`).

Lihat `features/health` + `app/page.tsx` sebagai contoh referensi.

---

## Checklist Sebelum Membuka PR

- [ ] `pnpm lint && pnpm typecheck && pnpm test && pnpm build` lulus
- [ ] Alur dijalankan sebagai **persona pemakai sebenarnya**, bukan hanya admin; output terlihat di layar
- [ ] Semua nilai penting dari backend punya muara di UI
- [ ] Tidak ada `catch` yang menelan error tanpa pesan ke pemakai
- [ ] Elemen interaktif punya `data-testid` format `page_type_name`
- [ ] Tidak ada secret / `.env.local` yang ter-commit
- [ ] Gap yang belum dikerjakan ditulis di `TODO.md` dengan alasan konkret
- [ ] Screenshot/rekaman bukti dilampirkan di deskripsi PR
