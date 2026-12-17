import {
  formatDateTime,
  formatDuration,
  formatRupiah,
  formatSlaLimit,
} from '@/lib/format';

import {isReturnedHere, slaOf} from './case-logic';
import type {Case} from './schema';
import {RETURN_LABEL, STAGES} from './stages';

/** Bentuk tampilan satu pengajuan, dipakai bersama Dashboard & Pekerjaan Saya. */

export const caseHref = (id: string) => `/pengajuan/${id}`;

export interface SlaVM {
  state: 'ok' | 'near' | 'over';
  text: string;
  title: string;
}

export interface CaseRowVM {
  id: string;
  name: string;
  returnedFrom: string | null;
  returnTitle: string | null;
  sla: SlaVM | null;
  inAt: string;
  product: string;
  tx: string;
  branch: string;
  principal: string;
  deviation: boolean;
  caRecommendation: 'RECOMMENDED' | 'NOT_RECOMMENDED' | null;
}

export function slaVM(c: Case, now: number): SlaVM | null {
  const sla = slaOf(c, now);
  if (!sla) {
    return null;
  }
  return {
    state: sla.state,
    text:
      sla.state === 'over'
        ? `Lewat ${formatDuration(-sla.left)}`
        : `Sisa ${formatDuration(sla.left)}`,
    title: `Di tahap ${STAGES[c.stage].label} selama ${formatDuration(sla.age)}, SLA ${formatSlaLimit(sla.limit)}`,
  };
}

export function caseRowVM(c: Case, now: number): CaseRowVM {
  const returned = isReturnedHere(c) && c.ret ? c.ret : null;
  const from = returned
    ? returned.from === 'RFU'
      ? 'CMO'
      : (STAGES[returned.from].short ?? STAGES[returned.from].label)
    : null;
  return {
    id: c.id,
    name: c.name,
    returnedFrom: from,
    returnTitle: returned
      ? `${RETURN_LABEL[returned.kind] ?? returned.kind}${returned.note ? `: ${returned.note}` : ''}`
      : null,
    sla: slaVM(c, now),
    inAt: formatDateTime(c.inAt),
    product: c.prodType.replace('SIMFAST ', ''),
    tx: c.tx,
    branch: c.branch,
    principal: formatRupiah(c.ph),
    deviation: c.dev,
    caRecommendation:
      c.caRec === 'RECOMMENDED'
        ? 'RECOMMENDED'
        : c.caRec
          ? 'NOT_RECOMMENDED'
          : null,
  };
}

export type StatusTone = 'gray' | 'red' | 'green' | 'blue';

export interface StatusVM {
  tone: StatusTone;
  label: string;
  /** Status asli sistem (Pega), ditampilkan sebagai tooltip. */
  title: string;
}

/** Status pengajuan dalam bahasa pemakai (stPill di prototipe). */
export function statusVM(c: Case): StatusVM {
  const title = `Status Pega: ${c.status}`;
  if (c.stage === 'CANCEL') {
    return {tone: 'gray', label: 'Dibatalkan', title};
  }
  if (c.stage === 'REJ') {
    return {tone: 'red', label: 'Ditolak', title};
  }
  if (c.stage === 'DONE') {
    return {tone: 'green', label: 'Disetujui & cair', title};
  }
  if (c.stage === 'DISB') {
    return {tone: 'green', label: 'Menunggu pencairan', title};
  }
  const stage = STAGES[c.stage];
  if (stage.system) {
    return {tone: 'gray', label: 'Diproses sistem', title};
  }
  return {
    tone: 'blue',
    label: `Menunggu ${stage.short ?? stage.label}`,
    title,
  };
}
