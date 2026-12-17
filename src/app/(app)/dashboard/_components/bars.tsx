import Link from 'next/link';

import type {BarVM} from '@/features/dashboard/view-model';

const TONE_STYLE = {
  blue: {background: 'var(--blue)'},
  near: {background: 'var(--near)'},
} as const;

/** Grafik batang horizontal bergaya prototipe (.bars/.bar). */
export function Bars({bars, empty}: {bars: BarVM[]; empty?: string}) {
  if (!bars.length) {
    return <div className="mut sm">{empty ?? 'Belum ada data.'}</div>;
  }
  return (
    <div className="bars">
      {bars.map((bar) => (
        <div className="bar" key={bar.key}>
          {bar.href ? (
            <Link href={bar.href}>{bar.label}</Link>
          ) : (
            <span>{bar.label}</span>
          )}
          <div
            className="tr"
            role={bar.ariaLabel ? 'img' : undefined}
            aria-label={bar.ariaLabel}>
            {bar.segments.map((segment, index) => (
              <div
                key={index}
                className={
                  segment.tone === 'blue' || segment.tone === 'near'
                    ? undefined
                    : segment.tone
                }
                style={{
                  width: `${segment.value}%`,
                  ...(segment.tone === 'blue' || segment.tone === 'near'
                    ? TONE_STYLE[segment.tone]
                    : {}),
                }}
              />
            ))}
          </div>
          <span className="num r">
            {bar.total}
            {bar.overCount ? (
              <>
                {' '}
                <b style={{color: 'var(--bad)'}}>·{bar.overCount}</b>
              </>
            ) : null}
          </span>
        </div>
      ))}
    </div>
  );
}

export function Legend({items}: {items: {label: string; color: string}[]}) {
  return (
    <div className="legend mb-3">
      {items.map((item) => (
        <span key={item.label}>
          <i style={{background: item.color}} />
          {item.label}
        </span>
      ))}
    </div>
  );
}
