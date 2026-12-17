import {Pill} from '@/components/atoms/pill';
import type {CaseDetailVM} from '@/features/pengajuan/case-detail';

/** Kartu Alur persetujuan: semua tahap, posisi sekarang, catatan pengembalian. */
export function FlowCard({flow}: {flow: CaseDetailVM['flow']}) {
  return (
    <section className="card pad" aria-labelledby="flow-title">
      <div
        className="row"
        style={{justifyContent: 'space-between', marginBottom: 12}}>
        <h2 id="flow-title" style={{margin: 0}}>
          Alur persetujuan
        </h2>
        <span className="xs mut">Final: {flow.final}</span>
      </div>
      <p className="xs mut" style={{margin: '-6px 0 10px'}}>
        Approval terakhir (skema awal):{' '}
        <b style={{color: 'var(--ink)'}}>{flow.initial}</b>
        {flow.initial !== flow.final ? ` · berubah menjadi ${flow.final}` : ''}
      </p>
      <ul className="steps">
        {flow.steps.map((step) => (
          <li
            key={step.label}
            className={step.state === 'todo' ? undefined : step.state}
            aria-current={step.state === 'cur' ? 'step' : undefined}>
            <span className="d">
              {step.state === 'done' ? '✓' : step.state === 'rej' ? '×' : ''}
            </span>
            <div className="t">
              {step.label}
              {step.returns ? (
                <>
                  {' '}
                  <Pill
                    tone="amber"
                    size="xs"
                    title="Pernah dikembalikan ke tahap ini">
                    ↩ {step.returns}x dikembalikan
                  </Pill>
                </>
              ) : null}
            </div>
            <div className="sm mut">{step.sub}</div>
            {step.assignment ? (
              <div className="xs mut">{step.assignment}</div>
            ) : null}
            {step.note ? <div className="q">{step.note}</div> : null}
          </li>
        ))}
      </ul>
      {flow.returns.length ? (
        <div className="mt-3">
          <div className="sec-t">Return Notes</div>
          <ul className="steps">
            {flow.returns.map((ret, index) => (
              <li key={`${ret.at}-${index}`} className="ret">
                <span className="d">↩</span>
                <div className="t">
                  {ret.from} → {ret.to}
                </div>
                <div className="sm mut">
                  {ret.label} · {ret.by} · {ret.at}
                </div>
                {ret.note ? <div className="q">{ret.note}</div> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
