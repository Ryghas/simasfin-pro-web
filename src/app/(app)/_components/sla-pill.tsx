import {Pill, type PillTone} from '@/components/atoms/pill';
import type {SlaVM} from '@/features/pengajuan/case-view';

const TONE: Record<SlaVM['state'], PillTone> = {
  ok: 'green',
  near: 'amber',
  over: 'red',
};

export function SlaPill({sla}: {sla: SlaVM | null}) {
  if (!sla) {
    return <span className="mut">–</span>;
  }
  return (
    <Pill tone={TONE[sla.state]} dot title={sla.title}>
      {sla.text}
    </Pill>
  );
}
