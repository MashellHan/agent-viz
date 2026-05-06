/**
 * useChildSessionPreloader — eagerly preload sub-agent child sessions into
 * the replay store so view-layer selectors (deriveCurrentActionDisplay,
 * deriveSubAgents → summarizeForCard) can resolve the latest child action.
 *
 * Without this, parent JSONLs that reference a child via `subagent_dispatch.
 * childSessionId` leave the child's spans absent from the in-store sessions
 * map until the user enters Replay mode for that child. The result (see
 * QA bug 1 + 2 of replay-content-density iter-1) is that CurrentActionBlock
 * falls through to the parent-dispatch-terminated branch and the active
 * role-card body reads `SUBAGENT → …` instead of the child's terminal-style
 * action.
 *
 * Behaviour:
 *   - Walks `parentSpans` for `subagent_dispatch` entries.
 *   - Keeps only those that are LIVE: have a `childSessionId`, no matching
 *     `subagent_return` on the parent timeline, and were dispatched within
 *     the last `FRESHNESS_MS` (5 min — same constant as
 *     deriveCurrentActionDisplay).
 *   - For each unique live child id NOT yet in the store (or fetched
 *     previously by this hook instance), calls `getSessionSpans(childId)`
 *     and writes the result via `setFrames(childId, spans)`.
 *   - Dedupes via a per-instance Set so re-renders never re-fetch.
 *   - Cancels in-flight fetches when `parentSessionId` changes (cleans up
 *     stale child entries are NOT evicted — the store keeps them for next
 *     time the user revisits the same parent; eviction would only be
 *     correct if we tracked which parent owns which child, which is a
 *     deeper refactor).
 *   - No-op when `parentSpans` is empty (e.g. AgentDetail mounted with no
 *     hydrated frames yet).
 */
import { useEffect, useRef } from 'react';
import type { Span } from '../types/agent';
import { getSessionSpans } from '../ipc/sessions';
import { useReplayStore } from './store';

const FRESHNESS_MS = 5 * 60_000;

export function useChildSessionPreloader(
  parentSessionId: string | null,
  parentSpans: Span[] | undefined,
  now?: number,
) {
  // Per-instance dedupe set. Keyed by childSessionId. Reset whenever the
  // parent changes so a fresh AgentDetail mount re-evaluates from scratch.
  const fetchedRef = useRef<Set<string>>(new Set());
  const lastParentRef = useRef<string | null>(null);
  if (lastParentRef.current !== parentSessionId) {
    fetchedRef.current = new Set();
    lastParentRef.current = parentSessionId;
  }

  useEffect(() => {
    if (!parentSessionId || !parentSpans || parentSpans.length === 0) return;
    const nowMs = now ?? Date.now();

    // Build a set of dispatch ids that already have a return on the parent.
    const returned = new Set<string>();
    for (const sp of parentSpans) {
      if (sp.action.kind === 'subagent_return') {
        returned.add(sp.action.parentSpanId);
      }
    }

    const liveChildIds = new Set<string>();
    for (const sp of parentSpans) {
      if (sp.action.kind !== 'subagent_dispatch') continue;
      const childId = sp.action.childSessionId;
      if (!childId) continue;
      if (returned.has(sp.id)) continue;
      if (nowMs - sp.timestamp > FRESHNESS_MS) continue;
      liveChildIds.add(childId);
    }

    if (liveChildIds.size === 0) return;

    let cancelled = false;
    const setFrames = useReplayStore.getState().setFrames;
    for (const childId of liveChildIds) {
      if (fetchedRef.current.has(childId)) continue;
      // Mark BEFORE the await to dedupe synchronous re-renders.
      fetchedRef.current.add(childId);
      getSessionSpans(childId)
        .then((spans) => {
          if (cancelled) return;
          setFrames(childId, spans);
        })
        .catch(() => {
          // On failure, allow a future render to retry.
          fetchedRef.current.delete(childId);
        });
    }

    return () => {
      cancelled = true;
    };
  }, [parentSessionId, parentSpans, now]);
}
