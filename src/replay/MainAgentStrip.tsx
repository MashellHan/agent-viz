/**
 * MainAgentStrip — slim 36 px single-row metadata strip for the parent agent.
 *
 * replay-page-refactor-v2 rev: drops the LAST breadcrumb (now lives in
 * <CurrentActionBlock> below). Renders a single row:
 *
 *   [MAIN AGENT] [Badge]   N spans · N files · N tok · started <relTime>
 *
 * The strip is intentionally thin — situational-awareness ownership moves
 * to the kind-tinted CurrentActionBlock that sits directly below.
 *
 * Counters are derived by pure selectors; this component is purely
 * presentational.
 */
import type { Session, Span } from '../types/agent';
import { useReplayStore } from './store';
import { deriveSidebarTab, type SidebarTab } from './selectors/deriveSidebarTab';
import {
  deriveMainAgentCounters,
  formatTokens,
} from './selectors/deriveMainAgentCounters';
import { relTime } from './selectors/relTime';

const TAB_LABEL: Record<SidebarTab, string> = {
  active: 'ACTIVE',
  idle: 'IDLE',
  ended: 'ENDED',
};

interface Props {
  session: Session;
  spans: Span[];
  /** Override "now" for deterministic tests / replay scrubbing. */
  now?: number;
  /**
   * When true, suppress the in-strip "MAIN AGENT" visible label and the
   * status badge. Used by `<MainAgentTier>`, which lifts both up to the
   * tier header (replay-two-tier-layout). The strip retains a
   * visually-hidden "MAIN AGENT" span so screen-reader landmarks /
   * region announcements survive (Q-DEV-2 resolution).
   *
   * Defaults to `false` so the strip remains self-contained when
   * rendered outside a tier (existing tests, isolation contexts).
   */
  insideTier?: boolean;
}

export function MainAgentStrip({ session, spans, now, insideTier }: Props) {
  const tab = deriveSidebarTab(session);
  const nowMs = now ?? Date.now();
  const counters = deriveMainAgentCounters(session, spans);
  const setSelection = useReplayStore((s) => s.setSelection);
  const selection = useReplayStore((s) => s.selection);
  const isSelected =
    selection?.kind === 'agent' &&
    selection.agentId === 'main' &&
    selection.sessionId === session.id;

  return (
    <section
      className={`main-agent-strip ${isSelected ? 'main-agent-strip-selected' : ''}`}
      data-testid="main-agent-strip"
      data-selected={isSelected ? 'true' : 'false'}
      role="button"
      tabIndex={0}
      onClick={() =>
        setSelection({ kind: 'agent', sessionId: session.id, agentId: 'main' })
      }
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setSelection({ kind: 'agent', sessionId: session.id, agentId: 'main' });
        }
      }}
    >
      <div className="main-agent-strip-row1">
        {insideTier ? (
          <span className="visually-hidden">MAIN AGENT</span>
        ) : (
          <>
            <span className="main-agent-label t-micro">MAIN AGENT</span>
            <span
              className={`main-agent-status badge badge-${tab}`}
              data-testid="main-agent-status"
              data-tab={tab}
              aria-label={`main agent ${tab}`}
            >
              <span className="t-micro badge-label">{TAB_LABEL[tab]}</span>
            </span>
          </>
        )}
        <div
          className="main-agent-counters t-meta"
          data-testid="main-agent-counters"
          aria-live="polite"
        >
          <span className="counter">
            <span className="counter-num">{counters.spans}</span>{' '}
            <span className="counter-unit">spans</span>
          </span>
          <span className="counter-sep" aria-hidden>
            ·
          </span>
          <span className="counter">
            <span className="counter-num">{counters.files}</span>{' '}
            <span className="counter-unit">files</span>
          </span>
          <span className="counter-sep" aria-hidden>
            ·
          </span>
          <span className="counter">
            <span className="counter-num">{formatTokens(counters.tokens)}</span>{' '}
            <span className="counter-unit">tok</span>
          </span>
          <span className="counter-sep" aria-hidden>
            ·
          </span>
          <span className="counter">
            <span className="counter-unit">started</span>{' '}
            <span className="counter-num">{relTime(counters.startedAt, nowMs)}</span>
          </span>
        </div>
      </div>
    </section>
  );
}
