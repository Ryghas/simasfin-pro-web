import Link from 'next/link';
import type {ReactNode} from 'react';

import {ButtonLink} from '@/components/atoms/button';
import {InfoIcon} from '@/components/atoms/icons';
import {Pill} from '@/components/atoms/pill';
import type {
  DashboardVM,
  ManagementDashboard,
  PersonalDashboard,
} from '@/features/dashboard/view-model';
import {caseHref} from '@/features/pengajuan/case-view';
import {buildTestId} from '@/lib/test-id';

import {CaseTable} from '../../_components/case-table';
import {ClickableRow} from '../../_components/clickable-row';
import {SlaPill} from '../../_components/sla-pill';

import {AlertsCard} from './alerts-card';
import {Bars, Legend} from './bars';
import {KpiTiles} from './kpi-tiles';

const PAGE = 'dashboard';

function Definitions({items}: {items: [string, string][]}) {
  return (
    <details className="kdefs mt-3">
      <summary className="sm">Cara hitung angka di dashboard ini</summary>
      <ul className="sm">
        {items.map(([label, text]) => (
          <li key={label}>
            <b>{label}</b>: {text}
          </li>
        ))}
      </ul>
    </details>
  );
}

function CardHeader({title, action}: {title: string; action?: ReactNode}) {
  return (
    <div className="ch">
      <h2>{title}</h2>
      {action ? <span style={{marginLeft: 'auto'}}>{action}</span> : null}
    </div>
  );
}

function PersonalView({data}: {data: PersonalDashboard}) {
  return (
    <>
      <KpiTiles title="Saat ini" tiles={data.current} />
      <KpiTiles title="Periode terpilih" tiles={data.period} />
      <AlertsCard alerts={data.alerts} />
      <section
        className="card"
        data-testid={buildTestId(PAGE, 'card', 'worklist')}>
        <CardHeader
          title="Worklist saya"
          action={
            <Link href="/pekerjaan/worklist" className="lnk sm">
              Lihat semua ({data.worklist.total})
            </Link>
          }
        />
        <CaseTable rows={data.worklist.rows} empty="Worklist kosong." />
      </section>
      <section className="card pad mt-4">
        <h2>Hasil keputusan saya di periode ini</h2>
        <Bars bars={data.results} empty="Belum ada keputusan di periode ini." />
      </section>
      {data.team ? (
        <section
          className="card mt-4"
          data-testid={buildTestId(PAGE, 'table', 'team')}>
          <CardHeader
            title="Tim CA"
            action={
              <Link href="/pekerjaan/antrian" className="lnk sm">
                Buka Assign ke CA
              </Link>
            }
          />
          <div className="tw">
            <table className="tbl compact">
              <thead>
                <tr>
                  <th>CA</th>
                  <th>Status</th>
                  <th className="r">Worklist</th>
                  <th className="r">Lewat SLA</th>
                  <th className="r">Diputus</th>
                  <th className="r">Dalam SLA</th>
                  <th className="r">Rasio RFU</th>
                </tr>
              </thead>
              <tbody>
                {data.team.rows.map((row) => (
                  <ClickableRow
                    key={row.key}
                    href={`/pekerjaan/antrian?ca=${row.key}`}>
                    <td>
                      <b>{row.name}</b>
                    </td>
                    <td>
                      {row.onLeave ? (
                        <Pill tone="amber" size="xs">
                          Cuti
                        </Pill>
                      ) : (
                        <Pill tone="green" size="xs">
                          Aktif
                        </Pill>
                      )}
                    </td>
                    <td className="num r">{row.worklist}</td>
                    <td className="num r">{row.over}</td>
                    <td className="num r">{row.decided}</td>
                    <td
                      className={`num r ${row.slaBelowTarget ? 'bad-t' : ''}`}>
                      {row.sla}
                    </td>
                    <td
                      className={`num r ${row.rfuAboveTarget ? 'bad-t' : ''}`}>
                      {row.rfu}
                    </td>
                  </ClickableRow>
                ))}
              </tbody>
            </table>
          </div>
          <div className="xs mut" style={{padding: '8px 16px 14px'}}>
            Antrian CA belum diambil: <b>{data.team.queue}</b> · angka diputus
            dan rasio memakai periode terpilih; merah bila di bawah target
            masing-masing CA.
          </div>
        </section>
      ) : null}
      {data.pipeline ? (
        <section
          className="card pad mt-4"
          data-testid={buildTestId(PAGE, 'card', 'pipeline')}>
          <div className="row" style={{justifyContent: 'space-between'}}>
            <h2 className="m-0">Pipeline {data.pipeline.scope}</h2>
            <span className="sm mut">
              {data.pipeline.active} pengajuan berjalan
              {data.pipeline.extra ? ` · ${data.pipeline.extra}` : ''}
            </span>
          </div>
          <div className="mt-3">
            <Bars
              bars={data.pipeline.bars}
              empty="Tidak ada pengajuan berjalan."
            />
          </div>
        </section>
      ) : null}
      <Definitions items={data.definitions} />
    </>
  );
}

