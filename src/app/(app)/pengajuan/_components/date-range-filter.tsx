'use client';

import {Input} from '@/components/atoms/input';
import {useUrlParams} from '@/lib/use-url-params';

/** Rentang tanggal pengajuan (?dari=&sampai=, format YYYY-MM-DD). */
export function DateRangeFilter({from, to}: {from: string; to: string}) {
  const {update} = useUrlParams();
  return (
    <div className="row mb-3" style={{gap: 8, flexWrap: 'wrap'}}>
      <label className="sm" htmlFor="ap-from">
        Diajukan
      </label>
      <Input
        id="ap-from"
        type="date"
        size="sm"
        style={{width: 'auto'}}
        value={from}
        max={to || undefined}
        onChange={(event) => update({dari: event.target.value, hal: null})}
      />
      <span className="sm mut">s/d</span>
      <Input
        type="date"
        size="sm"
        aria-label="Sampai tanggal"
        style={{width: 'auto'}}
        value={to}
        min={from || undefined}
        onChange={(event) => update({sampai: event.target.value, hal: null})}
      />
    </div>
  );
}
