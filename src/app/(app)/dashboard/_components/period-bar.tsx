'use client';

import {usePathname, useRouter, useSearchParams} from 'next/navigation';
import {useTransition} from 'react';

import {Input, Select} from '@/components/atoms/input';
import {PERIOD_OPTIONS, type PeriodKey} from '@/features/dashboard/period';
import {buildTestId} from '@/lib/test-id';

interface PeriodBarProps {
  periodKey: PeriodKey;
  /** Nilai input tanggal (YYYY-MM-DD) untuk rentang kustom. */
  from: string;
  to: string;
  /** "13 Okt 2026 – 20 Okt 2026" */
  rangeLabel: string;
}

/**
 * Pemilih periode. Status disimpan di URL (?periode=…) supaya bisa dibagikan
 * dan dihitung ulang di server, bukan di state client.
 */
export function PeriodBar({periodKey, from, to, rangeLabel}: PeriodBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  function update(next: Record<string, string>) {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(next).forEach(([key, value]) => params.set(key, value));
    if (params.get('periode') !== 'custom') {
      params.delete('dari');
      params.delete('sampai');
    }
    startTransition(() => {
      router.replace(`${pathname}?${params.toString()}`, {scroll: false});
    });
  }

  return (
    <div className="pbar" aria-busy={isPending}>
      <label className="sm" htmlFor="per-k">
        Periode
      </label>
      <Select
        size="sm"
        id="per-k"
        style={{width: 'auto'}}
        value={periodKey}
        onChange={(event) =>
          update(
            event.target.value === 'custom'
              ? {periode: 'custom', dari: from, sampai: to}
              : {periode: event.target.value},
          )
        }
        data-testid={buildTestId('dashboard', 'select', 'period')}>
        {PERIOD_OPTIONS.map(([key, label]) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </Select>
      {periodKey === 'custom' ? (
        <>
          <Input
            type="date"
            size="sm"
            style={{width: 'auto'}}
            aria-label="Dari tanggal"
            value={from}
            max={to}
            onChange={(event) =>
              event.target.value && update({dari: event.target.value})
            }
            data-testid={buildTestId('dashboard', 'input', 'period_from')}
          />
          <span className="sm mut">s/d</span>
          <Input
            type="date"
            size="sm"
            style={{width: 'auto'}}
            aria-label="Sampai tanggal"
            value={to}
            min={from}
            onChange={(event) =>
              event.target.value && update({sampai: event.target.value})
            }
            data-testid={buildTestId('dashboard', 'input', 'period_to')}
          />
        </>
      ) : null}
      <span className="xs mut">
        {rangeLabel} · tren dibanding periode sebelumnya dengan panjang sama
      </span>
    </div>
  );
}
