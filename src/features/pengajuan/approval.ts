import {formatPercent} from '@/lib/format';

import type {Case, SlikFacility} from './schema';
import {STAGES, type StageKey} from './stages';

/**
 * Aturan kelayakan (RAC), scoring, dan jenjang persetujuan dari prototipe.
 * Fungsi murni; dipakai workspace kasus untuk ringkasan risiko dan alur.
 */

const BRANCH_CLASS: Record<string, 'A' | 'B' | 'C'> = {
  '2 - BANDUNG': 'A',
  '8 - JAKARTA (CEMPAKA MAS)': 'A',
  '23 - JAKARTA (BSD)': 'B',
  '31 - SURABAYA': 'B',
  '443 - AMBON': 'C',
  '265 - KENDARI': 'C',
};

const RAC_CLASS = {
  A: {dpCar: 0.15, dpMotor: 0.15, dsr: 0.45},
  B: {dpCar: 0.2, dpMotor: 0.15, dsr: 0.4},
  C: {dpCar: 0.25, dpMotor: 0.2, dsr: 0.35},
} as const;

export const RAPINDO_OK = 'BPKB Tidak Aktif Pada Pinjaman Lain';
export const RAPINDO_ACTIVE = 'BPKB Aktif Pada Pinjaman Lain';
export const RAPINDO_NOT_FOUND = 'BPKB Tidak Ditemukan Sistem Rapindo';

/** Tanggal acuan data contoh (20 Okt 2026 09.00 WIB) untuk usia debitur. */
const REFERENCE_DATE = new Date('2026-10-20T09:00:00+07:00');
const REFERENCE_YEAR = 2026;

export const branchClass = (c: Case) => BRANCH_CLASS[c.branch] ?? 'B';
const isSelfEmployed = (c: Case) => ['C', 'D'].includes(c.jobGrp);
const isCar = (c: Case) => c.prod === 'Mobil';

export function ageAt(dob: string, at: Date = REFERENCE_DATE) {
  const birth = new Date(`${dob}T00:00:00+07:00`);
  let age = at.getFullYear() - birth.getFullYear();
  const birthday = new Date(
    at.getFullYear(),
    birth.getMonth(),
    birth.getDate(),
  );
  if (at < birthday) {
    age -= 1;
  }
  return age;
}

const pct = formatPercent;

export type RacState = 'ok' | 'warn' | 'bad';
export interface RacItem {
  name: string;
  value: string;
  state: RacState;
  rule: string;
}

const badSlik = (list: SlikFacility[]) =>
  list.find(
    (f) =>
      ((f.kol === 2 || f.dpd > 30) && f.baki > 5e6) ||
      (f.kol > 2 && (f.baki > 5e6 || f.agunan)),
  );

