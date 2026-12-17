import 'server-only';

import {notFound, redirect} from 'next/navigation';

import {can} from '@/features/auth/access';
import type {SessionUser} from '@/features/auth/schema';

import {caStageCases} from '@/features/pekerjaan/work-logic';

import {buildCaseDetail} from './case-detail';
import {buildCaseList} from './case-list';
import {inScope} from './case-logic';
import {PageParamsSchema, single} from './list-params';
import {caseStore} from './store';

/**
 * Semua pengajuan + waktu "sekarang" data contoh. SLA dihitung terhadap
 * `now` data contoh, bukan jam server, supaya angkanya sama dengan prototipe.
 * TODO: ganti dengan endpoint backend (lihat TODO.md).
 */
export function getCases() {
  const {now, cases} = caseStore();
  return {now, cases, isSample: true as const};
}

type SearchParams = Record<string, string | string[] | undefined>;

/** Semua Pengajuan dalam cakupan pengguna (BM per cabang, Korwil per wilayah). */
export function getCaseList(user: SessionUser, searchParams: SearchParams) {
  if (!can(user.role, 'apps')) {
    redirect('/dashboard');
  }
  const {now, cases, isSample} = getCases();
  const params = single(searchParams);
  return {
    isSample,
    canDownload: can(user.role, 'dl'),
    data: buildCaseList(
      cases,
      now,
      user.key,
      params,
      PageParamsSchema.parse(params),
    ),
  };
}

/**
 * Detail satu kasus. Kasus di luar cakupan pengguna diperlakukan sama dengan
 * kasus yang tidak ada (404), supaya nomor aplikasi cabang lain tidak bocor.
 */
export function getCaseDetail(user: SessionUser, id: string) {
  if (!can(user.role, 'apps') && !can(user.role, 'work')) {
    redirect('/dashboard');
  }
  const {now, cases, isSample} = getCases();
  const c = cases.find((x) => x.id === id);
  if (!c || !inScope(c, user.key)) {
    notFound();
  }
  // Aturan sama dengan Antrian CA dan action takeCase: hanya kasus FIFO teratas.
  const next = caStageCases(cases).find((x) => !x.owner);
  return {
    isSample,
    data: buildCaseDetail(c, now, user, next?.id === c.id),
  };
}
