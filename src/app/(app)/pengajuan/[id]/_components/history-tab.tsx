import {Pill} from '@/components/atoms/pill';
import type {CaseDetailVM} from '@/features/pengajuan/case-detail';

const STEP_ICON = {done: '✓', ret: '↩', rej: '×', asg: '→'} as const;
const RESULT_COLOR = {
  rej: 'var(--bad)',
  ret: 'var(--ret)',
  done: 'var(--mut)',
  asg: 'var(--mut)',
} as const;

/** Tab Application Progress: pemegang aplikasi, catatan per peran, riwayat. */
export function HistoryTab({history}: {history: CaseDetailVM['history']}) {
  return (
    <div className="stack">
      {history.holds.length ? (
        <div>
          <div className="row" style={{justifyContent: 'space-between'}}>
            <div className="sec-t">Riwayat pemegang aplikasi</div>
            <span className="xs mut">
              {history.people.length} orang pernah memegang:{' '}
              {history.people.join(', ')}
            </span>
          </div>
          <div className="tw">
            <table className="tbl compact hold">
              <thead>
                <tr>
                  <th>Tahap · pemegang</th>
                  <th>Masuk lewat</th>
                  <th>Waktu</th>
                  <th className="r">Lama</th>
                  <th>Hasil</th>
                </tr>
              </thead>
              <tbody>
                {history.holds.map((row, index) => (
                  <tr
                    key={`${row.start}-${index}`}
                    className={row.kind === 'sys' ? 'sysrow' : undefined}
                    style={
                      row.current ? {background: 'var(--blue-s)'} : undefined
                    }>
                    <td>
                      <div className="xs mut">{row.stage}</div>
                      {row.kind === 'queue' ? (
                        <Pill size="xs">Antrian CA</Pill>
                      ) : row.kind === 'sys' ? (
                        <span className="sm">{row.holder}</span>
                      ) : (
                        <>
                          <b>{row.holder}</b>{' '}
                          <span className="xs mut">{row.role}</span>
                        </>
                      )}
                    </td>
                    <td className="sm">{row.how}</td>
                    <td className="xs num nw">
                      {row.start}
                      <div className="mut">
                        {row.current ? (
                          <Pill tone="blue" size="xs">
                            Sedang dipegang
                          </Pill>
                        ) : row.end ? (
                          `s/d ${row.end}`
                        ) : null}
                      </div>
                    </td>
                    <td className="num r nw sm">{row.duration}</td>
                    <td className="sm">
                      {row.result ? (
                        <span className={row.isReturn ? 'ret-t' : undefined}>
                          {row.result}
                        </span>
                      ) : (
                        '–'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
      <div>
        <div className="sec-t">Notes per peran</div>
        <dl className="kv">
          {history.notes.map(([label, value]) => (
            <div key={label} style={{display: 'contents'}}>
              <dt>{label}</dt>
              <dd>{value || <span className="mut">Belum diisi</span>}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div>
        <div className="row" style={{justifyContent: 'space-between'}}>
          <div className="sec-t">Application progress</div>
          <div className="legend xs">
            <span>
              <i style={{background: 'var(--green)'}} />
              Keputusan
            </span>
            <span>
              <i style={{background: 'var(--ret-c)'}} />
              Dikembalikan
            </span>
            <span>
              <i style={{background: 'var(--orange)'}} />
              Ditolak
            </span>
            <span>
              <i style={{background: 'var(--blue)'}} />
              Penugasan
            </span>
          </div>
        </div>
        <ul className="steps">
          {history.timeline.map((entry, index) => (
            <li key={`${entry.at}-${index}`} className={entry.kind}>
              <span className="d">{STEP_ICON[entry.kind]}</span>
              <div className="t">
                {entry.step}
                {entry.result ? (
                  <>
                    {' · '}
                    <span
                      className="sm"
                      style={{color: RESULT_COLOR[entry.kind]}}>
                      {entry.result}
                    </span>
                  </>
                ) : null}
              </div>
              <div className="sm mut">
                {entry.who} · {entry.at}
              </div>
              {entry.note ? <div className="q">{entry.note}</div> : null}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