/** Risk Acceptance Criteria per kasus. */
export function racItems(c: Case): RacItem[] {
  const car = isCar(c);
  const cls = branchClass(c);
  const rc = RAC_CLASS[cls];
  const age = ageAt(c.dob);
  const ageEnd = age + Math.ceil(c.tenor / 12);
  const vehicleEnd = REFERENCE_YEAR - c.veh.y + Math.ceil(c.tenor / 12);
  const dpRatio = c.dp / c.otr;
  const ltv = c.ph / c.otr;
  const ltvMax = car ? 0.75 : 0.85;
  const dpMin = car ? rc.dpCar : rc.dpMotor;
  const ageState: RacState =
    age < 18 ||
    (age <= 21 && c.marital !== 'Kawin') ||
    (age > 60 && ageEnd > 65)
      ? 'bad'
      : 'ok';
  const slik = badSlik(c.slik);
  const slikSpouse = c.slikSp ? badSlik(c.slikSp) : undefined;
  const items: RacItem[] = [
    {
      name: 'Down Payment',
      value: pct(dpRatio),
      state: dpRatio >= dpMin - 1e-9 ? 'ok' : 'bad',
      rule: `min. ${pct(dpMin)} (cabang kelas ${cls})`,
    },
    {
      name: 'DSR',
      value: pct(c.dsr),
      state:
        c.dsr <= rc.dsr + 1e-9 ? 'ok' : c.dsr <= rc.dsr + 0.1 ? 'warn' : 'bad',
      rule: `maks. ${pct(rc.dsr)} (cabang kelas ${cls})`,
    },
    {
      name: 'Ratio LTV',
      value: pct(ltv),
      state: ltv <= ltvMax + 1e-9 ? 'ok' : 'warn',
      rule: `maks. ${ltvMax * 100}%`,
    },
    {
      name: 'Tenor',
      value: `${c.tenor} bulan`,
      state: c.tenor <= (car ? 60 : 36) ? 'ok' : 'bad',
      rule: `maks. ${car ? 60 : 36} bulan`,
    },
    {
      name: 'Usia debitur',
      value: `${age} th, lunas ${ageEnd} th`,
      state: ageState,
      rule: '18–21 wajib kawin; di atas 60 maks. 65 saat lunas',
    },
    {
      name: 'Tahun Jaminan saat lunas',
      value: `${vehicleEnd} tahun`,
      state: vehicleEnd <= (car ? 15 : 10) ? 'ok' : 'bad',
      rule: `maks. ${car ? 15 : 10} tahun`,
    },
    {
      name: 'Pekerjaan Debitur',
      value: `Kelompok ${c.jobGrp}`,
      state: c.jobGrp !== 'F' ? 'ok' : 'bad',
      rule: 'bukan Kelompok F',
    },
    {
      name: 'SLIK per fasilitas',
      value: slik ? `${slik.lemb}: kol ${slik.kol}, DPD ${slik.dpd}` : 'Sesuai',
      state: slik ? 'bad' : 'ok',
      rule: 'kol 2/DPD>30 & baki>5 jt gagal',
    },
  ];
  if (c.slikSp) {
    items.push({
      name: 'SLIK pasangan',
      value: slikSpouse
        ? `${slikSpouse.lemb}: kol ${slikSpouse.kol}, DPD ${slikSpouse.dpd}`
        : 'Sesuai',
      state: slikSpouse ? 'bad' : 'ok',
      rule: 'aturan sama dengan SLIK debitur',
    });
  }
  items.push(
    {
      name: 'OTR vs harga pasar (MRP)',
      value: pct(c.otr / c.mrp),
      state: c.otr <= c.mrp * 1.1 ? 'ok' : 'warn',
      rule: 'maks. 110% MRP',
    },
    {
      name: 'BPKB atas nama',
      value: c.bpkb === 'SENDIRI' ? 'Sendiri' : 'Orang lain',
      state: c.fin === 'Leaseback' && c.bpkb !== 'SENDIRI' ? 'warn' : 'ok',
      rule: 'leaseback wajib a/n sendiri',
    },
  );
  if (cls === 'C') {
    const issues: string[] = [];
    if (c.cat === 'REPEAT ORDER') {
      issues.push('bukan nasabah baru');
    }
    if (isSelfEmployed(c)) {
      issues.push('bukan karyawan');
    }
    if (vehicleEnd > 12) {
      issues.push(`usia kendaraan ${vehicleEnd} th saat lunas`);
    }
    if (c.tenor > 36) {
      issues.push(`tenor ${c.tenor} bln`);
    }
    items.push({
      name: 'Ketentuan cabang kelas C',
      value: issues.length ? issues.join(', ') : 'Sesuai',
      state: issues.length ? 'bad' : 'ok',
      rule: 'nasabah baru, karyawan, kendaraan ≤ 12 th saat lunas, tenor ≤ 36 bln',
    });
  }
  items.push(
    {
      name: 'Whitelist Kendaraan',
      value: 'Terdaftar',
      state: 'ok',
      rule: 'terdaftar di master',
    },
    {
      name: 'Blacklist Kategori',
      value: c.bl ? 'Ada' : 'Tidak ada',
      state: c.bl ? 'bad' : 'ok',
      rule: 'tidak ada',
    },
  );
  return items;
}

export const DSR_LIMIT = (c: Case) => RAC_CLASS[branchClass(c)].dsr;
export const LTV_LIMIT = (c: Case) => (isCar(c) ? 0.75 : 0.85);

export type ScoreColor = 'GREEN' | 'YELLOW' | 'RED';
export type SimasfinBand = 'HIGH' | 'MEDIUM' | 'LOW';

export const applicationScore = (c: Case): ScoreColor =>
  c.appScore >= 760 ? 'GREEN' : c.appScore >= 680 ? 'YELLOW' : 'RED';
export const simasfinScore = (c: Case): SimasfinBand =>
  c.smfScore >= 500 ? 'HIGH' : c.smfScore >= 450 ? 'MEDIUM' : 'LOW';

// ---------- Jenjang persetujuan (matriks kewenangan) ----------

const COMMITTEE = ['BM', 'DEPT', 'DIV', 'GH', 'DIR'] as const;
type CommitteeKey = (typeof COMMITTEE)[number];

