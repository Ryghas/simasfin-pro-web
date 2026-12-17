import 'server-only';

import type {SessionUser} from '@/features/auth/schema';
import {getCases} from '@/features/pengajuan/queries';

import {periodRange, type PeriodParams} from './period';
import {buildDashboard} from './view-model';

/** VIEWMODEL server untuk Dashboard: data pengajuan → angka per tingkat peran. */
export function getDashboard(user: SessionUser, params: PeriodParams) {
  const {now, cases, isSample} = getCases();
  const range = periodRange(params, now);
  return {
    data: buildDashboard({user, cases, now, range}),
    range,
    now,
    isSample,
  };
}