function ManagementView({data}: {data: ManagementDashboard}) {
  return (
    <>
      {data.myWorklist ? (
        <div className="note n-info mb-4">
          <InfoIcon />
          <div>
            Worklist Anda: <b>{data.myWorklist.total}</b> kasus
            {data.myWorklist.over ? (
              <>
                , <b>{data.myWorklist.over}</b> lewat SLA
              </>
            ) : null}
            .
          </div>
          <ButtonLink
            href="/pekerjaan/worklist"
            variant="outline"
            size="sm"
            style={{marginLeft: 'auto'}}>
            Buka worklist
          </ButtonLink>
        </div>
      ) : null}
      {data.alerts ? <AlertsCard alerts={data.alerts} /> : null}
      <KpiTiles title="Saat ini" tiles={data.current} />
      <KpiTiles title="Periode terpilih" tiles={data.period} />
      <div className="g2c mt-4">
        <section
          className="card pad"
          data-testid={buildTestId(PAGE, 'card', 'stages')}>
          <h2>Pengajuan per tahap</h2>
          <Legend
            items={[
              {label: 'Dalam SLA', color: 'var(--green)'},
              {label: 'Mendekati', color: 'var(--near)'},
              {label: 'Lewat SLA', color: 'var(--orange)'},
            ]}
          />
          <Bars bars={data.stages} empty="Tidak ada pengajuan berjalan." />
          <p className="sm mut" style={{margin: '12px 0 0'}}>
            Klik nama tahap untuk membuka daftarnya.
          </p>
        </section>
        <section
          className="card"
          data-testid={buildTestId(PAGE, 'table', 'oldest')}>
          <CardHeader
            title="Paling lama menunggu"
            action={
              <Link href="/laporan/pipeline-tat" className="lnk sm">
                Lihat laporan TAT
              </Link>
            }
          />
          <div className="tw">
            <table className="tbl compact">
              <thead>
                <tr>
                  <th>Aplikasi</th>
                  <th>Tahap</th>
                  <th>Pemegang</th>
                  <th>SLA</th>
                </tr>
              </thead>
              <tbody>
                {data.oldest.map((row) => (
                  <ClickableRow key={row.id} href={caseHref(row.id)}>
                    <td>
                      <Link href={caseHref(row.id)} className="rowfill">
                        <b className="num idl">{row.id}</b>
                      </Link>
                      <div className="sm mut">{row.name}</div>
                    </td>
                    <td>{row.stage}</td>
                    <td className="sm">{row.holder}</td>
                    <td>
                      <SlaPill sla={row.sla} />
                    </td>
                  </ClickableRow>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
      <section
        className="card pad mt-4"
        data-testid={buildTestId(PAGE, 'card', 'source')}>
        <div
          className="row"
          style={{justifyContent: 'space-between', marginBottom: 12}}>
          <h2 style={{margin: 0}}>Sumber &amp; tipe approval</h2>
          <span className="sm mut">{data.source.caption}</span>
        </div>
        <div className="g2c">
          <div>
            <div className="sec-t">Type of submission</div>
            <Legend
              items={[
                {label: 'Showroom', color: 'var(--blue)'},
                {label: 'CMO', color: 'var(--near)'},
              ]}
            />
            <Bars bars={data.source.submission} />
          </div>
          <div>
            <div className="sec-t">Type of approval</div>
            <Bars bars={data.source.approval} />
            <p className="xs mut" style={{margin: '8px 0 0'}}>
              Ditentukan CheckEligibility saat Precheck: repeat order, scoring
              GREEN, tanpa deviasi, kolektibilitas 1. Pokok hutang ≤ Rp30 jt
              Instant (final di CA Sec. Head), ≤ Rp150 jt Quick (maksimal BM).
            </p>
          </div>
        </div>
      </section>
      <Definitions items={data.definitions} />
    </>
  );
}

export function DashboardView({data}: {data: DashboardVM}) {
  return data.tier === 'T3' ? (
    <ManagementView data={data} />
  ) : (
    <PersonalView data={data} />
  );
}
