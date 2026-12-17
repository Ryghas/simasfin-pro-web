import 'server-only';

import {redirect} from 'next/navigation';

import {can} from '@/features/auth/access';
import type {Role, SessionUser} from '@/features/auth/schema';
import {single, PageParamsSchema} from '@/features/pengajuan/list-params';
import {getCases} from '@/features/pengajuan/queries';

import {
  buildAssign,
  buildDone,
  buildQueue,
  buildReassign,
  buildWorkCounts,
  buildWorklist,
  REASSIGN_TABS,
  type ReassignTab,
} from './view-model';

type SearchParams = Record<string, string | string[] | undefined>;

/**
 * Gerbang hak akses layar Pekerjaan Saya, sama dengan sidebar: peran tanpa
 * hak "work" kembali ke Dashboard, sub-menu khusus peran kembali ke Worklist.
 */
export function requireWorkAccess(user: SessionUser, roles?: Role[]) {
  if (!can(user.role, 'work')) {
    redirect('/dashboard');
  }
  if (roles && !roles.includes(user.role)) {
    redirect('/pekerjaan/worklist');
  }
}

export function getWorklist(user: SessionUser, searchParams: SearchParams) {
  requireWorkAccess(user);
  const {now, cases, isSample} = getCases();
  const params = single(searchParams);
  return {
    isSample,
    data: buildWorklist(
      cases,
      now,
      user,
      params,
      PageParamsSchema.parse(params),
    ),
  };
}

export function getCaQueue(user: SessionUser, searchParams: SearchParams) {
  requireWorkAccess(user, ['CA']);
  const {now, cases, isSample} = getCases();
  return {isSample, data: buildQueue(cases, now, single(searchParams))};
}

export function getAssignBoard(user: SessionUser, searchParams: SearchParams) {
  requireWorkAccess(user, ['CASH']);
  const {now, cases, isSample} = getCases();
  const params = single(searchParams);
  return {
    isSample,
    data: buildAssign(cases, now, params, PageParamsSchema.parse(params)),
  };
}

export function getDoneList(user: SessionUser, searchParams: SearchParams) {
  requireWorkAccess(user);
  const {cases, isSample} = getCases();
  const params = single(searchParams);
  return {
    isSample,
    data: buildDone(cases, user, params, PageParamsSchema.parse(params)),
  };
}

export function getReassignList(user: SessionUser, searchParams: SearchParams) {
  requireWorkAccess(user, ['BM', 'KORWIL']);
  const {now, cases, isSample} = getCases();
  const raw = single(searchParams).tab;
  const tab: ReassignTab = REASSIGN_TABS.includes(raw as ReassignTab)
    ? (raw as ReassignTab)
    : 'marketing';
  return {isSample, data: buildReassign(cases, now, user.key, tab)};
}

/** Angka badge sidebar (Worklist, Antrian). */
export function getWorkCounts(user: Pick<SessionUser, 'key' | 'role'>) {
  return buildWorkCounts(getCases().cases, user);
}
