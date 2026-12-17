import {describe, expect, it} from 'vitest';

import sample from '@/features/pengajuan/data/sample-cases.json';
import {CaseFileSchema, type Case} from '@/features/pengajuan/schema';

import {
  buildAssign,
  buildDone,
  buildQueue,
  buildReassign,
  buildWorkCounts,
  buildWorklist,
} from './view-model';
import {applyAssignment, caStageCases} from './work-logic';

// Salinan baru per test supaya mutasi applyAssignment tidak bocor.
const fresh = () => {
  const file = CaseFileSchema.parse(sample);
  return {now: file.now, cases: structuredClone(file.cases) as Case[]};
};
const PAGE = {hal: 1, baris: 10};
const dimas = {key: 'ca', name: 'Dimas Prakoso', role: 'CA' as const};

describe('Worklist', () => {
  it('berisi kasus aktif milik pengguna, angka sama dengan prototipe', () => {
    const {now, cases} = fresh();
    const vm = buildWorklist(cases, now, dimas, {}, PAGE);
    expect(vm.all).toBe(7);
    expect(vm.queueCount).toBe(11);
    expect(vm.rows[0].sla?.state).toBe('over');
  });

  it('filter "dikembalikan" dan paginasi bekerja di server', () => {
    const {now, cases} = fresh();
    const vm = buildWorklist(cases, now, dimas, {kembali: 'y'}, PAGE);
    expect(vm.page.total).toBe(1);
    expect(vm.rows[0].returnedFrom).not.toBeNull();
    const paged = buildWorklist(cases, now, dimas, {}, {hal: 2, baris: 5});
    expect(paged.rows).toHaveLength(2);
  });

  it('non-CA tidak punya tombol antrian', () => {
    const {now, cases} = fresh();
    const wulan = {key: 'cash', name: 'Wulan Anggraini', role: 'CASH' as const};
    expect(buildWorklist(cases, now, wulan, {}, PAGE).queueCount).toBeNull();
  });
});

describe('Antrian CA', () => {
  it('FIFO: nomor urut dari seluruh antrian, hanya nomor 1 yang bisa diambil', () => {
    const {now, cases} = fresh();
    const vm = buildQueue(cases, now, {});
    expect(vm.total).toBe(11);
    expect(vm.rows[0]).toMatchObject({position: 1, isNext: true});
    expect(vm.rows.filter((r) => r.isNext)).toHaveLength(1);

    const motor = buildQueue(cases, now, {produk: 'Motor'});
    expect(motor.rows.every((r) => r.product === 'Two Wheels')).toBe(true);
    // Posisi tetap mengikuti antrian penuh, bukan hasil filter.
    expect(motor.total).toBe(11);
  });

  it('mengambil kasus memindahkannya ke worklist dan mencatat riwayat', () => {
    const {now, cases} = fresh();
    const first = caStageCases(cases).find((c) => !c.owner);
    if (!first) {
      throw new Error('antrian kosong');
    }
    applyAssignment(first, now + 60_000, 'pick', 'ca', null);
    expect(buildQueue(cases, now, {}).total).toBe(10);
    expect(buildWorkCounts(cases, dimas).worklist).toBe(8);
    expect(first.tl.at(-1)?.note).toBe(
      'CA Staff: diambil sendiri oleh Dimas Prakoso',
    );
    expect(first.hold.at(-1)).toMatchObject({
      mode: 'pick',
      to: 'Dimas Prakoso',
    });
  });
});

describe('Assign ke CA', () => {
  it('mengelompokkan tahap CA: di antrian vs sudah diambil', () => {
    const {now, cases} = fresh();
    const vm = buildAssign(cases, now, {}, PAGE);
    expect(vm.groupCounts).toEqual({semua: 20, antrian: 11, diambil: 9});
    expect(vm.cas.map((u) => u.key)).toEqual(['ca', 'ca2']);
    const own = buildAssign(cases, now, {grup: 'diambil', ca: 'ca'}, PAGE);
    expect(own.rows.every((r) => r.ownerKey === 'ca')).toBe(true);
    expect(own.caFilter).toBe('ca');
  });

  it('memindahkan kasus mencatat pemegang lama dan pemberi tugas', () => {
    const {now, cases} = fresh();
    const owned = caStageCases(cases).find((c) => c.owner === 'ca');
    if (!owned) {
      throw new Error('tidak ada kasus Dimas');
    }
    applyAssignment(owned, now + 60_000, 'assign', 'ca2', 'cash');
    expect(owned.owner).toBe('ca2');
    expect(owned.tl.at(-1)?.note).toBe(
      'CA Staff: dipindah Wulan Anggraini dari Dimas Prakoso ke Sari Wulandari',
    );
  });
});

describe('Sudah Diproses', () => {
  it('kasus yang pernah diputus pengguna dan tidak sedang dipegangnya', () => {
    const {cases} = fresh();
    const vm = buildDone(cases, dimas, {}, {hal: 1, baris: 0});
    expect(vm.all).toBeGreaterThan(0);
    expect(vm.rows.every((r) => r.decision !== '')).toBe(true);
    const running = buildDone(cases, dimas, {posisi: 'berjalan'}, PAGE);
    expect(running.page.total).toBeLessThanOrEqual(vm.all);
  });
});

describe('Reassign', () => {
  it('hanya aplikasi cabang sendiri yang belum sampai CA', () => {
    const {now, cases} = fresh();
    const vm = buildReassign(cases, now, 'bm', 'marketing');
    const ids = new Set(vm.rows.map((r) => r.id));
    const scoped = cases.filter((c) => ids.has(c.id));
    expect(scoped.every((c) => c.branch === '2 - BANDUNG')).toBe(true);
    expect(vm.rows.every((r) => !r.candidates.includes(r.current))).toBe(true);
  });
});
