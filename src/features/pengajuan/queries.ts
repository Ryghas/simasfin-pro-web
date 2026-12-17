import 'server-only';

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
