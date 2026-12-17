import Link from 'next/link';

import type {KpiTileVM} from '@/features/dashboard/view-model';
import {buildTestId} from '@/lib/test-id';

function Trend({trend}: {trend: NonNullable<KpiTileVM['trend']>}) {
  if ('same' in trend) {
    return (
      <span className="trd" title="sama dengan periode lalu">
        =
      </span>
    );
  }
  return (
    <span
      className={trend.good ? 'tru' : 'trd bad'}
      title="dibanding periode lalu">
      {trend.text}
    </span>
  );
}

function KpiTile({tile}: {tile: KpiTileVM}) {
  const className = `kpi${tile.alert ? ' alert' : ''}`;
  const body = (
    <>
      <span className="l">
        {tile.label}{' '}
        <span className="kinfo" aria-hidden="true">
          ⓘ
        </span>
      </span>
      <span className="v">{tile.value}</span>
      <span className="d">
        {tile.target ? (
          <>
            <b className={tile.target.met ? 'ok-t' : 'bad-t'}>
              {tile.target.met ? '✓' : '✕'}
            </b>{' '}
            {tile.target.text}
          </>
        ) : (
          tile.sub
        )}
        {tile.trend ? (
          <>
            {' · '}
            <Trend trend={tile.trend} />
          </>
        ) : null}
      </span>
    </>
  );
  const testId = buildTestId('dashboard', 'card', `kpi_${tile.id}`);
  return tile.href ? (
    <Link
      href={tile.href}
      className={className}
      title={tile.definition}
      data-testid={testId}>
      {body}
    </Link>
  ) : (
    <div className={className} title={tile.definition} data-testid={testId}>
      {body}
    </div>
  );
}

export function KpiTiles({title, tiles}: {title: string; tiles: KpiTileVM[]}) {
  return (
    <>
      <div className="sec-t">{title}</div>
      <div className="kpis dk mb-4">
        {tiles.map((tile) => (
          <KpiTile key={tile.id} tile={tile} />
        ))}
      </div>
    </>
  );
}
