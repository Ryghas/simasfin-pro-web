import {describe, expect, it} from 'vitest';

import {cx} from './class-names';

describe('cx', () => {
  it('menggabungkan class dan membuang nilai kosong', () => {
    expect(cx('btn', false, 'btn-p', undefined, null, '', 'sm')).toBe(
      'btn btn-p sm',
    );
  });
});
