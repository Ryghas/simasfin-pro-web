import {describe, expect, it} from 'vitest';

import {buildTestId, isValidTestId, resolveTestIdType} from './test-id';

describe('buildTestId', () => {
  it('menghasilkan format page_type_name', () => {
    expect(buildTestId('login', 'btn', 'submit')).toBe('login_btn_submit');
  });

  it('menormalisasi spasi, huruf besar, dan tanda baca', () => {
    expect(buildTestId('Order Form', 'input', 'Nomor-HP ')).toBe(
      'order_form_input_nomor_hp',
    );
  });

  it('memetakan alias tipe ke bentuk kanonik', () => {
    expect(buildTestId('login', 'button', 'submit')).toBe('login_btn_submit');
    expect(buildTestId('login', 'checkbox', 'remember')).toBe(
      'login_chk_remember',
    );
    expect(buildTestId('login', 'label', 'error')).toBe('login_lbl_error');
  });

  it('hasilnya selalu lolos isValidTestId', () => {
    expect(
      isValidTestId(buildTestId('Home Page', 'card', 'Backend Status')),
    ).toBe(true);
  });
});

describe('resolveTestIdType', () => {
  it('melempar error untuk tipe tak dikenal bila strict', () => {
    expect(() => resolveTestIdType('buton', true)).toThrow(
      'Tipe test id tidak dikenal',
    );
  });

  it('mengembalikan token apa adanya bila tidak strict', () => {
    expect(resolveTestIdType('Custom Type')).toBe('custom_type');
  });
});

describe('isValidTestId', () => {
  it.each(['login_btn_submit', 'nav_dashboard'])('menerima %s', (id) => {
    expect(isValidTestId(id)).toBe(true);
  });

  it.each(['Login_btn', 'login-btn-submit', '_login', 'login__btn'])(
    'menolak %s',
    (id) => {
      expect(isValidTestId(id)).toBe(false);
    },
  );
});
