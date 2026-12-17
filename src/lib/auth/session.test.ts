import {describe, expect, it} from 'vitest';

import {decodeSession, encodeSession, readAuthConfig} from './session';

const SECRET = 'x'.repeat(32);

describe('readAuthConfig', () => {
  it('menolak bila DEMO_AUTH tidak true', () => {
    const config = readAuthConfig({SESSION_SECRET: SECRET});
    expect(config.ok).toBe(false);
  });

  it('menolak SESSION_SECRET yang terlalu pendek', () => {
    const config = readAuthConfig({DEMO_AUTH: 'true', SESSION_SECRET: 'abc'});
    expect(config).toEqual({
      ok: false,
      issue: expect.stringContaining('SESSION_SECRET'),
    });
  });

  it('menerima konfigurasi lengkap', () => {
    expect(readAuthConfig({DEMO_AUTH: 'true', SESSION_SECRET: SECRET})).toEqual(
      {ok: true, secret: SECRET},
    );
  });
});

describe('encodeSession / decodeSession', () => {
  const now = Date.UTC(2026, 11, 17, 8);

  it('membaca kembali sesi yang ditandatangani', () => {
    const value = encodeSession({userKey: 'ca', issuedAt: now}, SECRET);
    expect(decodeSession(value, SECRET, now + 1000)).toEqual({
      userKey: 'ca',
      issuedAt: now,
    });
  });

  it('menolak sesi yang diubah (ganti peran)', () => {
    const value = encodeSession({userKey: 'ca', issuedAt: now}, SECRET);
    const tampered = value.replace(/^ca\./, 'adm.');
    expect(decodeSession(tampered, SECRET, now)).toBeNull();
  });

  it('menolak sesi dengan secret lain', () => {
    const value = encodeSession({userKey: 'ca', issuedAt: now}, SECRET);
    expect(decodeSession(value, 'y'.repeat(32), now)).toBeNull();
  });

  it('menolak sesi lebih dari 8 jam', () => {
    const value = encodeSession({userKey: 'ca', issuedAt: now}, SECRET);
    expect(decodeSession(value, SECRET, now + 8 * 3600 * 1000 + 1)).toBeNull();
  });

  it('menolak format rusak', () => {
    expect(decodeSession('bukan-sesi', SECRET, now)).toBeNull();
  });
});
