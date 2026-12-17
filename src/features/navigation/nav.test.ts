import {describe, expect, it} from 'vitest';

import {activeGroupId, buildNav} from './nav';

const labels = (role: Parameters<typeof buildNav>[0]) =>
  buildNav(role).map((group) => [
    group.label,
    group.items.map((item) => item.label),
  ]);

describe('buildNav', () => {
  it('CA: worklist + antrian, tanpa laporan & pengaturan', () => {
    expect(labels('CA')).toEqual([
      ['Dashboard', []],
      ['Pekerjaan Saya', ['Worklist', 'Antrian', 'Sudah Diproses']],
      ['Pengajuan', ['Semua Pengajuan']],
    ]);
  });

  it('CA Sec. Head: antrian berlabel "Assign ke CA" dan bisa atur cuti', () => {
    const nav = buildNav('CASH');
    const kerja = nav.find((group) => group.id === 'kerja');
    expect(kerja?.items.map((item) => item.label)).toContain('Assign ke CA');
    const set = nav.find((group) => group.id === 'set');
    expect(set?.items.map((item) => item.label)).toContain('Cuti & Delegasi');
    expect(set?.items.map((item) => item.label)).not.toContain(
      'Pointing Aplikasi',
    );
  });

  it('BM: ada Reassign, tanpa Antrian dan tanpa Pengaturan', () => {
    const nav = buildNav('BM');
    const kerja = nav.find((group) => group.id === 'kerja');
    expect(kerja?.items.map((item) => item.label)).toEqual([
      'Worklist',
      'Sudah Diproses',
      'Reassign',
    ]);
    expect(nav.some((group) => group.id === 'set')).toBe(false);
  });

  it('Admin: tanpa Pekerjaan Saya, ada Pointing Aplikasi', () => {
    const nav = buildNav('ADMIN');
    expect(nav.some((group) => group.id === 'kerja')).toBe(false);
    const set = nav.find((group) => group.id === 'set');
    expect(set?.items.map((item) => item.label)).toContain('Pointing Aplikasi');
  });

  it('Auditor: baca saja, tanpa Pekerjaan Saya', () => {
    expect(buildNav('AUDIT').map((group) => group.id)).toEqual([
      'dash',
      'peng',
      'lap',
      'set',
    ]);
  });
});

describe('activeGroupId', () => {
  const nav = buildNav('CASH');

  it('mengenali sub-menu', () => {
    expect(activeGroupId(nav, '/laporan/pipeline-tat')).toBe('lap');
  });

  it('detail pengajuan ikut grup Pengajuan', () => {
    expect(activeGroupId(nav, '/pengajuan/L-168103')).toBe('peng');
  });

  it('dashboard', () => {
    expect(activeGroupId(nav, '/dashboard')).toBe('dash');
  });
});
