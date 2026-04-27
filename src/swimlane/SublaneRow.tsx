/**
 * SubLane — bracketed sub-row that appears immediately below its parent
 * Lane when a `subagent_dispatch` is in flight. Renders only the sidechain
 * spans of the parent session, with a subtle left bracket and a darker
 * background tint to communicate "child of the lane above".
 *
 * Auto-collapses per `deriveSubLaneState` rules in `./sublane.ts`.
 */

import { memo, useMemo } from 'react';
import type { Session } from '../types/agent';
import { DotTrail } from './DotTrail';
import { useLane, useSwimlaneStore } from './store';
import { deriveSubLaneState } from './sublane';

interface SublaneRowProps {
  session: Session;
  plotWidthPx: number;
  rightEdgeMs: number;
  /** Height of the sub-row (smaller than parent lane). */
  heightPx?: number;
}

const LANE_HEADER_W = 200;

export const SublaneRow = memo(function SublaneRow({
  session,
  plotWidthPx,
  rightEdgeMs,
  heightPx = 24,
}: SublaneRowProps) {
  const lane = useLane(session.id);
  const pxPerSec = useSwimlaneStore((s) => s.pxPerSec);

  const subState = useMemo(
    () => deriveSubLaneState(lane?.spans ?? [], rightEdgeMs),
    [lane, rightEdgeMs],
  );

  // Spans contributed to the sub-agent — only sidechain ones from the dispatch.
  const sidechainSpans = useMemo(() => {
    if (!lane || subState.dispatchedAtMs == null) return [];
    return lane.spans.filter(
      (s) => s.isSidechain && s.timestamp >= (subState.dispatchedAtMs ?? 0),
    );
  }, [lane, subState.dispatchedAtMs]);

  if (!subState.open) return null;

  return (
    <div
      data-testid="sublane"
      data-parent-session-id={session.id}
      className="sublane"
      style={{ height: heightPx }}
      role="row"
      aria-label={`Sub-agent activity for ${session.id}`}
    >
      <div className="sublane-header" style={{ width: LANE_HEADER_W }}>
        <span className="sublane-bracket" aria-hidden="true">[</span>
        <span className="sublane-label t-meta">subagent</span>
        <span className="sublane-count t-micro">{sidechainSpans.length} spans</span>
      </div>
      <DotTrail
        spans={sidechainSpans}
        rightEdgeMs={rightEdgeMs}
        plotWidthPx={plotWidthPx}
        pxPerSec={pxPerSec}
        heightPx={heightPx}
        sessionId={session.id}
      />
    </div>
  );
});
