import type { JobStatus, ImageTaskStatus, FilterStatus } from '@/lib/types';

type AnyStatus = JobStatus | ImageTaskStatus | FilterStatus;

const ANIMATED: AnyStatus[] = ['processing', 'in_progress', 'pending_review'];

export function StatusPill({ status }: { status: AnyStatus }) {
  const label = status.replace('_', ' ');
  return (
    <span className={`pill pill-${status}`}>
      {ANIMATED.includes(status) ? <span className="pulse-dot" /> : <Dot />}
      {label}
    </span>
  );
}

function Dot() {
  return (
    <span
      className="inline-block"
      style={{ width: 6, height: 6, borderRadius: 9999, background: 'currentColor' }}
    />
  );
}
