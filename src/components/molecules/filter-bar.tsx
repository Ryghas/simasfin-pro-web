'use client';

import {Button} from '@/components/atoms/button';
import {SearchIcon} from '@/components/atoms/icons';
import {Input, Select} from '@/components/atoms/input';
import {useUrlParams} from '@/lib/use-url-params';

export interface SelectFilterDef {
  /** Nama parameter URL. */
  key: string;
  label: string;
  options: {value: string; label: string}[];
}

interface FilterBarProps {
  searchPlaceholder: string;
  selects: SelectFilterDef[];
  /** Parameter URL lain yang ikut dihapus "Hapus filter" (mis. rentang tanggal). */
  extraKeys?: string[];
  testId?: string;
}

/**
 * Bar filter daftar (.filters di prototipe). Nilainya ada di URL, jadi
 * penyaringan dihitung di server; setiap perubahan kembali ke halaman 1.
 */
export function FilterBar({
  searchPlaceholder,
  selects,
  extraKeys = [],
  testId,
}: FilterBarProps) {
  const {searchParams, update} = useUrlParams();
  const keys = ['q', ...selects.map((s) => s.key), ...extraKeys];
  const hasFilter = keys.some((key) => searchParams.get(key));
  const set = (key: string, value: string) => update({[key]: value, hal: null});

  return (
    <div className="filters" data-testid={testId}>
      <div className="search">
        <SearchIcon />
        <Input
          // key memaksa nilai awal ikut berubah saat filter dihapus.
          key={searchParams.get('q') ?? ''}
          type="search"
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
          defaultValue={searchParams.get('q') ?? ''}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              set('q', event.currentTarget.value.trim());
            }
          }}
          onBlur={(event) => {
            const value = event.currentTarget.value.trim();
            if (value !== (searchParams.get('q') ?? '')) {
              set('q', value);
            }
          }}
        />
      </div>
      {selects.map((def) => (
        <Select
          key={def.key}
          aria-label={def.label}
          value={searchParams.get(def.key) ?? ''}
          onChange={(event) => set(def.key, event.target.value)}>
          <option value="">{def.label}: semua</option>
          {def.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      ))}
      {hasFilter ? (
        <Button
          variant="neutral"
          size="sm"
          onClick={() =>
            update(Object.fromEntries([...keys, 'hal'].map((k) => [k, null])))
          }>
          Hapus filter
        </Button>
      ) : null}
    </div>
  );
}
