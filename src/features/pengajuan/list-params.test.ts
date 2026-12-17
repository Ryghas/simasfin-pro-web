import {describe, expect, it} from 'vitest';

import {getCases} from './queries';
import {
  applyCaseFilter,
  CaseFilterSchema,
  PageParamsSchema,
  paginate,
} from './list-params';

const {now, cases} = getCases();

describe('CaseFilterSchema', () => {
  it('mengabaikan nilai kosong atau tidak valid dari URL', () => {
    expect(
      CaseFilterSchema.parse({q: '', produk: 'Kapal', sla: 'over', tahap: 'X'}),
    ).toEqual({
      q: undefined,
      produk: undefined,
      sla: 'over',
      tahap: undefined,
      rac: undefined,
      cabang: undefined,
      kembali: undefined,
    });
  });
});

describe('applyCaseFilter', () => {
  it('mencari nomor aplikasi atau nama tanpa peduli huruf besar', () => {
    const [first] = cases;
    const byId = applyCaseFilter(
      cases,
      CaseFilterSchema.parse({q: first.id.toLowerCase()}),
      now,
    );
    expect(byId.map((c) => c.id)).toContain(first.id);
  });

  it('menggabungkan beberapa filter sekaligus', () => {
    const result = applyCaseFilter(
      cases,
      CaseFilterSchema.parse({produk: 'Motor', rac: 'normal'}),
      now,
    );
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((c) => c.prod === 'Motor' && !c.dev)).toBe(true);
  });
});

describe('paginate', () => {
  const rows = Array.from({length: 23}, (_, i) => i);

  it('memotong per halaman dan menghitung jumlah halaman', () => {
    const page = paginate(
      rows,
      PageParamsSchema.parse({hal: '3', baris: '10'}),
    );
    expect(page).toMatchObject({rows: [20, 21, 22], pages: 3, page: 3});
  });

  it('menjepit halaman di luar jangkauan dan "Semua" tanpa potong', () => {
    expect(paginate(rows, {hal: 9, baris: 20}).page).toBe(2);
    expect(
      paginate(rows, PageParamsSchema.parse({baris: '0'})).rows,
    ).toHaveLength(23);
    expect(PageParamsSchema.parse({hal: '-1', baris: '7'})).toEqual({
      hal: 1,
      baris: 10,
    });
  });
});
