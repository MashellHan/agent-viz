/**
 * CurrentActionBlock — kind-tinted, full-text-wrapping panel that sits
 * between <MainAgentStrip> (counters) and <SubAgentRollup> (filter bar).
 *
 * Source of truth for "what is the agent doing right now". When the parent's
 * latest visible action is an active subagent_dispatch AND the consumer
 * supplies `spansBySession` (replay-content-density §B1), the block drills
 * into the dispatched child and renders the child's most-recent action with
 * a small `via <agent-stub> →` caption. Otherwise behaviour is byte-identical
 * to today (parent-own + parent-empty unchanged).
 *
 * Visual spec: docs/features/replay-content-density/02-design.md §1
 *   - Row A: kind icon + KIND label + relTime (kind-tinted)
 *   - Row B: terminal-style action summary
 *   - Row C: optional `via <stub> →` attribution caption (drilled state only)
 *
 * Click target: the entire block selects the dispatched sub-agent in the
 * Inspector when in `parent-drilled` state. Falls back to selecting the
 * main agent in `parent-own` / `parent-empty` (consumer wires this through
 * existing MainAgentTier behaviour).
 */
import { useMemo } from 'react';
import type { Span } from '../types/agent';
import { deriveCurrentActionDisplay } from './selectors/deriveCurrentActionDisplay';
import { relTime } from './selectors/relTime';
import { KIND_META } from '../components/KindIcon';
import { useReplayStore } from './store';

interface Props {
  spans: Span[];
  /** Override "now" for deterministic tests / replay scrubbing. */
  now?: number;
  /**
   * Optional in-store sessions map keyed by sessionId. When provided, the
   * block can drill into an active subagent_dispatch and surface the
   * child's most-recent action (replay-content-density §B1).
   */
  spansBySession?: Map<string, Span[]>;
  /**
   * Parent session id — needed to fire setSelection({kind:'agent'}) when
   * the user clicks the drilled caption row. Optional so legacy callers
   * (tests, isolation contexts) keep compiling.
   */
  parentSessionId?: string;
}

export function CurrentActionBlock({ spans, now, spansBySession, parentSessionId }: Props) {
  const nowMs = now ?? Date.now();
  const display = useMemo(
    () => deriveCurrentActionDisplay({ spans, spansBySession, now: nowMs }),
    [spans, spansBySession, nowMs],
  );
  const setSelection = useReplayStore((s) => s.setSelection);

  if (!display) {
    return (
      <section
        className="current-action-block current-action-block-empty"
        data-testid="current-action-block"
        data-kind="empty"
        data-state="parent-empty"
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

  const meta = KIND_META[display.kind];
  const Icon = meta.icon;
  const tooltip = display.summary
    ? `${display.kindLabel}: ${display.summary}`
    : display.kindLabel;
  const style = { ['--current-kind-color' as string]: meta.color };

  const isDrilled = display.state === 'parent-drilled';
  const onClick =
    isDrilled && display.caption && parentSessionId
      ? () =>
          setSelection({
            kind: 'agent',
            sessionId: parentSessionId,
            agentId: display.caption!.agentId,
          })
      : undefined;

  return (
    <section
      className={`current-action-block current-action-block-${display.state}`}
      data-testid="current-action-block"
      data-kind={display.kind}
      data-state={display.state}
      role="status"
      aria-live="polite"
      aria-atomic="false"
      style={style}
      aria-label={`Now: ${display.kindLabel}, ${display.summary}, ${relTime(display.timestamp, nowMs)}${
        display.caption ? ` via ${display.caption.stub}` : ''
      }`}
      onClick={onClick}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      tabIndex={onClick ? 0 : undefined}
    >
      <header className="current-action-row1">
        <Icon size={14} color={meta.color} aria-hidden strokeWidth={1.5} />
        <span
          className="current-action-kind t-micro"
          style={{ color: meta.color }}
          data-kind={display.kind}
        >
          {display.kindLabel}
        </span>
        <span className="current-action-rel t-meta t-tertiary">
          {relTime(display.timestamp, nowMs)}
        </span>
      </header>
      <p
        key={display.timestamp}
        className="current-action-summary t-body"
        data-testid="current-action-summary"
        title={tooltip}
      >
        {display.summary || (
          <span className="current-action-empty-copy">
            (no summary available)
          </span>
        )}
      </p>
      {display.caption && (
        <p
          className="current-action-caption t-micro"
          data-testid="current-action-caption"
          title={`Inspecting ${display.caption.stub} — click to focus`}
        >
          via {display.caption.stub} →
        </p>
      )}
    </section>
  );
}
