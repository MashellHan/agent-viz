/**
 * Lane — one row in the swimlane stack. Composes a fixed-width LaneHeader
 * (state dot, basename, source, branch) and a flex DotTrail (the SVG plot).
 *
 * Heights from design tokens: compact 32 / default 48 / roomy 72; ended 16.
 * Sub-lane (when open) is rendered as an immediately-following sibling row
 * by the parent <Swimlane>, not nested here — this keeps the row positions
 * predictable for keyboard navigation.
 */

import { memo, useMemo } from 'react';
import type { Session } from '../types/agent';
import { deriveState } from '../types/agent';
import { DotTrail } from './DotTrail';
import { useLane, useSwimlaneStore } from './store';

interface LaneProps {
  session: Session;
  /** Px-width of the plot area (excludes the fixed header). */
  plotWidthPx: number;
  /** "Now" or scrub cursor in ms. */
  rightEdgeMs: number;
  /** Lane height in px. */
  heightPx: number;
}

const LANE_HEADER_W = 200;

function basename(p: string): string {
  if (!p) return '(no cwd)';
  const parts = p.split('/').filter(Boolean);
  return parts[parts.length - 1] || p;
}

function relTime(ms: number, now: number): string {
  if (!ms) return '—';
  const s = Math.max(0, Math.floor((now - ms) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export const Lane = memo(function Lane({
  session,
  plotWidthPx,
  rightEdgeMs,
  heightPx,
}: LaneProps) {
  const lane = useLane(session.id);
  const focused = useSwimlaneStore((s) => s.focusedSessionId === session.id);
  const setFocused = useSwimlaneStore((s) => s.setFocusedSessionId);
  const pxPerSec = useSwimlaneStore((s) => s.pxPerSec);

  // Use real-time state for the badge label so a quiet session decays from
  // live → idle without needing a re-fetch of `Session`.
  const state = useMemo(() => deriveState(session, rightEdgeMs), [session, rightEdgeMs]);

  const overlayClass = `lane-overlay-${state}`;
  const isEnded = state === 'ended';

  return (
    <div
      data-testid="lane"
      data-session-id={session.id}
      data-state={state}
      className={`lane ${overlayClass} ${focused ? 'lane-focused' : ''}`}
      style={{ height: heightPx }}
      role="row"
      aria-label={`${basename(session.cwd)}, ${state}, ${session.spanCount} spans, last activity ${relTime(session.lastActivityAt, rightEdgeMs)}`}
      tabIndex={0}
      onFocus={() => setFocused(session.id)}
      onClick={() => setFocused(session.id)}
    >
      <div className="lane-header" style={{ width: LANE_HEADER_W }}>
        <span
          className={`lane-state-dot ${state === 'live' || state === 'waiting' ? 'pulse' : ''}`}
          style={{ background: `var(--state-${state})` }}
          aria-hidden="true"
        />
        <div className="lane-header-text">
          <div className="lane-title t-title">{basename(session.cwd)}</div>
          <div className="lane-meta t-meta">
            {session.gitBranch ? `${session.gitBranch} · ` : ''}
            {session.spanCount} spans
          </div>
        </div>
        <div className="lane-anchor">
          <div className="lane-rel-time t-meta">{relTime(session.lastActivityAt, rightEdgeMs)}</div>
          <div className={`lane-state-label t-micro lane-state-label-${state}`}>{state.toUpperCase()}</div>
        </div>
      </div>
      <DotTrail
        spans={lane?.spans ?? []}
        rightEdgeMs={rightEdgeMs}
        plotWidthPx={plotWidthPx}
        pxPerSec={pxPerSec}
        heightPx={heightPx}
        isEnded={isEnded}
        sessionId={session.id}
      />
    </div>
  );
});

export { LANE_HEADER_W };
