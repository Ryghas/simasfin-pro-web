import Link from 'next/link';

import {OkIcon} from '@/components/atoms/icons';
import {Pill} from '@/components/atoms/pill';
import type {AlertVM} from '@/features/dashboard/view-model';
import {buildTestId} from '@/lib/test-id';

const MAX = 8;

/** "Perlu ditindak": lewat/mendekati SLA, kasus dikembalikan, dst. */
export function AlertsCard({alerts}: {alerts: AlertVM[]}) {
  if (!alerts.length) {
    return (
      <div
        className="note n-ok mb-4"
        data-testid={buildTestId('dashboard', 'alert', 'none')}>
        <OkIcon />
        <div>Tidak ada yang perlu segera ditindak.</div>
      </div>
    );
  }
  return (
    <section
      className="card mb-4 alerts"
      data-testid={buildTestId('dashboard', 'list', 'alerts')}>
      <div className="ch">
        <h2>Perlu ditindak</h2>
        <Pill tone="red">{alerts.length}</Pill>
      </div>
      <ul>
        {alerts.slice(0, MAX).map((alert, index) => (
          <li
            key={`${alert.caseId ?? 'x'}-${index}`}
            className={`al-${alert.kind}`}>
            <Link href={alert.href}>
              <span className="dot" />
              <span>
                {alert.caseId ? (
                  <>
                    <b className="num">{alert.caseId}</b>{' '}
                    <span className="mut">{alert.caseName}</span>
                    {' · '}
                  </>
                ) : null}
                {alert.text}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {alerts.length > MAX ? (
        <div className="xs mut" style={{padding: '0 16px 12px'}}>
          +{alerts.length - MAX} lainnya di worklist.
        </div>
      ) : null}
    </section>
  );
}
