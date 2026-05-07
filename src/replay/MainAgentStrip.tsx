/**
 * MainAgentStrip — slim metadata row for the parent agent panel.
 *
 * v0.4.12 (`main-agent-strip-counters-split`): the single flat counter
 * row is replaced by a tier-split row — `MAIN | SUB | TOTAL` — each
 * carrying `spans · files · tokens · cost`, plus a started/active line
 * and an optional acompact footer. Layout B per `02-design.md`:
 * single dense row on wide windows (`@container ≥ 720px`), wraps to
 * stacked tier lines below the threshold via plain CSS — the strip
 * stays presentational and grows from `36px` to `auto` only when the
 * extra information is present.
 *
 * Counters are derived by `deriveMainAgentCounters` (pure selector); cost
 * resolution is per-span (Q-DESIGN-5 → `pricing.lookupPricing`). Empty
 * tiers and zero-acompact sessions render visually identical to the
 * v0.4.11 strip — no learning cost for the common case.
 *
 * The component is purely presentational; the click affordance lives on
 * `<MainAgentTier>` per `main-agent-panel-clickable B1`.
 */
import type { Session, Span } from '../types/agent';
import {
  deriveMainAgentCounters,
  formatTokens,
  type TierCounters,
} from './selectors/deriveMainAgentCounters';
import { formatActiveDuration } from './selectors/deriveActiveDuration';
import { formatCost } from './selectors/pricing';
import { deriveSidebarTab, type SidebarTab } from './selectors/deriveSidebarTab';
import { relTime } from './selectors/relTime';

const TAB_LABEL: Record<SidebarTab, string> = {
  active: 'ACTIVE',
  idle: 'IDLE',
  ended: 'ENDED',
};

/** AC6: collapse the `· active …` suffix when wallClock ≈ active. */
const ACTIVE_COLLAPSE_THRESHOLD_MS = 60_000;

interface Props {
  session: Session;
  spans: Span[];
  /** Override "now" for deterministic tests / replay scrubbing. */
  now?: number;
  /** When inside <MainAgentTier> the tier owns the visible label + badge. */
  insideTier?: boolean;
}

/** CostFigure — `$X.XX` or `—` (em-dash) when unpriced. AC4. */
function CostFigure({
  cost,
  ariaPrefix,
  modelHint,
}: {
  cost: number | null;
  ariaPrefix: string;
  modelHint?: string;
}) {
  if (cost === null) {
    return (
      <span
        className="cost-figure"
        data-cost="unknown"
        aria-label={`${ariaPrefix} cost unavailable, model not in pricing table`}
        title={
          modelHint
            ? `Model "${modelHint}" not in pricing table`
            : 'Cost unavailable: at least one span uses an unpriced model'
        }
      >
        —
      </span>
    );
  }
  return (
    <span
      className="cost-figure"
      data-cost="known"
      aria-label={`${ariaPrefix} cost ${formatCost(cost)}`}
    >
      {formatCost(cost)}
    </span>
  );
}

/** Renders one tier segment: `LABEL  N spans · N files · Nm tok · $X.XX` */
function TierGroup({
  label,
  tier,
  showUnits = true,
  showChevron = false,
  testid,
}: {
  label: string;
  tier: TierCounters;
  /** TOTAL drops unit suffixes (`spans`/`files`/`tok`) per design State 2. */
  showUnits?: boolean;
  /** Iter-2 forward-compat hook on SUB. Decorative only in iter-1. */
  showChevron?: boolean;
  testid: string;
}) {
  return (
    <span
      className="counter-tier-group"
      data-testid={testid}
      aria-label={`${label} agent counters`}
    >
      <span className="tier-label t-micro">{label}</span>{' '}
      <span className="counter">
        <span className="counter-num">{tier.spans}</span>
        {showUnits && <> <span className="counter-unit">spans</span></>}
      </span>
      <span className="counter-sep" aria-hidden>
        ·
      </span>
      <span className="counter">
        <span className="counter-num">{tier.files}</span>
        {showUnits && <> <span className="counter-unit">files</span></>}
      </span>
      <span className="counter-sep" aria-hidden>
        ·
      </span>
      <span className="counter">
        <span className="counter-num">{formatTokens(tier.tokens)}</span>
        {showUnits && <> <span className="counter-unit">tok</span></>}
      </span>
      <span className="counter-sep" aria-hidden>
        ·
      </span>
      <CostFigure cost={tier.cost} ariaPrefix={label} />
      {showChevron && (
        <span
          className="tier-chevron"
          aria-hidden
          // Iter-2 will wire this to a per-role popover (Q-DESIGN-2).
          data-iter="2-hook"
        >
          {' '}
          ▸
        </span>
      )}
    </span>
  );
}

export function MainAgentStrip({ session, spans, now, insideTier }: Props) {
  const tab = deriveSidebarTab(session);
  const nowMs = now ?? Date.now();
  const c = deriveMainAgentCounters(session, spans);

  // Suppress SUB and TOTAL when MAIN-only (no sub-agent traffic of any
  // kind). Asymmetric "SUB but no MAIN" still renders all three per
  // 02-design.md Edge Cases — informative asymmetry.
  const hasSub = c.sub.spans > 0;
  const renderTotal = hasSub; // matches design State 1 collapse rule.

  const collapseActive =
    Math.abs(c.wallClockMs - c.activeMs) < ACTIVE_COLLAPSE_THRESHOLD_MS;

  return (
    <section className="main-agent-strip" data-testid="main-agent-strip">
      <div className="main-agent-strip-row1">
        {!insideTier && (
          <>
            <span className="main-agent-label t-micro">MAIN AGENT</span>
            <span
              className={`main-agent-status badge badge-${tab}`}
              data-testid="main-agent-status"
              data-tab={tab}
              aria-label={`main agent ${tab}`}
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
          <TierGroup label="MAIN" tier={c.main} testid="counter-tier-main" />
          {hasSub && (
            <>
              <span className="tier-sep" aria-hidden>
                │
              </span>
              <TierGroup
                label="SUB"
                tier={c.sub}
                showChevron
                testid="counter-tier-sub"
              />
            </>
          )}
          {renderTotal && (
            <>
              <span className="tier-sep" aria-hidden>
                │
              </span>
              <TierGroup
                label="TOTAL"
                tier={c.total}
                showUnits={false}
                testid="counter-tier-total"
              />
            </>
          )}
        </div>
      </div>
      {spans.length > 0 && (
        <div
          className="main-agent-meta-row t-meta"
          data-testid="main-agent-meta-row"
        >
          <span className="counter-unit">started</span>{' '}
          <span className="counter-num">{relTime(c.startedAt, nowMs)}</span>
          {!collapseActive && (
            <>
              {' '}
              <span className="counter-sep" aria-hidden>
                ·
              </span>{' '}
              <span className="counter-unit">active</span>{' '}
              <span className="counter-num">
                {formatActiveDuration(c.activeMs)}
              </span>
            </>
          )}
        </div>
      )}
      {c.acompact.spans > 0 && (
        <div
          className="main-agent-acompact-footer t-micro"
          data-testid="main-agent-acompact-footer"
          role="note"
        >
          ＋ {c.acompact.spans.toLocaleString('en-US')} compact snapshot
          {c.acompact.spans === 1 ? '' : 's'} · {formatTokens(c.acompact.tokens)} tok
        </div>
      )}
    </section>
  );
}
