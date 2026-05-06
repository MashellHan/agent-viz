/**
 * SubAgentsTier — presentational wrapper that frames <SubAgentRollup> +
 * <SubAgentRosterStrip> + <SubAgentCardList> into a single tier panel.
 *
 * Pure layout component (replay-two-tier-layout, 2026-05-06). The tier
 * container itself is the scroll boundary for the per-instance card list
 * (Q-DEV-1 resolution): the previous .agent-detail-cards wrapper is
 * removed in favor of this tier owning overflow.
 *
 * Visual spec: docs/features/replay-two-tier-layout/02-design.md §SubAgentsTier
 *   - <section aria-labelledby> with rounded panel, --bg-tier-sub wash,
 *     2 px --tier-accent-sub left stripe.
 *   - 28 px header row carrying the visible "SUB-AGENTS" label only.
 */
import { memo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

const HEADER_LABEL_ID = 'sub-agents-tier-label';

export const SubAgentsTier = memo(function SubAgentsTier({ children }: Props) {
  return (
    <section
      className="tier sub-agents-tier"
      data-testid="sub-agents-tier"
      aria-labelledby={HEADER_LABEL_ID}
    >
      <div className="tier-header" data-testid="sub-agents-tier-header">
        <span
          id={HEADER_LABEL_ID}
          className="tier-header-label t-micro"
        >
          SUB-AGENTS
        </span>
      </div>
      {children}
    </section>
  );
});
