import Link from 'next/link';
import type {ReactNode} from 'react';

import {Pill} from '@/components/atoms/pill';
import {caseHref, type CaseRowVM} from '@/features/pengajuan/case-view';

import {ClickableRow} from './clickable-row';
import {SlaPill} from './sla-pill';

/** Tabel daftar pengajuan standar (Aplikasi, SLA, Produk, ...), dari prototipe. */
export function CaseTable({
  rows,
  empty,
  testId,
}: {
  rows: CaseRowVM[];
  empty: ReactNode;
  testId?: string;
}) {
  return (
    <div className="tw">
      <table className="tbl" data-testid={testId}>
        <thead>
          <tr>
            <th>Aplikasi</th>
            <th>SLA</th>
            <th>Produk</th>
            <th>Cabang</th>
            <th className="r">Pokok hutang</th>
            <th>RAC</th>
            <th>Rekomendasi CA</th>
          </tr>
        </thead>
        <tbody>
          {rows.length ? (
            rows.map((row) => (
              <ClickableRow key={row.id} href={caseHref(row.id)}>
                <td className="nw">
                  <Link href={caseHref(row.id)} className="rowfill">
                    <b className="num idl">{row.id}</b>
                  </Link>
                  <div className="sm mut">{row.name}</div>
                  {row.returnedFrom ? (
                    <Pill
                      tone="amber"
                      size="xs"
                      title={row.returnTitle ?? undefined}>
                      ↩ dari {row.returnedFrom}
                    </Pill>
                  ) : null}
                </td>
                <td>
                  <SlaPill sla={row.sla} />
                  <div className="xs mut" style={{marginTop: 3}}>
                    masuk {row.inAt}
                  </div>
                </td>
                <td>
                  {row.product}
                  <div className="xs mut">{row.tx}</div>
                </td>
                <td className="sm">{row.branch}</td>
                <td className="num r nw">{row.principal}</td>
                <td>
                  {row.deviation ? (
                    <Pill tone="amber">Deviasi</Pill>
                  ) : (
                    <Pill tone="green">Normal</Pill>
                  )}
                </td>
                <td>
                  {row.caRecommendation ? (
                    <Pill
                      tone={
                        row.caRecommendation === 'RECOMMENDED' ? 'green' : 'red'
                      }>
                      {row.caRecommendation === 'RECOMMENDED'
                        ? 'Rekomendasi'
                        : 'Tidak rekomendasi'}
                    </Pill>
                  ) : (
                    <span className="mut">–</span>
                  )}
                </td>
              </ClickableRow>
            ))
          ) : (
            <tr>
              <td colSpan={7} className="empty">
                {empty}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
