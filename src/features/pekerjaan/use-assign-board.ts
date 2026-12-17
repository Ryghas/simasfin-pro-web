'use client';

import {useState, useTransition} from 'react';

import {useToast} from '@/lib/use-toast';

import {assignCases} from './actions';

/**
 * VIEWMODEL client Assign ke CA: pilihan baris, dialog assign satu kasus,
 * konfirmasi tugaskan massal, dan hasil server action (toast).
 */
export function useAssignBoard({defaultCa}: {defaultCa: string | null}) {
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [single, setSingle] = useState<string | null>(null);
  const [bulkTo, setBulkTo] = useState(defaultCa ?? '');
  const [bulkConfirm, setBulkConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const toast = useToast();

  function run(ids: string[], to: string, onDone: () => void) {
    setError(null);
    startTransition(async () => {
      const result = await assignCases({ids, to});
      if (!result.ok) {
        // Tetap di dialog supaya pemakai tahu kenapa gagal.
        setError(result.error);
        return;
      }
      onDone();
      toast.show(result.message);
    });
  }

  function toggle(id: string, checked: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (checked) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  }

  return {
    selected,
    isPending,
    error,
    toast: toast.message,
    toggle,
    selectAll: (ids: string[], checked: boolean) =>
      setSelected(checked ? new Set(ids) : new Set()),
    clearSelection: () => setSelected(new Set()),
    single,
    openSingle: (id: string) => {
      setError(null);
      setSingle(id);
    },
    closeSingle: () => setSingle(null),
    assignSingle: (to: string) => {
      if (single) {
        run([single], to, () => setSingle(null));
      }
    },
    bulkTo,
    setBulkTo,
    bulkConfirm,
    askBulk: () => {
      setError(null);
      setBulkConfirm(true);
    },
    cancelBulk: () => setBulkConfirm(false),
    confirmBulk: () =>
      run([...selected], bulkTo, () => {
        setBulkConfirm(false);
        setSelected(new Set());
      }),
  };
}
