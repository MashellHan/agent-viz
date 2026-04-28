/**
 * SubAgentRollup — sticky 40 px filter bar above the SubAgentCardList.
 *
 * Renders four primary pills (active · done · failed · stuck) with live
 * counts and an optional idle-overflow micro-chip when idle > 0. Clicking a
 * pill sets `useReplayStore.subAgentStatusFilter`; clicking the same pill
 * again clears the filter (toggle behaviour, AC23).
 *
 * Counts are derived from the passed-in `subAgents` array; the rollup is
 * intentionally dumb so SubAgentCardList can share the same source of truth
 * without re-deriving from spans.
 */
import { useReplayStore } from './store';
import {
  deriveSubAgentRollup,
  type SubAgentDerived,
} from './selectors/deriveSubAgents';

type Bucket = 'active' | 'done' | 'failed' | 'stuck';

const PRIMARY: Array<{ key: Bucket; label: string }> = [
  { key: 'active', label: 'Active' },
  { key: 'done', label: 'Done' },
  { key: 'failed', label: 'Failed' },
  { key: 'stuck', label: 'Stuck' },
];

interface Props {
  subAgents: SubAgentDerived[];
}

export function SubAgentRollup({ subAgents }: Props) {
  const filter = useReplayStore((s) => s.subAgentStatusFilter);
  const setFilter = useReplayStore((s) => s.setSubAgentStatusFilter);
  const counts = deriveSubAgentRollup(subAgents);
  const total = subAgents.length;

  const onClick = (b: Bucket | 'idle') => {
    setFilter(filter === b ? null : b);
  };

  return (
    <div
      className="sub-agent-rollup"
      data-testid="sub-agent-rollup"
      role="group"
      aria-label="sub-agent status filter"
    >
      <span className="rollup-label t-micro">SUB-AGENTS</span>
      <div className="rollup-chips">
        {PRIMARY.map(({ key, label }) => {
          const active = filter === key;
          return (
            <button
              key={key}
              type="button"
              className={`rollup-chip rollup-chip-${key}`}
              data-testid={`rollup-${key}`}
              data-active={active ? 'true' : 'false'}
              onClick={() => onClick(key)}
              aria-pressed={active}
            >
              <span className={`rollup-dot rollup-dot-${key}`} aria-hidden />
              <span className="t-micro">
                {counts[key]} {label.toLowerCase()}
              </span>
            </button>
          );
        })}
        {counts.idle > 0 && (
          <button
            type="button"
            className="rollup-chip rollup-chip-idle"
            data-testid="rollup-idle"
            data-active={filter === 'idle' ? 'true' : 'false'}
            onClick={() => onClick('idle')}
            aria-pressed={filter === 'idle'}
          >
            <span className="t-micro t-secondary">⋯ {counts.idle} idle</span>
          </button>
        )}
      </div>
      <span className="rollup-total t-meta t-secondary" data-testid="rollup-total">
        {total} total
      </span>
    </div>
  );
}
