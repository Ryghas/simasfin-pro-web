import 'server-only';

import {createHmac, timingSafeEqual} from 'node:crypto';

import {io} from 'next/cache';
import {cookies} from 'next/headers';

import {SESSION_COOKIE} from './session-cookie';

export {SESSION_COOKIE};
/** Sesi demo berlaku 8 jam (satu hari kerja). */
const SESSION_TTL_SECONDS = 8 * 60 * 60;

export type AuthConfig =
  {ok: true; secret: string} | {ok: false; issue: string};

/**
 * Login demo sengaja harus diaktifkan eksplisit: tanpa flag ini, siapa pun
 * bisa masuk sebagai peran apa pun dengan kata sandi demo.
 */
export function readAuthConfig(
  source: Record<string, string | undefined> = process.env,
): AuthConfig {
  if (source.DEMO_AUTH !== 'true') {
    return {
      ok: false,
      issue:
        'Login belum aktif. Isi DEMO_AUTH=true dan SESSION_SECRET di .env.local (khusus lingkungan dev/demo).',
    };
  }
  const secret = source.SESSION_SECRET ?? '';
  if (secret.length < 32) {
    return {
      ok: false,
      issue: 'SESSION_SECRET minimal 32 karakter. Periksa .env.local.',
    };
  }
  return {ok: true, secret};
}

function sign(payload: string, secret: string) {
  return createHmac('sha256', secret).update(payload).digest('base64url');
}

export interface SessionPayload {
  userKey: string;
  issuedAt: number;
}

export function encodeSession(payload: SessionPayload, secret: string) {
  const body = `${payload.userKey}.${payload.issuedAt}`;
  return `${body}.${sign(body, secret)}`;
}

export function decodeSession(
  value: string,
  secret: string,
  now: number = Date.now(),
): SessionPayload | null {
  const parts = value.split('.');
  if (parts.length !== 3) {
    return null;
  }
  const [userKey, issued, signature] = parts;
  const expected = Buffer.from(sign(`${userKey}.${issued}`, secret));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    return null;
  }
  const issuedAt = Number(issued);
  if (
    !Number.isFinite(issuedAt) ||
    now - issuedAt > SESSION_TTL_SECONDS * 1000
  ) {
    return null;
  }
  return {userKey, issuedAt};
}

export async function readSession(): Promise<SessionPayload | null> {
  // Baca cookie SEBELUM cek konfigurasi: cookie menandai halaman sebagai
  // per-request. Kalau dicek terbalik, build tanpa env (CI, Vercel tanpa
  // SESSION_SECRET saat build) mengira halaman statis dan membekukannya
  // sebagai redirect ke /login.
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  const config = readAuthConfig();
  if (!config.ok || !value) {
    return null;
  }
  // Cek kedaluwarsa butuh jam sekarang: tandai sebagai IO supaya tidak
  // ikut prerender (runtime prefetch) — tanpa ini Next melempar
  // "unstable value Date.now()" di log.
  await io();
  return decodeSession(value, config.secret);
}

export async function createSession(userKey: string, secret: string) {
  const value = encodeSession({userKey, issuedAt: Date.now()}, secret);
  (await cookies()).set(SESSION_COOKIE, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function deleteSession() {
  (await cookies()).delete(SESSION_COOKIE);
}
