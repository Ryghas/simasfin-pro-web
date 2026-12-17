'use server';

import {revalidatePath} from 'next/cache';

import {findDemoUserByKey} from '@/features/auth/demo-users';
import {getCurrentUser} from '@/features/auth/queries';
import type {Role} from '@/features/auth/schema';
import {inScope} from '@/features/pengajuan/case-logic';
import {caseStore, findCase, nextTick} from '@/features/pengajuan/store';

import {
  AssignCasesSchema,
  ReassignSchema,
  TakeCaseSchema,
  type ActionResult,
  type AssignCasesInput,
  type ReassignInput,
} from './schema';
import {
  applyAssignment,
  caStageCases,
  MARKETING,
  REASSIGNABLE_STAGES,
  surveyorOf,
  SURVEYORS,
} from './work-logic';

const fail = (error: string): ActionResult => ({ok: false, error});

async function actor(roles: Role[]) {
  const user = await getCurrentUser();
  return roles.includes(user.role) ? user : null;
}

// Worklist, antrian, dashboard, dan badge sidebar membaca data yang sama.
const refreshAll = () => revalidatePath('/', 'layout');

/** CA mengambil kasus paling atas di Antrian CA (FIFO) ke worklist-nya. */
export async function takeCase(input: {id: string}): Promise<ActionResult> {
  const user = await actor(['CA']);
  if (!user) {
    return fail('Hanya CA Staff yang bisa mengambil kasus dari antrian.');
  }
  const parsed = TakeCaseSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0].message);
  }
  const c = findCase(parsed.data.id);
  if (!c || c.stage !== 'CA' || c.owner) {
    refreshAll();
    return fail('Kasus ini sudah diambil orang lain.');
  }
  const next = caStageCases(caseStore().cases).find((x) => !x.owner);
  if (next?.id !== c.id) {
    refreshAll();
    return fail('Ambil kasus paling atas di antrian lebih dulu (FIFO).');
  }
  applyAssignment(c, nextTick(), 'pick', user.key, null);
  refreshAll();
  return {ok: true, message: `${c.id} masuk Worklist Anda.`};
}

/** CA Sec. Head menugaskan / memindahkan satu atau beberapa kasus ke CA. */
export async function assignCases(
  input: AssignCasesInput,
): Promise<ActionResult> {
  const user = await actor(['CASH']);
  if (!user) {
    return fail('Hanya CA Sec. Head yang bisa menugaskan kasus ke CA.');
  }
  const parsed = AssignCasesSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0].message);
  }
  const target = findDemoUserByKey(parsed.data.to);
  if (target?.role !== 'CA') {
    return fail('CA tujuan tidak dikenal.');
  }
  const cases = parsed.data.ids
    .map((id) => findCase(id))
    .filter((c) => c?.stage === 'CA' && c.owner !== target.key);
  if (!cases.length) {
    refreshAll();
    return fail(
      `Tidak ada kasus yang bisa ditugaskan: kasus sudah dipegang ${target.name} atau sudah keluar dari tahap CA.`,
    );
  }
  cases.forEach((c) => {
    if (c) {
      applyAssignment(c, nextTick(), 'assign', target.key, user.key);
    }
  });
  refreshAll();
  const skipped = parsed.data.ids.length - cases.length;
  return {
    ok: true,
    message:
      cases.length === 1 && !skipped
        ? `${cases[0]?.id} masuk worklist ${target.name}.`
        : `${cases.length} kasus ditugaskan ke ${target.name}.${skipped ? ` ${skipped} dilewati karena sudah dipegang ${target.name} atau keluar dari tahap CA.` : ''}`,
  };
}

/** BM / Korwil memindahkan marketing atau surveyor sebelum kasus sampai ke CA. */
export async function reassignCase(
  input: ReassignInput,
): Promise<ActionResult> {
  const user = await actor(['BM', 'KORWIL']);
  if (!user) {
    return fail('Hanya BM atau Korwil yang bisa melakukan reassign.');
  }
  const parsed = ReassignSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0].message);
  }
  const {id, kind, to, note} = parsed.data;
  const c = findCase(id);
  if (!c || !inScope(c, user.key)) {
    return fail('Aplikasi tidak ditemukan di cakupan Anda.');
  }
  if (!REASSIGNABLE_STAGES.includes(c.stage)) {
    refreshAll();
    return fail(
      'Aplikasi sudah sampai CA, marketing/surveyor tidak bisa dipindah.',
    );
  }
  const pool: readonly string[] = kind === 'marketing' ? MARKETING : SURVEYORS;
  const current = kind === 'marketing' ? c.cmo : surveyorOf(c);
  if (!pool.includes(to) || to === current) {
    return fail('Pilih pengganti yang berbeda dari pemegang sekarang.');
  }
  const at = nextTick();
  if (kind === 'marketing') {
    c.cmo = to;
  } else {
    c.surveyor = to;
  }
  c.upd = at;
  const label = kind === 'marketing' ? 'Marketing' : 'Surveyor';
  c.tl.push({
    t: at,
    step: 'Reassign',
    who: user.name,
    res: '',
    note: `${label}: ${current} → ${to}. ${note}`,
  });
  refreshAll();
  return {ok: true, message: `${label} ${c.id} dipindah ke ${to}.`};
}
