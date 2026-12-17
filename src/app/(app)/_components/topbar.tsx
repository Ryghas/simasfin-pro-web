'use client';

import {useEffect, useRef, useState} from 'react';

import {ChevronIcon, LeftIcon} from '@/components/ui/icons';
import {logout} from '@/features/auth/actions';
import {initials, type SessionUser} from '@/features/auth/schema';
import {buildTestId} from '@/lib/test-id';

import {ConfirmDialog} from './confirm-dialog';
import {useNavHidden, useShell} from './use-shell';

const PAGE = 'shell';

const LOGIN_TIME = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export function Topbar({user}: {user: SessionUser}) {
  const {toggleNav} = useShell();
  const navHidden = useNavHidden();
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }
    const onClick = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const toggleLabel = navHidden ? 'Lebarkan menu' : 'Ciutkan menu';

  return (
    <header id="topbar">
      <button
        type="button"
        className="tgl"
        onClick={toggleNav}
        aria-label={toggleLabel}
        title={toggleLabel}
        aria-expanded={!navHidden}
        aria-controls="sidebar"
        data-testid={buildTestId(PAGE, 'button', 'toggle_nav')}>
        <LeftIcon />
      </button>

      <div className="user">
        <div style={{position: 'relative'}} ref={menuRef}>
          <button
            type="button"
            className="ubtn"
            onClick={() => setMenuOpen((open) => !open)}
            aria-haspopup="true"
            aria-expanded={menuOpen}
            aria-label={`Menu akun ${user.name}`}
            data-testid={buildTestId(PAGE, 'button', 'user_menu')}>
            <span className="av">{initials(user.name)}</span>
            <span>
              <span className="n" style={{display: 'block'}}>
                {user.name}
              </span>
              <span className="s" style={{display: 'block'}}>
                {user.roleLabel}
              </span>
            </span>
            <span className="chv">
              <ChevronIcon />
            </span>
          </button>
          {menuOpen ? (
            <div className="um-pop" role="menu" aria-label="Menu akun">
              <div className="hd">
                <b>{user.name}</b>
                <span>
                  NIK {user.nik} · {user.roleLabel}
                </span>
                {user.scope ? <span>{user.scope}</span> : null}
                <span>
                  Masuk sejak {LOGIN_TIME.format(new Date(user.loginAt))}
                </span>
              </div>
              <button
                type="button"
                role="menuitem"
                className="out"
                onClick={() => {
                  setMenuOpen(false);
                  setConfirmOpen(true);
                }}
                data-testid={buildTestId(PAGE, 'button', 'logout')}>
                Keluar
              </button>
            </div>
          ) : null}
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Keluar dari SimasFin PRO?"
        confirmLabel="Keluar"
        onCancel={() => setConfirmOpen(false)}
        testId={buildTestId(PAGE, 'modal', 'logout')}
        confirmButton={({className, label}) => (
          <form action={logout}>
            <button
              type="submit"
              className={className}
              data-testid={buildTestId(PAGE, 'button', 'logout_confirm')}>
              {label}
            </button>
          </form>
        )}>
        <p className="mut" style={{margin: 0}}>
          Anda perlu masuk lagi untuk melanjutkan pekerjaan.
        </p>
      </ConfirmDialog>
    </header>
  );
}
