/**
 * MainAgentTier — wrapper that frames <MainAgentStrip> +
 * <CurrentActionBlock> into a single visually-grouped tier panel that
 * is itself the click-target for selecting the main agent in the
 * Inspector.
 *
 * Originally a presentational layout component (replay-two-tier-layout,
 * 2026-05-06). main-agent-panel-clickable B1 lifts the click handler
 * up from <MainAgentStrip> so the entire rounded panel — header,
 * strip, current-action body, padding — selects the main agent on
 * click. The strip becomes presentational; the tier owns interaction.
 *
 * Q-DEV-1 resolution: handler lives on <MainAgentTier> itself (not a
 * wrapper component) — the tier is the natural owner of the panel
 * chrome and the click affordance and CSS hover/selected outlines all
 * apply to the same DOM node, avoiding a redundant wrapper element.
 *
 * `sessionId` is optional only so legacy presentational tests
 * (sessionDetail.MainAgentTier.test.tsx) keep working without change;
 * when omitted the tier degrades to its original presentational
 * behaviour (no role=button, no click handler). Real usage from
 * <AgentDetail> always passes the live session id.
 */
import { memo, useCallback, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { useReplayStore } from './store';

interface Props {
  children: ReactNode;
  /**
   * Optional live status badge to render inside the tier header alongside
   * the "MAIN AGENT" label. AgentDetail supplies the same Badge subtree
   * the strip renders (data-testid="main-agent-status").
   */
  headerBadge?: ReactNode;
  /**
   * Session id for the main agent represented by this panel. When
   * provided, the panel becomes interactive (role=button, tabIndex=0,
   * onClick, onKeyDown). When absent (legacy / isolated tests), the
   * tier renders as a passive presentation container.
   */
  sessionId?: string;
}

const HEADER_LABEL_ID = 'main-agent-tier-label';

export const MainAgentTier = memo(function MainAgentTier({
  children,
  headerBadge,
  sessionId,
}: Props) {
  const setSelection = useReplayStore((s) => s.setSelection);
  const selection = useReplayStore((s) => s.selection);

  const isSelected =
    !!sessionId &&
    selection?.kind === 'agent' &&
    selection.agentId === 'main' &&
    selection.sessionId === sessionId;

  const select = useCallback(() => {
    if (!sessionId) return;
    setSelection({ kind: 'agent', sessionId, agentId: 'main' });
  }, [sessionId, setSelection]);

  const onClick = useCallback(
    (_e: MouseEvent<HTMLElement>) => {
      // Inner controls (badges, future overflow menus) call
      // e.stopPropagation() per AC8 to opt out — handled at their own
      // node so we don't need to inspect the event target here.
      select();
    },
    [select],
  );

  const onKeyDown = useCallback(
    (e: KeyboardEvent<HTMLElement>) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault(); // suppress page-scroll on Space
        select();
      }
    },
    [select],
  );

  const interactive = !!sessionId;

  return (
    <section
      className={`tier main-agent-tier ${isSelected ? 'main-agent-tier-selected' : ''}`}
      data-testid="main-agent-tier"
      data-clickable-host={interactive ? 'tier' : undefined}
      data-selected={interactive ? (isSelected ? 'true' : 'false') : undefined}
      aria-labelledby={HEADER_LABEL_ID}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={
        interactive ? 'Main agent — open conversation in Inspector' : undefined
      }
      aria-pressed={interactive ? isSelected : undefined}
      onClick={interactive ? onClick : undefined}
      onKeyDown={interactive ? onKeyDown : undefined}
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
