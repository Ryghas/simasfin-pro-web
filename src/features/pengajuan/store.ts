import 'server-only';

import sample from './data/sample-cases.json';
import {CaseFileSchema, type Case} from './schema';

interface CaseStore {
  /** Jam data contoh. Maju sedikit tiap perubahan supaya urutan riwayat benar. */
  now: number;
  cases: Case[];
  /** Schema yang dipakai saat parse; berbeda = kontrak berubah, muat ulang. */
  schema: typeof CaseFileSchema;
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
  // Saat dev, edit schema me-reload modul ini tapi globalThis tetap; tanpa
  // cek ini store lama (hasil parse kontrak lama) terus dipakai dan field
  // baru tampil kosong.
  if (globalStore.__simasfinCaseStore?.schema !== CaseFileSchema) {
    const file = CaseFileSchema.parse(sample);
    globalStore.__simasfinCaseStore = {
      now: file.now,
      cases: structuredClone(file.cases),
      schema: CaseFileSchema,
    };
  }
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
