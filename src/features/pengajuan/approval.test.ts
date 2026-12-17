import {describe, expect, it} from 'vitest';

import {approvalChain, finalApprover, fullPath, racItems} from './approval';
import sample from './data/sample-cases.json';
import {CaseFileSchema} from './schema';

const {cases} = CaseFileSchema.parse(sample);

describe('jenjang persetujuan', () => {
  it('jenjang final sama dengan catatan prototipe (fin0) untuk semua kasus', () => {
    const withFin0 = cases.filter((c) => c.fin0);
    const mismatched = withFin0
      .filter((c) => finalApprover(c) !== c.fin0)
      .map((c) => `${c.id}: ${finalApprover(c)} ≠ ${c.fin0}`);
    expect(withFin0.length).toBeGreaterThan(70);
    expect(mismatched).toEqual([]);
  });

  it('alur lengkap diawali pemeriksaan sistem dan diakhiri pencairan', () => {
    const [first] = cases;
    const path = fullPath(first);
    expect(path.slice(0, 3)).toEqual(
      first.prod === 'Mobil'
        ? ['PRECHECK', 'DATA', 'COO']
        : ['RISK', 'SCORE', 'DATA'],
    );
    expect(path.at(-1)).toBe('DISB');
    expect(path).toEqual(expect.arrayContaining(approvalChain(first)));
  });
});

describe('RAC', () => {
  it('kasus deviasi punya minimal satu kriteria yang tidak lolos', () => {
    const deviations = cases.filter((c) => c.dev);
    expect(deviations.length).toBeGreaterThan(0);
    const allPass = deviations.filter((c) =>
      racItems(c).every((item) => item.state === 'ok'),
    );
    expect(allPass.map((c) => c.id)).toEqual([]);
  });
});
