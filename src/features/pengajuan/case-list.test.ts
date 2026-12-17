import {describe, expect, it} from 'vitest';

import {buildCaseDetail} from './case-detail';
import {buildCaseList} from './case-list';
import sample from './data/sample-cases.json';
import {PageParamsSchema} from './list-params';
import {CaseFileSchema} from './schema';

const {now, cases} = CaseFileSchema.parse(sample);
const page = PageParamsSchema.parse({baris: '0'});

describe('Semua Pengajuan', () => {
  it('BM hanya melihat cabangnya, jumlah tab konsisten', () => {
    const vm = buildCaseList(cases, now, 'bm', {}, page);
    expect(vm.rows.every((row) => row.branch === '2 - BANDUNG')).toBe(true);
    const {semua, berjalan, cair, tolak} = vm.groupCounts;
    expect(semua).toBe(vm.rows.length);
    expect(berjalan + cair + tolak).toBe(semua);
  });

  it('peran tanpa cakupan melihat semua kasus, terbaru di atas', () => {
    const vm = buildCaseList(cases, now, 'ca', {}, page);
    expect(vm.groupCounts.semua).toBe(cases.length);
    const first = cases.find((c) => c.id === vm.rows[0].id);
    expect(first?.created).toBe(Math.max(...cases.map((c) => c.created)));
  });

  it('filter grup, sumber, dan rentang tanggal dipakai bersama', () => {
    const vm = buildCaseList(
      cases,
      now,
      'ca',
      {grup: 'tolak', sumber: 'CMO', dari: '2026-10-01', sampai: '2026-10-31'},
      page,
    );
    const ids = new Set(vm.rows.map((row) => row.id));
    const expected = cases.filter(
      (c) =>
        ['REJ', 'CANCEL'].includes(c.stage) &&
        c.sub === 'CMO' &&
        c.created >= Date.parse('2026-10-01T00:00:00+07:00') &&
        c.created < Date.parse('2026-11-01T00:00:00+07:00'),
    );
    expect([...ids].sort()).toEqual(expected.map((c) => c.id).sort());
  });

  it('nilai filter yang tidak dikenal diabaikan, bukan error', () => {
    const vm = buildCaseList(
      cases,
      now,
      'ca',
      {grup: 'xyz', tahap: 'NOPE', dari: 'kemarin'},
      page,
    );
    expect(vm.group).toBe('semua');
    expect(vm.rows.length).toBe(cases.length);
  });
});

describe('workspace kasus', () => {
  const ca = {key: 'ca', role: 'CA'};

  it('kasus ditolak: alur berhenti di tahap penolak', () => {
    const rejected = cases.find((c) => c.stage === 'REJ' && c.rejAt);
    expect(rejected).toBeDefined();
    const vm = buildCaseDetail(rejected!, now, ca, false);
    const rej = vm.flow.steps.filter((s) => s.state === 'rej');
    expect(rej).toHaveLength(1);
    expect(vm.where).toMatch(/^Pengajuan ditolak di /);
    expect(vm.sla).toBeNull();
  });

  it('kasus selesai: semua tahap done, tanpa SLA', () => {
    const done = cases.find((c) => c.stage === 'DONE')!;
    const vm = buildCaseDetail(done, now, ca, false);
    expect(vm.flow.steps.every((s) => s.state === 'done')).toBe(true);
    expect(vm.sla).toBeNull();
  });

  it('pemegang kasus tidak diberi catatan posisi, dan tidak bisa mengambil', () => {
    const held = cases.find((c) => c.owner === 'ca' && c.stage === 'CA')!;
    const vm = buildCaseDetail(held, now, ca, false);
    expect(vm.isHolder).toBe(true);
    expect(vm.where).toBeNull();
    expect(vm.canTake).toBe(false);
  });

  it('tombol ambil hanya untuk CA di kasus teratas antrian', () => {
    const queued = cases.find((c) => c.stage === 'CA' && !c.owner)!;
    expect(buildCaseDetail(queued, now, ca, true).canTake).toBe(true);
    expect(
      buildCaseDetail(queued, now, {key: 'cash', role: 'CASH'}, true).canTake,
    ).toBe(false);
  });

  it('riwayat pemegang dan timeline terisi untuk setiap kasus', () => {
    for (const c of cases) {
      const vm = buildCaseDetail(c, now, ca, false);
      expect(vm.history.holds.length).toBe(c.hold.length);
      expect(vm.history.timeline.length).toBe(c.tl.length);
    }
  });
});
