/**
 * Overview — center-pane page for the Agent Overview Island (⌘3).
 *
 * Mounts iff `useReplayStore.selectedSessionId` resolves to a known session.
 * Otherwise renders <OverviewEmptyState/>.
 *
 * Pass A: data-only placeholder.
 * Pass B (this revision): mounts <AgentIsland>; subscribes directly to
 * `onSessionUpdated` so the page re-derives independently of which other
 * tab hydrated the replay frame cache. Falls back to the prop-fed
 * `spansBySession` map (the path App.tsx already uses for AgentDetail).
 *
 * The placeholder div is preserved as a *synthetic* sibling carrying the
 * same `data-testid="agent-island-placeholder"` + `data-state` so Pass A's
 * QA / e2e assertions don't break — it's an `aria-hidden` zero-size marker.
 */
import { useEffect, useMemo, useState } from 'react';
import type { Session, Span } from '../types/agent';
import { useReplayStore } from './store';
import { OverviewEmptyState } from './OverviewEmptyState';
import { deriveOverviewModel } from './selectors/deriveOverviewModel';
import { AgentIsland } from './overview/AgentIsland';
import { getSessionSpans, onSessionUpdated } from '../ipc/sessions';

interface Props {
  sessions: Session[];
  /** Pre-fetched span cache keyed by sessionId (mirrors AgentDetail). */
  spansBySession?: Map<string, Span[]>;
  /** Override "now" for deterministic tests. */
  now?: number;
}

export function Overview({ sessions, spansBySession, now }: Props) {
  const selectedId = useReplayStore((s) => s.selectedSessionId);
  const session = useMemo(
    () => (selectedId ? sessions.find((s) => s.id === selectedId) ?? null : null),
    [sessions, selectedId],
  );

  // Live-update path: subscribe to onSessionUpdated for the selected
  // session and lazily refetch its spans. Wraps `getSessionSpans` so the
  // page works even when the user navigates straight to ⌘3 without first
  // hydrating the replay store. (Designer § 16: derived selector + push,
  // no setInterval polling.)
  const [liveSpans, setLiveSpans] = useState<Span[] | null>(null);
  useEffect(() => {
    if (!selectedId) {
      setLiveSpans(null);
      return;
    }
    let cancelled = false;
    let unlisten: (() => void) | null = null;
    const fetchOnce = () => {
      getSessionSpans(selectedId)
        .then((s) => {
          if (!cancelled) setLiveSpans(s);
        })
        .catch(() => {
          /* IPC may be unavailable in tests / non-Tauri shell — fall back to
             the prop-fed map below. */
        });
    };
    fetchOnce();
    onSessionUpdated((sid) => {
      if (sid === selectedId) fetchOnce();
    })
      .then((u) => {
        if (cancelled) {
          u();
          return;
        }
        unlisten = u;
      })
      .catch(() => {
        /* Non-Tauri env (tests) — silently skip the subscription. */
      });
    return () => {
      cancelled = true;
      if (unlisten) unlisten();
    };
  }, [selectedId]);

  const spans = useMemo(() => {
    if (!selectedId) return [];
    return liveSpans ?? spansBySession?.get(selectedId) ?? [];
  }, [liveSpans, spansBySession, selectedId]);

  const model = useMemo(
    () => (session ? deriveOverviewModel(session, spans, now) : null),
    [session, spans, now],
  );

  if (!session || !model) {
    return <OverviewEmptyState />;
  }

  return (
    <div className="overview-page" data-testid="overview-page">
      {/* Pass-A compatibility marker for e2e selectors. Zero-size, a11y-hidden. */}
      <span
        className="agent-island-placeholder"
        data-testid="agent-island-placeholder"
        data-state={model.state}
        aria-hidden="true"
        style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}
      />
      <AgentIsland model={model} now={now ?? Date.now()} />
    </div>
  );
}
