'use client';

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';

const STORAGE_KEY = 'sp-nav-collapsed';
const MOBILE_QUERY = '(max-width: 900px)';

interface ShellState {
  /** Desktop: sidebar diciutkan jadi rail ikon. */
  collapsed: boolean;
  /** Mobile (≤900px): sidebar sedang terbuka di atas konten. */
  mobileOpen: boolean;
  isMobile: boolean;
  toggleNav: () => void;
  closeMobileNav: () => void;
}

const ShellContext = createContext<ShellState | null>(null);

const COLLAPSE_EVENT = 'sp-nav-collapsed-change';

function readCollapsed() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    // localStorage bisa diblokir (mode privat); pakai bawaan lebar.
    return false;
  }
}

function writeCollapsed(value: boolean) {
  try {
    window.localStorage.setItem(STORAGE_KEY, value ? '1' : '0');
  } catch {
    // abaikan: status ciut hanya tidak diingat.
  }
  window.dispatchEvent(new Event(COLLAPSE_EVENT));
}

function subscribeCollapsed(onChange: () => void) {
  window.addEventListener(COLLAPSE_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(COLLAPSE_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

function subscribeMobile(onChange: () => void) {
  const media = window.matchMedia(MOBILE_QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

const readMobile = () => window.matchMedia(MOBILE_QUERY).matches;
const serverFalse = () => false;

/**
 * VIEWMODEL kerangka aplikasi: status sidebar. Kelas di <body> dipertahankan
 * karena CSS desain (body.collapsed / body.navopen) bergantung padanya.
 */
export function ShellProvider({children}: {children: ReactNode}) {
  const collapsed = useSyncExternalStore(
    subscribeCollapsed,
    readCollapsed,
    serverFalse,
  );
  const isMobile = useSyncExternalStore(
    subscribeMobile,
    readMobile,
    serverFalse,
  );
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    document.body.classList.toggle('collapsed', collapsed);
    document.body.classList.toggle('navopen', mobileOpen);
    return () => {
      document.body.classList.remove('collapsed', 'navopen');
    };
  }, [collapsed, mobileOpen]);

  const toggleNav = useCallback(() => {
    if (window.matchMedia(MOBILE_QUERY).matches) {
      setMobileOpen((open) => !open);
      return;
    }
    writeCollapsed(!readCollapsed());
  }, []);

  const closeMobileNav = useCallback(() => setMobileOpen(false), []);

  const value = useMemo(
    () => ({collapsed, mobileOpen, isMobile, toggleNav, closeMobileNav}),
    [collapsed, mobileOpen, isMobile, toggleNav, closeMobileNav],
  );

  return <ShellContext value={value}>{children}</ShellContext>;
}

export function useShell() {
  const state = use(ShellContext);
  if (!state) {
    throw new Error('useShell harus dipakai di dalam <ShellProvider>');
  }
  return state;
}

/** Sidebar tampil sebagai rail ikon (desktop ciut) atau tertutup (mobile). */
export function useNavHidden() {
  const {collapsed, mobileOpen, isMobile} = useShell();
  return isMobile ? !mobileOpen : collapsed;
}
