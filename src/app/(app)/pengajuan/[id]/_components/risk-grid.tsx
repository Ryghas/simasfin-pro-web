import type {CSSProperties} from 'react';

import type {CaseDetailVM, RiskItemVM} from '@/features/pengajuan/case-detail';
import {cx} from '@/lib/class-names';

function Group({
  caption,
  items,
  style,
}: {
  caption: string;
  items: RiskItemVM[];
  style?: CSSProperties;
}) {
  return (
    <div className="rg" style={style}>
      <div className="cap">{caption}</div>
      {items.map((item) => (
        <div key={item.label} className={cx('it', item.tone)}>
          <div className="l">{item.label}</div>
          <div className={cx('v', item.long && 'long')} title={item.title}>
            {item.value}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Strip risiko di atas workspace: pembiayaan, kelayakan, scoring. */
export function RiskGrid({risk}: {risk: CaseDetailVM['risk']}) {
  return (
    <div className="riskg mt-3">
      <div className="rg2">
        <Group caption="Pembiayaan" items={risk.financing} />
        <Group caption="Kelayakan" items={risk.eligibility} />
      </div>
      <Group
        caption="Scoring"
        items={risk.scoring}
        style={{gridTemplateColumns: 'repeat(2, minmax(0, 1fr))'}}
      />
    </div>
  );
}
