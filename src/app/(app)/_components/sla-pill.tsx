import type {SlaVM} from '@/features/dashboard/view-model';

const TONE = {ok: 'p-green', near: 'p-amber', over: 'p-red'} as const;

export function SlaPill({sla}: {sla: SlaVM | null}) {
  if (!sla) {
    return <span className="mut">–</span>;
  }
  return (
    <span className={`pill ${TONE[sla.state]}`} title={sla.title}>
      <span className="dot" />
      {sla.text}
    </span>
  );
}
