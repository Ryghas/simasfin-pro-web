import 'server-only';

import sample from './data/sample-cases.json';
import {CaseFileSchema, type Case} from './schema';

interface CaseStore {
  /** Jam data contoh. Maju sedikit tiap perubahan supaya urutan riwayat benar. */
  now: number;
  cases: Case[];
}

const TICK_MS = 60_000;

// Disimpan di globalThis supaya hot reload dev tidak mereset perubahan demo.
const globalStore = globalThis as typeof globalThis & {
  __simasfinCaseStore?: CaseStore;
};

/**
 * Penyimpanan DEMO di memori server: data contoh divalidasi sekali, lalu
 * aksi (ambil, assign, reassign) mengubah salinan ini. Perubahan hilang saat
 * server restart dan tidak dibagi antar-instance. Diganti endpoint backend
 * (lihat TODO.md).
 */
export function caseStore(): CaseStore {
  globalStore.__simasfinCaseStore ??= (() => {
    const file = CaseFileSchema.parse(sample);
    return {now: file.now, cases: structuredClone(file.cases)};
  })();
  return globalStore.__simasfinCaseStore;
}

/** Catat satu perubahan: majukan jam demo dan kembalikan waktunya. */
export function nextTick() {
  const store = caseStore();
  store.now += TICK_MS;
  return store.now;
}

export function findCase(id: string) {
  return caseStore().cases.find((c) => c.id === id) ?? null;
}
