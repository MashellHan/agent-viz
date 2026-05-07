/**
 * SubAgentRollup — sticky filter bar above the SubAgentCardList.
 *
 * main-agent-panel-clickable B2 rev: replaces the chip row with a
 * WAI-ARIA tablist (`<SubAgentTabs>`). 4 tabs in order
 * Active · All · Done · Failed; default selected = Active.
 * Stuck merges into Failed (per AC22, AC16 + Q-DEV-4 unified count;
 * the SubAgentCardList expands a 'failed' filter to include 'stuck').
 *
 * Counts derived locally from `subAgents` (kept in sync with
 * `deriveSubAgentRollup` semantics; failed = raw failed + raw stuck).
 *
 * The trailing `[N total]` chip on the right is preserved (passive
 * count, not a filter).
 *
 * The legacy `<RollupRecoveryNotice>` is no longer rendered (AC25);
 * Active being the explicit default makes stranded filters an
 * intentional user choice and the empty-state copy in
 * <SubAgentCardList> is honest enough.
 */
import { useMemo } from 'react';
import {
  deriveSubAgentRollup,
  type SubAgentDerived,
} from './selectors/deriveSubAgents';
import { SubAgentTabs, type TabCounts } from './SubAgentTabs';

interface Props {
  subAgents: SubAgentDerived[];
}

export function SubAgentRollup({ subAgents }: Props) {
  const total = subAgents.length;
  const counts = useMemo(() => deriveSubAgentRollup(subAgents), [subAgents]);

  // Failed tab count merges raw failed + stuck (AC16, Q-DESIGN-3 / Q-DEV-4
  // unified count; the visual split is intentionally invisible). Active
  // and Done unchanged. All counts every dispatched sub-agent.
  const tabCounts: TabCounts = useMemo(
    () => ({
      active: counts.active,
      all: total,
      done: counts.done,
      failed: counts.failed + counts.stuck,
    }),
    [counts, total],
  );

  return (
    <div
      className="sub-agent-rollup"
      data-testid="sub-agent-rollup"
      role="group"
      aria-label="sub-agent status filter"
    >
      <div className="sub-agent-rollup-row">
        <SubAgentTabs counts={tabCounts} controls="sub-agent-card-list" />
        <span
          className="rollup-total t-meta t-secondary"
          data-testid="rollup-total"
        >
          {total} total
        </span>
      </div>
    </div>
  );
}
