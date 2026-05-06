/**
 * SubAgentRollup — sticky 40 px filter bar above the SubAgentCardList.
 *
 * Replay-detail-redesign rev:
 *   - leading "All · N" chip (default-active, dot-less, KindFilterChip recipe)
 *   - bucket chips unchanged in shape; `stuck` dot rendered as hollow ring
 *   - inline `<RollupRecoveryNotice>` below the chip row when the active
 *     non-null filter resolves to 0 cards but `subAgents.length > 0`.
 *     The notice auto-resets the filter to `null` after 200 ms.
 *
 * Counts and `total` are derived from the passed-in `subAgents` array;
 * the rollup remains intentionally dumb so SubAgentCardList shares the
 * same source of truth.
 */
import { useReplayStore } from './store';
import {
  deriveSubAgentRollup,
  type SubAgentDerived,
} from './selectors/deriveSubAgents';
import {
  RollupRecoveryNotice,
  type RollupBucket,
} from './RollupRecoveryNotice';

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

  const onClickBucket = (b: Bucket | 'idle') => {
    setFilter(filter === b ? null : b);
  };

  // Determine whether the current filter is "stranded" (non-null but
  // resolves to 0 cards while total > 0). When true, mount the notice;
  // it will auto-clear the filter after 200 ms.
  const filterCount: number | null =
    filter === 'idle'
      ? counts.idle
      : filter
      ? counts[filter as Bucket]
      : null;
  const showRecovery = filter !== null && total > 0 && filterCount === 0;

  return (
    <div
      className="sub-agent-rollup"
      data-testid="sub-agent-rollup"
      role="group"
      aria-label="sub-agent status filter"
    >
      <div className="sub-agent-rollup-row">
        <div className="rollup-chips">
          <button
            type="button"
            className="rollup-chip rollup-chip-all"
            data-testid="rollup-all"
            data-active={filter === null ? 'true' : 'false'}
            onClick={() => setFilter(null)}
            aria-pressed={filter === null}
            aria-label="Show all sub-agents"
          >
            <span className="t-micro">All · {total}</span>
          </button>
          {total > 0 &&
            PRIMARY.map(({ key, label }) => {
              const active = filter === key;
              const empty = counts[key] === 0;
              return (
                <button
                  key={key}
                  type="button"
                  className={`rollup-chip rollup-chip-${key}`}
                  data-testid={`rollup-${key}`}
                  data-bucket={key}
                  data-active={active ? 'true' : 'false'}
                  data-empty={empty ? 'true' : 'false'}
                  disabled={empty}
                  onClick={() => onClickBucket(key)}
                  aria-pressed={active}
                  title={empty ? `No sub-agents in ${label.toLowerCase()}` : undefined}
                >
                  <span
                    className={`rollup-dot rollup-dot-${key}`}
                    data-bucket={key}
                    aria-hidden
                  />
                  <span className="t-micro">
                    {counts[key]} {label.toLowerCase()}
                  </span>
                </button>
              );
            })}
          {total > 0 && counts.idle > 0 && (
            <button
              type="button"
              className="rollup-chip rollup-chip-idle"
              data-testid="rollup-idle"
              data-bucket="idle"
              data-active={filter === 'idle' ? 'true' : 'false'}
              onClick={() => onClickBucket('idle')}
              aria-pressed={filter === 'idle'}
            >
              <span className="t-micro t-secondary">⋯ {counts.idle} idle</span>
            </button>
          )}
        </div>
        <span
          className="rollup-total t-meta t-secondary"
          data-testid="rollup-total"
        >
          {total} total
        </span>
      </div>
      {showRecovery && filter && (
        <RollupRecoveryNotice
          bucket={filter as RollupBucket}
          onShowAll={() => setFilter(null)}
        />
      )}
    </div>
  );
}
