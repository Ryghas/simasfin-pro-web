import {isNil} from '@/lib/nullish';
import {findDemoUserByKey} from '@/features/auth/demo-users';

import type {Case} from './schema';
import {
  DEFAULT_SLA_HOURS,
  isCreditCommittee,
  STAGES,
  type StageKey,
} from './stages';

const HOUR = 3600_000;

export type SlaState = 'ok' | 'near' | 'over';

export interface Sla {
  /** Lama di tahap sekarang (jam). */
  age: number;
  /** Batas SLA tahap (jam). */
  limit: number;
  state: SlaState;
  /** Sisa waktu (jam), negatif bila sudah lewat. */
  left: number;
}

export const isActive = (c: Case) => !STAGES[c.stage].end;

export function slaHours(stage: StageKey) {
  return DEFAULT_SLA_HOURS[stage] ?? 24;
}

/** SLA tahap sekarang. "near" bila sudah lewat 75% batas. */
export function slaOf(c: Case, now: number): Sla | null {
  if (!isActive(c)) {
    return null;
  }
  const limit = slaHours(c.stage);
  const age = (now - c.inAt) / HOUR;
  const state: SlaState =
    age > limit ? 'over' : age > limit * 0.75 ? 'near' : 'ok';
  return {age, limit, state, left: limit - age};
}

export const slaState = (c: Case, now: number) => slaOf(c, now)?.state;

/** Urutan paling mendesak dulu (rasio umur ÷ batas SLA terbesar). */
export function bySlaUrgency(now: number) {
  const ratio = (c: Case) => {
    const sla = slaOf(c, now);
    return sla ? sla.age / sla.limit : 0;
  };
  return (a: Case, b: Case) => ratio(b) - ratio(a);
}

/** Cakupan data pengguna: BM per cabang, Korwil per wilayah, lainnya semua. */
export function inScope(c: Case, userKey: string) {
  const user = findDemoUserByKey(userKey);
  if (!user) {
    return true;
  }
  if (user.branch) {
    return c.branch === user.branch;
  }
  if (user.regions) {
    return user.regions.includes(c.region);
  }
  return true;
}

/** Kasus yang datang ke tahap sekarang karena dikembalikan (penanda ↩). */
export const isReturnedHere = (c: Case) => !!c.ret && c.ret.to === c.stage;

export function returnSource(c: Case) {
  if (!c.ret) {
    return null;
  }
  return c.ret.from === 'RFU' ? 'CMO (SIMFAST)' : STAGES[c.ret.from].label;
}

/** Penolakan Credit Committee (bukan fraud) yang belum pernah dibanding. */
export function canAppeal(c: Case) {
  return (
    c.stage === 'REJ' &&
    !!c.rejAt &&
    isCreditCommittee(c.rejAt) &&
    !c.banding &&
    !/^FRAUD/.test(c.rejNote ?? '')
  );
}

/** Antrian CA (belum diambil), FIFO. */
export function caQueue(cases: Case[]) {
  return cases
    .filter((c) => c.stage === 'CA' && !c.owner)
    .sort((a, b) => a.inAt - b.inAt || a.id.localeCompare(b.id));
}

export interface HoldRow {
  stage: StageKey;
  mode: Case['hold'][number]['mode'];
  /** Nama pemegang (orang, antrian, atau sistem). */
  to: string;
  start: number;
  end: number | null;
  /** Hasil keputusan pemegang, mis. "RECOMMENDED", "REQUEST FOR UPDATE". */
  result: string;
  current: boolean;
}

/**
 * Riwayat pemegang aplikasi: siapa memegang, kapan selesai, dan hasilnya.
 * Dipakai untuk statistik keputusan per orang (SLA, rata-rata waktu memutus).
 */
export function holdRows(c: Case): HoldRow[] {
  const holds = c.hold.slice().sort((a, b) => a.at - b.at);
  const timeline = c.tl.slice().sort((a, b) => a.t - b.t);
  const ended = !isActive(c);
  return holds.map((hold, index) => {
    const next = holds[index + 1];
    const endCap = next ? next.at : ended ? (c.endAt ?? c.upd) : null;
    const decision =
      hold.mode === 'queue'
        ? undefined
        : timeline.find(
            (entry) =>
              entry.t >= hold.at &&
              (isNil(endCap) || entry.t <= endCap) &&
              entry.step === STAGES[hold.stage].label &&
              entry.res &&
              (hold.mode === 'sys' ||
                entry.who === hold.to ||
                !findDemoUserByKey(c.owner ?? '')),
          );
    const current = !next && !ended;
    return {
      stage: hold.stage,
      mode: hold.mode,
      to: hold.to,
      start: hold.at,
      end: current ? null : (decision?.t ?? endCap),
      result: decision?.res ?? '',
      current,
    };
  });
}

export const isReturnResult = (result: string) =>
  /^(RECHECK|RETURN|LANJUTKAN|REQUEST FOR UPDATE|DATA DIPERBARUI|USUL SKEMA KE)/.test(
    result,
  );
