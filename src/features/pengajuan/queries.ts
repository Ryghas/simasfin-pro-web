import 'server-only';

import sample from './data/sample-cases.json';
import {CaseFileSchema} from './schema';

// Divalidasi sekali saat modul dimuat: bentuk data yang menyimpang dari
// kontrak langsung gagal keras, bukan diam-diam merusak layar.
const SAMPLE = CaseFileSchema.parse(sample);

/**
 * Semua pengajuan + waktu "sekarang" data contoh. SLA dihitung terhadap
 * `now` snapshot, bukan jam server, supaya angkanya sama dengan prototipe.
 * TODO: ganti dengan endpoint backend (lihat TODO.md).
 */
export function getCases() {
  return {now: SAMPLE.now, cases: SAMPLE.cases, isSample: true as const};
}
