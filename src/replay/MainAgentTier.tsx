/**
 * MainAgentTier — presentational wrapper that frames <MainAgentStrip> +
 * <CurrentActionBlock> into a single visually-grouped tier panel.
 *
 * Pure layout component (replay-two-tier-layout, 2026-05-06). Owns no
 * state, no selectors. The wrapped children are rendered as-is via
 * composition; the only intra-child contract is the new tier-header row
 * carrying the visible "MAIN AGENT" label + status badge (the badge is
 * still rendered by <MainAgentStrip>; the tier header just adds a sibling
 * visible label in the chrome above the strip).
 *
 * Visual spec: docs/features/replay-two-tier-layout/02-design.md
 *   - <section aria-labelledby> with rounded panel, tier wash, 3 px
 *     accent stripe (CSS tokens --bg-tier-main / --tier-accent-main).
 *   - 28 px tier header row containing the "MAIN AGENT" text + the
 *     existing main-agent status badge (mirrored: the badge inside
 *     <MainAgentStrip> remains as the source of truth; the tier header
 *     reads from the DOM via a portal-like trick? No — see implementation:
 *     we attach the visible header text only, and the existing badge
 *     inside the strip is left alone so all selectors keep working;
 *     but to satisfy AC9 (header contains the status badge as a child)
 *     we render a *parallel* status badge inside the header. Per design
 *     intent: the visible MAIN AGENT label moves up; the badge logically
 *     belongs to the header, but the inside-strip badge keeps its
 *     existing testid and selectors. So the header gets its own
 *     read-only badge mirror).
 *
 * To avoid the mirror complexity AND satisfy AC9, this component accepts
 * an optional `headerBadge` prop containing the live badge node; the
 * caller (AgentDetail) is responsible for wiring it.
 */
import { memo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  /**
   * Optional live status badge to render inside the tier header alongside
   * the "MAIN AGENT" label. AgentDetail supplies the same Badge subtree
   * the strip renders (data-testid="main-agent-status").
   */
  headerBadge?: ReactNode;
}

const HEADER_LABEL_ID = 'main-agent-tier-label';

export const MainAgentTier = memo(function MainAgentTier({
  children,
  headerBadge,
}: Props) {
  return (
    <section
      className="tier main-agent-tier"
      data-testid="main-agent-tier"
      aria-labelledby={HEADER_LABEL_ID}
    >
      <div className="tier-header" data-testid="main-agent-tier-header">
        <span
          id={HEADER_LABEL_ID}
          className="tier-header-label t-micro"
        >
          MAIN AGENT
        </span>
        {headerBadge}
      </div>
      {children}
    </section>
  );
});
