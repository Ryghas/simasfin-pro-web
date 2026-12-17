import type {Role} from '@/features/auth/schema';

/** Tahap alur pengajuan (setara status Pega), sama dengan prototipe. */
export const STAGE_KEYS = [
  'PRECHECK',
  'RISK',
  'SCORE',
  'DATA',
  'COO',
  'CA',
  'CASH',
  'KORWIL',
  'BM',
  'DEPT',
  'DIV',
  'GH',
  'STRAT',
  'DIR',
  'RFU',
  'SCHEMA',
  'HOLDRAP',
  'DISB',
  'DONE',
  'REJ',
  'CANCEL',
] as const;
export type StageKey = (typeof STAGE_KEYS)[number];

interface StageInfo {
  label: string;
  /** Label pendek (mis. "BM"), dipakai di penanda ↩. */
  short?: string;
  /** Peran manusia yang memutus di tahap ini. */
  role?: Role;
  /** Nama antrian (workbasket) bila belum ada pemegang. */
  workbasket?: string;
  /** Pemroses otomatis / pihak luar. */
  system?: string;
  end?: boolean;
}

export const STAGES: Record<StageKey, StageInfo> = {
  PRECHECK: {label: 'Precheck', system: 'Queue processor (AppScoringSLIK)'},
  RISK: {
    label: 'Risk Engine',
    system: 'Queue processor (ReturnResultRiskEngineQP)',
  },
  SCORE: {
    label: 'Predictive Scoring Check',
    system: 'Queue processor (PredictiveScoring)',
  },
  DATA: {label: 'Data Completion', system: 'SIMFAST (CMO)'},
  COO: {
    label: 'Check One Obligor',
    system: 'Queue processor (ContinueProcess)',
  },
  CA: {label: 'CA Staff', role: 'CA', workbasket: 'Antrian CA'},
  CASH: {
    label: 'CA Sec. Head',
    role: 'CASH',
    workbasket: 'Antrian CA Sec. Head',
  },
  KORWIL: {
    label: 'CC Korwil',
    short: 'Korwil',
    role: 'KORWIL',
    workbasket: 'Antrian CC Korwil',
  },
  BM: {
    label: 'CC Branch Manager',
    short: 'BM',
    role: 'BM',
    workbasket: 'Antrian CC BM',
  },
  DEPT: {
    label: 'CC Credit Ops Dept Head',
    short: 'Dept Head',
    role: 'DEPT',
    workbasket: 'Antrian CC Dept Head',
  },
  DIV: {
    label: 'CC Credit Ops Div Head',
    short: 'Div Head',
    role: 'DIV',
    workbasket: 'Antrian CC Div Head',
  },
  GH: {
    label: 'CC Credit Risk Mgt GH',
    short: 'Group Head',
    role: 'GH',
    workbasket: 'Antrian CC Group Head',
  },
  STRAT: {
    label: 'CC Strategic Mkt GH',
    short: 'Strategic Mkt GH',
    role: 'STRAT',
    workbasket: 'Antrian CC Strategic Mkt GH',
  },
  DIR: {
    label: 'CC Director',
    short: 'Director',
    role: 'DIR',
    workbasket: 'Antrian CC Director',
  },
  RFU: {label: 'Request For Update', system: 'SIMFAST (CMO)'},
  SCHEMA: {label: 'Konfirmasi Skema Baru', system: 'SIMFAST (nasabah)'},
  HOLDRAP: {label: 'Hold by Rapindo', system: 'Queue processor (CheckRapindo)'},
  DISB: {
    label: 'Disbursement',
    system: 'Queue processor (ReturnStatusSIMFAST)',
  },
  DONE: {label: 'Selesai', end: true},
  REJ: {label: 'Ditolak', end: true},
  CANCEL: {label: 'Dibatalkan', end: true},
};

/** Urutan tahap aktif di grafik "Pengajuan per tahap". */
export const ACTIVE_STAGE_ORDER: readonly StageKey[] = STAGE_KEYS.filter(
  (key) => !STAGES[key].end,
);

/** SLA bawaan per tahap (jam). Bisa diubah di Pengaturan › SLA per Tahap. */
export const DEFAULT_SLA_HOURS: Partial<Record<StageKey, number>> = {
  PRECHECK: 1,
  RISK: 1,
  SCORE: 1,
  DATA: 72,
  COO: 1,
  CA: 8,
  CASH: 4,
  KORWIL: 8,
  STRAT: 24,
  BM: 4,
  DEPT: 8,
  DIV: 8,
  GH: 24,
  DIR: 24,
  RFU: 48,
  SCHEMA: 48,
  HOLDRAP: 24,
  DISB: 2,
};

export const CREDIT_COMMITTEE: readonly StageKey[] = [
  'BM',
  'DEPT',
  'DIV',
  'GH',
  'DIR',
];

export const isCreditCommittee = (stage: StageKey) =>
  stage === 'KORWIL' || stage === 'STRAT' || CREDIT_COMMITTEE.includes(stage);

export const RETURN_LABEL: Record<string, string> = {
  RECHECK: 'Recheck CA',
  RECHECKBM: 'Recheck BM',
  RETURNSH: 'Return CA Sec. Head',
  RETBM: 'Cancel to BM (usul batal)',
  BACK: 'Dilanjutkan kembali oleh BM',
  DEVIASI: 'Return BM',
  DEVBACK: 'Tanggapan BM atas Return BM',
  SCHEMA_P: 'Nasabah minta revisi skema (P)',
  SCHEMATOBM: 'Usul skema ke BM',
  SCHEMASECHEAD: 'Usul skema ke CA Sec. Head',
  RFU: 'Request For Update ke CMO',
  RFU_DONE: 'Kembali dari CMO setelah RFU',
  POINTING: 'Pointing oleh Admin',
};

export const APPROVAL_CATEGORY_LABEL = {
  NORMAL: 'Normal Approval',
  QUICK: 'Quick Approval',
  INSTANT: 'Instant Approval',
} as const;
