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
 * main-agent-panel-clickable B1 (AC9, AC10): the strip is now purely
 * presentational. The click handler / role=button / keyboard handler /
 * data-selected attribute have all been lifted up to <MainAgentTier>
 * so the entire panel becomes the click target. The strip retains its
 * `data-testid="main-agent-strip"` for layout/regression tests; the
 * visually-hidden "MAIN AGENT" SR landmark inside the strip is
 * removed (the tier's own aria-labelledby covers SR landmark needs).
 *
 * Counters are derived by pure selectors; this component is purely
 * presentational.
 */
import type { Session, Span } from '../types/agent';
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
   * status badge — they are rendered by <MainAgentTier>'s tier header
   * instead. Defaults to `false` so the strip remains self-contained
   * when rendered outside a tier (legacy isolation tests).
   */
  insideTier?: boolean;
}

export function MainAgentStrip({ session, spans, now, insideTier }: Props) {
  const tab = deriveSidebarTab(session);
  const nowMs = now ?? Date.now();
  const counters = deriveMainAgentCounters(session, spans);

  return (
    <section
      className="main-agent-strip"
      data-testid="main-agent-strip"
    >
      <div className="main-agent-strip-row1">
        {!insideTier && (
          <>
            <span className="main-agent-label t-micro">MAIN AGENT</span>
            <span
              className={`main-agent-status badge badge-${tab}`}
              data-testid="main-agent-status"
              data-tab={tab}
              aria-label={`main agent ${tab}`}
              // AC8: defensive stopPropagation so a future click handler
              // on the badge doesn't double-fire the tier's onClick when
              // the strip is rendered inside <MainAgentTier>.
              onClick={(e) => e.stopPropagation()}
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
