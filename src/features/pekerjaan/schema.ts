import {z} from 'zod';

const CaseId = z.string().regex(/^L-\d+$/, 'Nomor aplikasi tidak valid.');

export const TakeCaseSchema = z.object({id: CaseId});

export const AssignCasesSchema = z.object({
  ids: z.array(CaseId).min(1, 'Pilih minimal satu aplikasi.').max(200),
  to: z.string().min(1, 'Pilih CA tujuan.'),
});
export type AssignCasesInput = z.infer<typeof AssignCasesSchema>;

export const ReassignSchema = z.object({
  id: CaseId,
  kind: z.enum(['marketing', 'surveyor']),
  to: z.string().min(1, 'Pilih pengganti.'),
  note: z
    .string()
    .trim()
    .min(1, 'Tulis alasan pemindahan.')
    .max(300, 'Alasan maksimal 300 karakter.'),
});
export type ReassignInput = z.infer<typeof ReassignSchema>;

/** Hasil aksi: pesan sukses untuk toast, atau error yang wajib ditampilkan. */
export type ActionResult =
  {ok: true; message: string} | {ok: false; error: string};
