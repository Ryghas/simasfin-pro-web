'use server';

import {redirect} from 'next/navigation';

import {createSession, deleteSession, readAuthConfig} from '@/lib/auth/session';

import {DEMO_PASSWORD, findDemoUserByNik} from './demo-users';
import {LoginSchema, type LoginState} from './schema';

export async function login(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const nik = String(formData.get('nik') ?? '').trim();
  const password = String(formData.get('password') ?? '');

  if (!nik && !password) {
    return {error: 'NIK dan kata sandi wajib diisi.', field: 'nik', nik};
  }
  const parsed = LoginSchema.safeParse({nik, password});
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue?.path[0] === 'password' ? 'password' : 'nik';
    return {error: issue?.message ?? 'Isian tidak valid.', field, nik};
  }

  const config = readAuthConfig();
  if (!config.ok) {
    return {error: config.issue, field: null, nik};
  }

  const user = findDemoUserByNik(parsed.data.nik);
  if (!user || parsed.data.password !== DEMO_PASSWORD) {
    return {error: 'NIK atau kata sandi salah.', field: 'nik', nik};
  }

  await createSession(user.key, config.secret);
  redirect('/dashboard');
}

export async function logout() {
  await deleteSession();
  redirect('/login?keluar=1');
}
