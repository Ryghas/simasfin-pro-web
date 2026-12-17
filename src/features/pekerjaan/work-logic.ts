import {DEMO_USERS, findDemoUserByKey} from '@/features/auth/demo-users';
import {ROLE_LABEL} from '@/features/auth/schema';
import {isActive} from '@/features/pengajuan/case-logic';
import type {Case, HoldEntry} from '@/features/pengajuan/schema';
import {STAGES} from '@/features/pengajuan/stages';

/** Aturan bisnis Pekerjaan Saya, murni (tanpa I/O) supaya bisa dites. */

export const MARKETING = [
  '283 - Bagus Hermawan',
  '311 - Lukman Hakim',
  '402 - Novi Andriani',
  '415 - Taufik Rahman',
] as const;

export const SURVEYORS = [
  'Asep Sunandar',
  'Rudi Hartono',
  'Dedi Kurniawan',
  'Yusuf Maulana',
  'Iwan Setiawan',
] as const;

/** Tahap sebelum CA: marketing & surveyor masih bisa dipindah BM/Korwil. */
export const REASSIGNABLE_STAGES = ['PRECHECK', 'DATA', 'COO', 'RISK', 'SCORE'];

export const caUsers = () => DEMO_USERS.filter((u) => u.role === 'CA');

/** Kasus aktif yang sedang dipegang pengguna. */
export const myWork = (cases: Case[], userKey: string) =>
  cases.filter((c) => c.owner === userKey && isActive(c));

/** Semua kasus di tahap CA, FIFO (paling lama masuk di atas). */
export const caStageCases = (cases: Case[]) =>
  cases
    .filter((c) => c.stage === 'CA')
    .sort((a, b) => a.inAt - b.inAt || a.id.localeCompare(b.id));

/** Beban aktif tiap CA, ditampilkan saat memilih penerima tugas. */
export const activeLoad = (cases: Case[], userKey: string) =>
  myWork(cases, userKey).length;

/** Status kerja CA atas kasus: rekomendasi, RFU (menunggu CMO), atau belum. */
export function caStatus(c: Case) {
  if (c.revs.some((r) => r.to === 'RFU') && !c.caRec) {
    return 'RFU';
  }
  return c.caRec ?? '–';
}

/** Cara kasus sampai ke pemegang di tahap CA, dari catatan penugasan terakhir. */
export function assignmentNote(c: Case) {
  const prefix = `${STAGES.CA.label}: `;
  const entry = c.tl
    .filter((e) => e.step === 'Penugasan' && e.note.startsWith(prefix))
    .pop();
  return entry ? entry.note.slice(prefix.length) : '';
}

/** Keputusan terakhir pengguna atas kasus (untuk Sudah Diproses). */
export const myLastDecision = (c: Case, userName: string) =>
  c.tl.filter((e) => e.who === userName && e.res).pop() ?? null;

const caseNumber = (c: Case) => Number(c.id.replace(/\D/g, '').slice(-3)) || 0;

/** Surveyor default dibagi rata per nomor aplikasi sampai dipindah BM. */
export const surveyorOf = (c: Case) =>
  c.surveyor ?? SURVEYORS[caseNumber(c) % SURVEYORS.length];

const HOUR = 3_600_000;
/** Jadwal & task survey contoh (belum ada di data; dari prototipe). */
export function surveyTask(c: Case, now: number) {
  const scheduledAt = c.created + (1 + (caseNumber(c) % 3)) * 24 * HOUR;
  const taskAt = c.created + 2 * HOUR;
  return {scheduledAt, taskAt, overdue: now - taskAt > 24 * HOUR};
}

type AssignMode = Extract<HoldEntry['mode'], 'pick' | 'assign'>;

/**
 * Catat penugasan di tahap sekarang: pemegang baru, riwayat pemegang, dan
 * catatan di Application Progress. Mengubah kasus di tempat (store demo).
 */
export function applyAssignment(
  c: Case,
  at: number,
  mode: AssignMode,
  toKey: string,
  byKey: string | null,
) {
  const to = findDemoUserByKey(toKey);
  if (!to) {
    throw new Error('Pengguna tujuan tidak dikenal.');
  }
  const by = byKey ? (findDemoUserByKey(byKey)?.name ?? '') : '';
  const fromKey = c.owner;
  const from = fromKey ? (findDemoUserByKey(fromKey)?.name ?? fromKey) : '';
  if (c.stage === 'CA' && c.status === 'Pending-MenungguAntrian') {
    c.status = 'Pending-Analyst';
  }
  c.owner = toKey;
  c.upd = at;
  c.asg = {mode, by, to: to.name, at, stage: c.stage};
  c.hold.push({
    at,
    stage: c.stage,
    to: to.name,
    role: ROLE_LABEL[to.role],
    mode,
    by,
    from,
  });
  const stage = STAGES[c.stage].label;
  const note =
    mode === 'pick'
      ? `diambil sendiri oleh ${to.name}`
      : from
        ? `dipindah ${by} dari ${from} ke ${to.name}`
        : `diassign ${by} ke ${to.name}`;
  c.tl.push({
    t: at,
    step: 'Penugasan',
    who: mode === 'pick' ? to.name : by,
    res: '',
    note: `${stage}: ${note}`,
  });
}
