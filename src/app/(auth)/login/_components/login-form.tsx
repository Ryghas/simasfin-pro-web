'use client';

import {useActionState, useEffect, useRef, useState} from 'react';

import {Button} from '@/components/atoms/button';
import {InfoIcon, WarnIcon} from '@/components/atoms/icons';
import {Input} from '@/components/atoms/input';
import {login} from '@/features/auth/actions';
import type {LoginState} from '@/features/auth/schema';
import {buildTestId} from '@/lib/test-id';

const PAGE = 'login';

export interface DemoAccount {
  key: string;
  name: string;
  nik: string;
  roleLabel: string;
  scope: string | null;
}

interface LoginFormProps {
  info: string | null;
  demoAccounts: DemoAccount[];
  demoPassword: string;
}

const INITIAL: LoginState = {error: null, field: null, nik: ''};

export function LoginForm({info, demoAccounts, demoPassword}: LoginFormProps) {
  const [state, action, isPending] = useActionState(login, INITIAL);
  const [nik, setNik] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const nikRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);

  // Setelah gagal, fokus ke field yang salah supaya pembaca layar langsung tahu.
  useEffect(() => {
    if (state.field === 'password') {
      passwordRef.current?.focus();
    } else if (state.field === 'nik') {
      nikRef.current?.focus();
    }
  }, [state]);

  const errorId = state.error ? 'lg-err' : undefined;

  return (
    <div className="lg-card" data-testid={buildTestId(PAGE, 'card', 'form')}>
      <h1>Masuk</h1>
      <p className="sub">Gunakan NIK karyawan dan kata sandi Anda.</p>
      {info && !state.error ? (
        <div
          className="lg-msg info"
          role="status"
          data-testid={buildTestId(PAGE, 'alert', 'info')}>
          <InfoIcon />
          <span>{info}</span>
        </div>
      ) : null}
      <form
        action={action}
        noValidate
        data-testid={buildTestId(PAGE, 'form', 'login')}>
        {state.error ? (
          <div
            className="lg-msg bad"
            role="alert"
            id="lg-err"
            data-testid={buildTestId(PAGE, 'alert', 'error')}>
            <WarnIcon />
            <span>{state.error}</span>
          </div>
        ) : null}
        <div className="fld">
          <label htmlFor="lg-nik">
            NIK <span className="req">*</span>
          </label>
          <Input
            ref={nikRef}
            className="num"
            id="lg-nik"
            name="nik"
            inputMode="numeric"
            autoComplete="username"
            aria-required="true"
            aria-invalid={state.field === 'nik' || undefined}
            aria-describedby={state.field === 'nik' ? errorId : undefined}
            value={nik}
            onChange={(event) => setNik(event.target.value)}
            data-testid={buildTestId(PAGE, 'input', 'nik')}
          />
        </div>
        <div className="fld">
          <label htmlFor="lg-pw">
            Kata sandi <span className="req">*</span>
          </label>
          <div className="lg-pw">
            <Input
              ref={passwordRef}
              id="lg-pw"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              aria-required="true"
              aria-invalid={state.field === 'password' || undefined}
              aria-describedby={
                state.field === 'password' ? errorId : undefined
              }
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              data-testid={buildTestId(PAGE, 'input', 'password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((shown) => !shown)}
              aria-pressed={showPassword}
              aria-label="Tampilkan kata sandi"
              data-testid={buildTestId(PAGE, 'button', 'toggle_password')}>
              {showPassword ? 'Sembunyikan' : 'Tampilkan'}
            </button>
          </div>
        </div>
        <Button
          ref={submitRef}
          type="submit"
          disabled={isPending}
          data-testid={buildTestId(PAGE, 'button', 'submit')}>
          {isPending ? 'Memproses…' : 'Masuk'}
        </Button>
      </form>
      <div className="lg-help">
        Lupa kata sandi atau akun terkunci? Hubungi IT Helpdesk.
      </div>
      <details
        className="lg-demo"
        open
        data-testid={buildTestId(PAGE, 'list', 'demo_accounts')}>
        <summary>Akun demo prototipe</summary>
        <div className="hint">
          Klik salah satu untuk mengisi NIK dan kata sandi demo (
          <b>{demoPassword}</b>). Semua akun fiktif.
        </div>
        <ul>
          {demoAccounts.map((account) => (
            <li key={account.key}>
              <button
                type="button"
                onClick={() => {
                  setNik(account.nik);
                  setPassword(demoPassword);
                  submitRef.current?.focus();
                }}
                data-testid={buildTestId(
                  PAGE,
                  'button',
                  `demo_${account.key}`,
                )}>
                <span>
                  {account.name} <span className="r num">· {account.nik}</span>
                </span>
                <span className="r">
                  {account.roleLabel}
                  {account.scope ? ` · ${account.scope}` : ''}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
