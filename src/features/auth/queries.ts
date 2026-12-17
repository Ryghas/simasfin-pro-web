import 'server-only';

import {redirect} from 'next/navigation';
import {cache} from 'react';

import {readSession} from '@/lib/auth/session';

import {findDemoUserByKey} from './demo-users';
import {ROLE_LABEL, scopeLabel, type SessionUser} from './schema';

/**
 * Pengguna yang sedang masuk. Membaca cookie, jadi pemanggilnya wajib berada
 * di dalam <Suspense>. Tanpa sesi valid → redirect ke /login.
 * Dibungkus cache() React supaya sidebar & topbar berbagi satu pembacaan per request.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser> => {
  const session = await readSession();
  const user = session ? findDemoUserByKey(session.userKey) : null;
  if (!session || !user) {
    redirect('/login');
  }
  return {
    key: user.key,
    name: user.name,
    nik: user.nik,
    role: user.role,
    roleLabel: ROLE_LABEL[user.role],
    scope: scopeLabel(user),
    loginAt: new Date(session.issuedAt).toISOString(),
  };
});
