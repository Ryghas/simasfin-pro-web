'use client';

import {useCallback, useEffect, useRef, useState} from 'react';

const TOAST_MS = 3600;

/** State toast satu layar: tampil beberapa detik, pesan baru menggantikan yang lama. */
export function useToast() {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const show = useCallback((next: string) => {
    clearTimeout(timer.current);
    setMessage(next);
    timer.current = setTimeout(() => setMessage(null), TOAST_MS);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  return {message, show};
}
