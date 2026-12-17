import {describe, expect, it} from 'vitest';

import {findDemoUserByKey} from '@/features/auth/demo-users';
import {ROLE_LABEL, scopeLabel, type SessionUser} from '@/features/auth/schema';
import {getCases} from '@/features/pengajuan/queries';

import {periodRange, previousRange} from './period';
import {decisionRows, decisionStats} from './stats';
import {buildDashboard, type DashboardVM} from './view-model';

const {now, cases} = getCases();
const range = periodRange({periode: '7d'}, now);

function sessionUser(key: string): SessionUser {
  const user = findDemoUserByKey(key);
  if (!user) {
    throw new Error(`akun demo ${key} tidak ada`);
  }
  return {
    key: user.key,
    name: user.name,
    nik: user.nik,
    role: user.role,
    roleLabel: ROLE_LABEL[user.role],
    scope: scopeLabel(user),
    loginAt: new Date(now).toISOString(),
  };
}

const tileValue = (vm: DashboardVM, group: 'current' | 'period', id: string) =>
  vm[group].find((tile) => tile.id === id)?.value;

/**
 * Angka acuan diambil dari prototipe (periode 7 hari, data seed yang sama),
 * supaya port logika SLA & riwayat pemegang terbukti identik.
 */
describe('buildDashboard — sama dengan prototipe', () => {
  it('CA (Dimas): worklist 7, lewat SLA 1, dikembalikan 1, antrian 11', () => {
    const vm = buildDashboard({user: sessionUser('ca'), cases, now, range});
    expect(vm.tier).toBe('T1');
    expect(tileValue(vm, 'current', 'worklist')).toBe('7');
    expect(tileValue(vm, 'current', 'over')).toBe('1');
    expect(tileValue(vm, 'current', 'returned')).toBe('1');
    expect(tileValue(vm, 'current', 'queue')).toBe('11');
    expect(tileValue(vm, 'period', 'per-day')).toBe('4,1');
    expect(tileValue(vm, 'period', 'sla')).toBe('69%');
    if (vm.tier === 'T3') {
      throw new Error('tier salah');
    }
    expect(vm.alerts.map((a) => a.kind).join('')).toBe('badret');
    expect(vm.worklist.rows.slice(0, 3).map((r) => r.id)).toEqual([
      'L-183095',
      'L-183058',
      'L-183093',
    ]);
  });

  it('CA Sec. Head: 19 worklist, 13 peringatan, tabel tim CA', () => {
    const vm = buildDashboard({user: sessionUser('cash'), cases, now, range});
    if (vm.tier === 'T3') {
      throw new Error('tier salah');
    }
    expect(tileValue(vm, 'current', 'worklist')).toBe('19');
    expect(tileValue(vm, 'current', 'over')).toBe('4');
    expect(tileValue(vm, 'current', 'returned')).toBe('3');
    expect(vm.alerts.map((a) => a.kind).join('')).toBe(
      'badbadbadbadbadwarnwarnwarnwarnwarnretretret',
    );
    expect(vm.team?.rows.map((r) => r.name)).toEqual([
      'Dimas Prakoso',
      'Sari Wulandari',
    ]);
  });

  it('Korwil Sulawesi: cakupan wilayah, pipeline 14 pengajuan', () => {
    const vm = buildDashboard({
      user: sessionUser('korwil2'),
      cases,
      now,
      range,
    });
    if (vm.tier === 'T3') {
      throw new Error('tier salah');
    }
    expect(tileValue(vm, 'current', 'worklist')).toBe('3');
    expect(tileValue(vm, 'current', 'over')).toBe('2');
    expect(vm.alerts.map((a) => a.kind).join('')).toBe('badbadret');
    expect(vm.pipeline?.active).toBe(14);
  });

  it('Admin (manajemen): 71 berjalan, 15 lewat SLA, tanpa peringatan worklist', () => {
    const vm = buildDashboard({user: sessionUser('adm'), cases, now, range});
    if (vm.tier !== 'T3') {
      throw new Error('tier salah');
    }
    expect(tileValue(vm, 'current', 'active')).toBe('71');
    expect(tileValue(vm, 'current', 'over')).toBe('15');
    expect(vm.alerts).toBeNull();
    expect(vm.myWorklist).toBeNull();
  });

  it('statistik keputusan seluruh tim: 184 keputusan, 82,6% dalam SLA', () => {
    const stats = decisionStats(decisionRows(cases, range), range);
    expect(stats.n).toBe(184);
    expect(stats.sla).toBeCloseTo(0.826087, 5);
  });

  it('periode sebelumnya punya panjang sama', () => {
    const [from, to] = previousRange(range);
    expect(to - from).toBe(range[1] - range[0]);
    expect(to).toBe(range[0]);
  });
});
