/**
 * CurrentActionBlock — kind-tinted, full-text-wrapping panel that sits
 * between <MainAgentStrip> (counters) and <SubAgentRollup> (filter bar).
 *
 * Single source of truth for "what is the agent doing right now". Reuses
 * `deriveLastAction(spans)` and `relTime(ts, now)` so the strip above and
 * the block below cannot disagree.
 *
 * Visual spec — see docs/features/replay-page-refactor-v2/02-design.md §B1.
 *   - 64–96 px tall (CSS `min-height: 64px`; `-webkit-line-clamp: 3` clamps
 *     the body at 3 lines, last-line ellipsis).
 *   - Background: `--kind-tint-current-action` (10% kind on `--bg-panel`),
 *     set per-instance via the `--current-kind-color` CSS var inline style.
 *   - Border-left: 3 px in the full kind color.
 *   - Empty state: neutral tint (`--bg-panel-elevated`), italic copy.
 *   - Accessibility: `role="status"`, `aria-live="polite"`, throttled by
 *     React commit cadence (no extra timer).
 */
import { useMemo } from 'react';
import type { Span } from '../types/agent';
import { deriveLastAction } from './selectors/deriveLastAction';
import { relTime } from './selectors/relTime';
import { KIND_META } from '../components/KindIcon';

interface Props {
  spans: Span[];
  /** Override "now" for deterministic tests / replay scrubbing. */
  now?: number;
}

export function CurrentActionBlock({ spans, now }: Props) {
  const nowMs = now ?? Date.now();
  const last = useMemo(() => deriveLastAction(spans), [spans]);

  if (!last) {
    return (
      <section
        className="current-action-block current-action-block-empty"
        data-testid="current-action-block"
        data-kind="empty"
        role="status"
        aria-live="polite"
        aria-atomic="false"
      >
        <p className="current-action-empty-copy t-body">
          Waiting for the agent's first action…
        </p>
      </section>
    );
  }

  const meta = KIND_META[last.kind];
  const Icon = meta.icon;
  const tooltip = last.summary
    ? `${last.kindLabel}: ${last.summary}`
    : last.kindLabel;
  // Inline CSS var so the kind tint cascades to background + accent stripe.
  const style = { ['--current-kind-color' as string]: meta.color };

  return (
    <section
      className="current-action-block"
      data-testid="current-action-block"
      data-kind={last.kind}
      role="status"
      aria-live="polite"
      aria-atomic="false"
      style={style}
      aria-label={`Now: ${last.kindLabel}, ${last.summary}, ${relTime(last.timestamp, nowMs)}`}
    >
      <header className="current-action-row1">
        <Icon size={14} color={meta.color} aria-hidden strokeWidth={1.5} />
        <span
          className="current-action-kind t-micro"
          style={{ color: meta.color }}
          data-kind={last.kind}
        >
          {last.kindLabel}
        </span>
        <span className="current-action-rel t-meta t-tertiary">
          {relTime(last.timestamp, nowMs)}
        </span>
      </header>
      <p
        key={last.timestamp}
        className="current-action-summary t-body"
        data-testid="current-action-summary"
        title={tooltip}
      >
        {last.summary || (
          <span className="current-action-empty-copy">
            (no summary available)
          </span>
        )}
      </p>
    </section>
  );
}
