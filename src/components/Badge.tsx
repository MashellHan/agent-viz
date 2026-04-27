/** Status badge — live / idle / waiting / ended pill. */
import type { SessionState } from '../types/agent';

const STATE_DOT: Record<SessionState, string> = {
  live: 'var(--state-live)',
  idle: 'var(--state-idle)',
  waiting: 'var(--state-waiting)',
  ended: 'var(--state-ended)',
};

export function Badge({ state }: { state: SessionState }) {
  return (
    <span className={`badge badge-${state}`} aria-label={`session ${state}`}>
      <span
        className={`badge-dot ${state === 'live' || state === 'waiting' ? 'pulse' : ''}`}
        style={{ background: STATE_DOT[state] }}
      />
      <span className="t-micro badge-label">{state.toUpperCase()}</span>
    </span>
  );
}

export function SourceBadge({ source }: { source: 'claude-code' }) {
  const short = source === 'claude-code' ? 'cc' : source;
  return (
    <span className="source-badge t-micro" title={`source: ${source}`}>
      {short}
    </span>
  );
}
