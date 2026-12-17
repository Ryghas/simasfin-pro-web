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

const SlikFacilitySchema = z.object({
  lemb: z.string(),
  jenis: z.string(),
  plafon: z.number(),
  baki: z.number(),
  kol: z.number(),
  dpd: z.number(),
  agunan: z.boolean(),
});
export type SlikFacility = z.infer<typeof SlikFacilitySchema>;

const SchemeSchema = z.object({
  dp: z.number(),
  tenor: z.number(),
  inst: z.number(),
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
 * di-slice (Dashboard, Pekerjaan Saya); field lain dari snapshot dibuang saat
 * parse dan ditambahkan per menu (workspace kasus, dst.).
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
  /** Posisi kasus sekarang dalam bahasa bisnis (mis. "CC Credit Ops Div Head"). */
  pos: z.string(),
  /** Paket program kredit (mis. "Program Mudah Cair"). */
  paket: z.string(),
  /** Pemakai (key) yang pernah memutus kasus ini → menu Sudah Diproses. */
  handled: z.record(z.string(), z.number()),
  /** CA yang pernah memegang kasus (key), ditampilkan saat kasus kembali ke antrian. */
  analyst: z.string().nullish(),
  /** Marketing (CMO / marketing showroom) yang memegang aplikasi. */
  cmo: z.string(),
  /** Surveyor pilihan; kosong = surveyor default dari pembagian cabang. */
  surveyor: z.string().optional(),
  /** Riwayat pengembalian; dipakai untuk status CA "RFU". */
  revs: z.array(
    z.object({
      from: z.string(),
      to: z.string(),
      kind: z.string(),
      by: z.string(),
      note: z.string(),
      at: z.number(),
    }),
  ),
  /** Penugasan terakhir (cara & waktu), ditampilkan di layar Assign ke CA. */
  asg: z
    .object({
      mode: HoldEntrySchema.shape.mode,
      by: z.string(),
      to: z.string(),
      at: z.number(),
      stage: StageSchema,
    })
    .nullish(),

  // ---- Workspace kasus (Ringkasan, risiko, alur persetujuan) ----
  nik: z.string(),
  cat: z.enum(['NEW CUSTOMER', 'REPEAT ORDER']),
  fin: z.enum(['Leaseback', 'Jual Beli']),
  dealer: z.string(),
  otr: z.number(),
  mrp: z.number(),
  dp: z.number(),
  tenor: z.number(),
  inst: z.number(),
  rate: z.number(),
  dsr: z.number(),
  proposed: SchemeSchema,
  proposal: SchemeSchema.extend({from: z.string()}).nullish(),
  appScore: z.number(),
  smfScore: z.number(),
  dob: z.string(),
  marital: z.string(),
  jobGrp: z.string(),
  bpkb: z.enum(['SENDIRI', 'ORANG LAIN']),
  bl: z.string(),
  veh: z.object({
    brand: z.string(),
    type: z.string(),
    sub: z.string(),
    y: z.number(),
  }),
  slik: z.array(SlikFacilitySchema),
  slikSp: z.array(SlikFacilitySchema).nullish(),
  rapindo: z.string(),
  rapOk: z.boolean().nullish(),
  /** Approval terakhir menurut skema awal (mis. "Dept Head"). */
  fin0: z.string().nullish(),
  /** Snapshot matriks kewenangan saat kasus masuk Credit Committee. */
  snap: z
    .object({
      mx: z.record(
        z.string(),
        z.record(z.string(), z.union([z.number(), z.literal('INF')])),
      ),
      dm: z.record(z.string(), z.string()),
    })
    .nullish(),
  notes: z.record(z.string(), z.string()),
  rejBy: z.string().nullish(),
  rfuFrom: StageSchema.nullish(),
  schemaNext: StageSchema.nullish(),
});
export type Case = z.infer<typeof CaseSchema>;
export type HoldEntry = z.infer<typeof HoldEntrySchema>;

export const CaseFileSchema = z.object({
  now: z.number(),
  cases: z.array(CaseSchema),
});
