import {z} from 'zod';

import {STAGE_KEYS} from './stages';

export const StageSchema = z.enum(STAGE_KEYS);

const TimelineEntrySchema = z.object({
  t: z.number(),
  step: z.string(),
  who: z.string(),
  res: z.string(),
  note: z.string(),
});

const HoldEntrySchema = z.object({
  at: z.number(),
  stage: StageSchema,
  to: z.string(),
  role: z.string(),
  mode: z.enum(['sys', 'auto', 'queue', 'pick', 'assign', 'return', 'point']),
  by: z.string().optional(),
  from: z.string().optional(),
});

const ReturnSchema = z.object({
  from: z.union([StageSchema, z.literal('RFU')]),
  to: z.string(),
  kind: z.string(),
  by: z.string(),
  note: z.string(),
  at: z.number(),
});

/**
 * Kontrak satu pengajuan. Baru berisi field yang dipakai layar yang sudah
 * di-slice; field lain dari snapshot dibuang saat parse dan ditambahkan
 * per menu (Worklist, workspace kasus, dst.).
 */
export const CaseSchema = z.object({
  id: z.string(),
  name: z.string(),
  created: z.number(),
  upd: z.number(),
  inAt: z.number(),
  endAt: z.number().nullish(),
  prod: z.enum(['Mobil', 'Motor']),
  prodType: z.string(),
  tx: z.string(),
  sub: z.enum(['SHOWROOM', 'CMO']),
  appCat: z.enum(['NORMAL', 'QUICK', 'INSTANT']).nullable().optional(),
  branch: z.string(),
  region: z.string(),
  stage: StageSchema,
  status: z.string(),
  owner: z.string().nullable(),
  ph: z.number(),
  dev: z.boolean(),
  caRec: z.string().nullable().optional(),
  ret: ReturnSchema.nullable(),
  retBM: z.object({at: z.number()}).nullable().optional(),
  rejAt: StageSchema.nullable().optional(),
  rejNote: z.string().nullable().optional(),
  banding: z.object({at: z.number()}).nullable().optional(),
  hold: z.array(HoldEntrySchema),
  tl: z.array(TimelineEntrySchema),
});
export type Case = z.infer<typeof CaseSchema>;

export const CaseFileSchema = z.object({
  now: z.number(),
  cases: z.array(CaseSchema),
});
