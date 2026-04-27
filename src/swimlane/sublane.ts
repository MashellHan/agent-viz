/**
 * Sub-lane open/close logic.
 *
 * Spec: open the sub-lane when a `subagent_dispatch` arrives; close on
 * matching `subagent_return`. The data plane today does NOT reliably emit
 * `subagent_return`, so we apply an auto-collapse timeout: a sub-lane closes
 * once `now - lastSubagentSpanTs > AUTO_COLLAPSE_MS` AND no new sub-agent
 * spans have arrived.
 *
 * Pure function — the lane component calls it on every render.
 */

import type { Span } from '../types/agent';

export const AUTO_COLLAPSE_MS = 90_000;

export interface SubLaneState {
  /** True iff the sub-lane should be visible. */
  open: boolean;
  /** Wall-clock ms when the most recent dispatch happened. */
  dispatchedAtMs: number | null;
  /** Wall-clock ms of the matching return, if seen. */
  returnedAtMs: number | null;
}

/**
 * Given a chronologically-sorted span list and the current wall-clock,
 * decide whether the sub-lane is open right now.
 *
 * Algorithm: walk backwards. The last dispatch defines the opening; if a
 * matching return comes after it, the sub-lane is closed; otherwise it
 * stays open until `AUTO_COLLAPSE_MS` past the last sub-agent activity.
 */
export function deriveSubLaneState(
  spans: Span[],
  nowMs: number,
  autoCollapseMs: number = AUTO_COLLAPSE_MS,
): SubLaneState {
  let lastDispatch: Span | null = null;
  let lastReturnAfterDispatch: Span | null = null;
  // Find the most recent dispatch.
  for (let i = spans.length - 1; i >= 0; i--) {
    const s = spans[i];
    if (s.action.kind === 'subagent_dispatch') {
      lastDispatch = s;
      break;
    }
  }
  if (!lastDispatch) return { open: false, dispatchedAtMs: null, returnedAtMs: null };

  // Look forward from the dispatch for a matching return.
  let lastSubagentTs = lastDispatch.timestamp;
  const dispatchIdx = spans.indexOf(lastDispatch);
  for (let i = dispatchIdx + 1; i < spans.length; i++) {
    const s = spans[i];
    if (s.action.kind === 'subagent_return') {
      lastReturnAfterDispatch = s;
      break;
    }
    if (s.isSidechain) {
      lastSubagentTs = Math.max(lastSubagentTs, s.timestamp);
    }
  }

  if (lastReturnAfterDispatch) {
    return {
      open: false,
      dispatchedAtMs: lastDispatch.timestamp,
      returnedAtMs: lastReturnAfterDispatch.timestamp,
    };
  }
  // Auto-collapse if quiet long enough.
  if (nowMs - lastSubagentTs > autoCollapseMs) {
    return {
      open: false,
      dispatchedAtMs: lastDispatch.timestamp,
      returnedAtMs: null,
    };
  }
  return { open: true, dispatchedAtMs: lastDispatch.timestamp, returnedAtMs: null };
}
