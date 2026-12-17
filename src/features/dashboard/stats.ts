import {isNil} from '@/lib/nullish';
import {
  holdRows,
  slaHours,
  type HoldRow,
} from '@/features/pengajuan/case-logic';
import type {Case} from '@/features/pengajuan/schema';

import type {Range} from './period';

const HOUR = 3600_000;

/** Tingkat dashboard: pribadi (CA), tim & keputusan, manajemen. */
export type Tier = 'T1' | 'T2' | 'T3';

export function tierOf(role: string): Tier {
  if (role === 'CA') {
    return 'T1';
  }
  return ['CASH', 'KORWIL', 'BM', 'DEPT'].includes(role) ? 'T2' : 'T3';
}

/** Target KPI bawaan per tingkat. Bisa diubah di Pengaturan › Target KPI. */
export const KPI_TARGETS = {
  T1: {perDay: 6, sla: 0.9, rfuMax: 0.2},
  T2: {sla: 0.9, avgH: 4},
  T3: {sla: 0.85, tatH: 48, appr: 0.6},
} as const;

export interface DecisionRow extends HoldRow {
  end: number;
}

/**
 * Keputusan manusia yang selesai di dalam rentang (dari riwayat pemegang).
 * Antrian dan langkah sistem tidak dihitung.
 */
export function decisionRows(
  cases: Case[],
  range: Range,
  filter: (row: HoldRow) => boolean = () => true,
): DecisionRow[] {
  const [from, to] = range;
  return cases.flatMap((c) =>
    holdRows(c).filter(
      (row): row is DecisionRow =>
        !row.current &&
        !isNil(row.end) &&
        row.end >= from &&
        row.end <= to &&
        !!row.result &&
        row.mode !== 'queue' &&
        row.mode !== 'sys' &&
        filter(row),
    ),
  );
}

export interface DecisionStats {
  n: number;
  perDay: number | null;
  /** Rasio keputusan dalam SLA tahapnya. */
  sla: number | null;
  /** Rata-rata jam dari mulai pegang sampai memutus. */
  avgH: number | null;
  /** Rasio keputusan Request For Update. */
  rfu: number | null;
}

export function decisionStats(
  rows: DecisionRow[],
  [from, to]: Range,
): DecisionStats {
  const n = rows.length;
  if (!n) {
    return {n, perDay: null, sla: null, avgH: null, rfu: null};
  }
  const hours = rows.map((row) => (row.end - row.start) / HOUR);
  const inSla = rows.filter((row, i) => hours[i] <= slaHours(row.stage)).length;
  const rfu = rows.filter((row) => row.result === 'REQUEST FOR UPDATE').length;
  return {
    n,
    perDay: n / Math.max(1, (to - from) / (24 * HOUR)),
    sla: inSla / n,
    avgH: hours.reduce((sum, h) => sum + h, 0) / n,
    rfu: rfu / n,
  };
}