type Matrix = Record<
  'Mobil' | 'Motor',
  Partial<Record<string, number | 'INF'>>
>;
const DEFAULT_MATRIX: Matrix = {
  Mobil: {BM: 100e6, DEPT: 200e6, DIV: 300e6, GH: 600e6, DIR: 'INF'},
  Motor: {CASH: 25e6, BM: 40e6, DEPT: 60e6, DIV: 100e6, GH: 200e6, DIR: 'INF'},
};
const DEFAULT_DEVIATION_MIN: Record<'Mobil' | 'Motor', string> = {
  Mobil: 'DIV',
  Motor: 'BM',
};
/** Pita DSR deviasi → jenjang minimal (Pengaturan › Matriks Kewenangan). */
const DEVIATION_FLOW = [
  {lo: 0.4, hi: 0.45, min: 'DEPT'},
  {lo: 0.45, hi: 0.5, min: 'DIV'},
  {lo: 0.5, hi: 9, min: 'GH'},
];
const STRATEGIC_MIN = 500e6;

const limitOf = (value: number | 'INF' | undefined) =>
  value === 'INF' || value === undefined ? Infinity : value;

function deviationMin(c: Case, fallback: string) {
  if (c.dsr <= DEVIATION_FLOW[0].lo) {
    return fallback;
  }
  const band =
    DEVIATION_FLOW.find((f) => c.dsr > f.lo && c.dsr <= f.hi) ??
    DEVIATION_FLOW[DEVIATION_FLOW.length - 1];
  return band.min;
}

/**
 * Indeks jenjang tertinggi yang harus memutus (−1 = final di CA Sec. Head).
 * Matriks diambil dari snapshot kasus bila ada, supaya perubahan matriks
 * tidak mengubah kasus yang sudah berjalan.
 */
export function topLevelIndex(c: Case) {
  const matrix = (c.snap?.mx as Matrix | undefined) ?? DEFAULT_MATRIX;
  const devMin = c.snap?.dm[c.prod] ?? DEFAULT_DEVIATION_MIN[c.prod];
  const m = matrix[c.prod];
  let i: number;
  if (c.prod === 'Motor' && c.ph <= limitOf(m.CASH)) {
    i = -1;
  } else {
    i = COMMITTEE.findIndex((k) => c.ph <= limitOf(m[k]));
    if (i < 0) {
      i = COMMITTEE.length - 1;
    }
  }
  if (c.dev) {
    const min = COMMITTEE.indexOf(deviationMin(c, devMin) as CommitteeKey);
    i = Math.max(i, min);
  }
  if (applicationScore(c) === 'RED' && i < COMMITTEE.length - 1) {
    i = Math.max(i, -1) + 1;
  }
  const category = c.appCat ?? 'NORMAL';
  if (category === 'INSTANT') {
    i = -1;
  } else if (category === 'QUICK' && i > 0) {
    i = 0;
  }
  return i;
}

/** Jenjang Credit Committee yang dilalui kasus. */
export function approvalChain(c: Case): StageKey[] {
  const top = topLevelIndex(c);
  const needKorwil = isCar(c) && branchClass(c) === 'C' && top >= 0;
  const chain: StageKey[] = COMMITTEE.slice(0, top + 1).map((k) =>
    k === 'BM' && needKorwil ? 'KORWIL' : k,
  );
  const gh = chain.indexOf('GH');
  if (c.ph > STRATEGIC_MIN && gh >= 0) {
    chain.splice(gh + 1, 0, 'STRAT');
  }
  return chain;
}

const SYSTEM_PATH: Record<'Mobil' | 'Motor', StageKey[]> = {
  Mobil: ['PRECHECK', 'DATA', 'COO', 'CA', 'CASH'],
  Motor: ['RISK', 'SCORE', 'DATA', 'CA', 'CASH'],
};

/** Seluruh tahap kasus dari awal sampai pencairan. */
export function fullPath(c: Case): StageKey[] {
  const needHold = c.rapindo !== RAPINDO_OK && c.tx !== 'Top Up';
  return [
    ...SYSTEM_PATH[c.prod],
    ...approvalChain(c),
    ...(needHold ? (['HOLDRAP'] as StageKey[]) : []),
    'DISB',
  ];
}

/** Label pendek jenjang final, mis. "Dept Head". */
export function finalApprover(c: Case) {
  const chain = approvalChain(c);
  const last = chain[chain.length - 1];
  return last ? (STAGES[last].short ?? STAGES[last].label) : 'CA Sec. Head';
}
