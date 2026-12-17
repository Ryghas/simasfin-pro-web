import {WarnIcon} from '@/components/atoms/icons';
import {Pill} from '@/components/atoms/pill';
import type {CaseDetailVM} from '@/features/pengajuan/case-detail';

const RAC_ICON = {ok: '✓', warn: '!', bad: '×'} as const;
const RAC_LABEL = {ok: 'Lolos', warn: 'Peringatan', bad: 'Gagal'} as const;

/** Tab Ringkasan: RAC, data aplikasi, skema pembiayaan, verifikasi Rapindo. */
export function SummaryTab({summary}: {summary: CaseDetailVM['summary']}) {
  const hasProposal = summary.scheme.some((row) => row.proposal !== null);
  return (
    <div className="g2c" style={{gap: 24}}>
      <div>
        <div className="sec-t">Risk Acceptance Criteria</div>
        <table className="rac">
          <tbody>
            {summary.rac.map((item) => (
              <tr key={item.name}>
                <td style={{width: 28}}>
                  <span
                    className={`ic ${item.state}`}
                    role="img"
                    aria-label={RAC_LABEL[item.state]}>
                    {RAC_ICON[item.state]}
                  </span>
                </td>
                <td>
                  {item.name}
                  <div className="xs mut">{item.rule}</div>
                </td>
                <td className="r num b">{item.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="stack">
        <div>
          <div className="sec-t">Aplikasi</div>
          <dl className="kv">
            {summary.application.map(([label, value]) => (
              <div key={label} style={{display: 'contents'}}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <div className="sec-t">Skema pembiayaan</div>
          <div className="tw">
            <table className="tbl compact">
              <thead>
                <tr>
                  <th />
                  <th className="r">Diajukan CMO</th>
                  {hasProposal ? <th className="r">Usul CA</th> : null}
                  <th className="r">Berlaku</th>
                </tr>
              </thead>
              <tbody>
                {summary.scheme.map((row) => (
                  <tr key={row.label}>
                    <td>{row.label}</td>
                    <td className="num r">{row.proposed}</td>
                    {hasProposal ? (
                      <td className="num r">{row.proposal ?? '–'}</td>
                    ) : null}
                    <td className="num r b">{row.current}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="xs mut" style={{margin: '6px 0 0'}}>
            {summary.rate}
          </p>
        </div>
        <div>
          <div className="sec-t">Verifikasi Rapindo</div>
          <dl className="kv">
            <dt>Status BPKB</dt>
            <dd>
              <Pill tone={summary.rapindo.tone}>{summary.rapindo.status}</Pill>
            </dd>
            {summary.rapindo.manual ? (
              <>
                <dt>Verifikasi manual</dt>
                <dd>Sudah dicek CA Staff</dd>
              </>
            ) : null}
          </dl>
          {summary.rapindo.warning ? (
            <div className="note n-warn mt-2">
              <WarnIcon size={18} />
              <div>{summary.rapindo.warning}</div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
