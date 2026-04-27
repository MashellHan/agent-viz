/**
 * Swimlane — the centre pane. Composes toolbar + lane stack + time ruler.
 * Owns the priming fetch (calls `getRecentSpans` once for the current
 * session set) and the live append (subscribes to `session-updated` events
 * and pulls deltas via `getSessionSpans(id, since)`).
 *
 * NB the single global rAF lives in `useLiveEdgeTick`, mounted here.
 */

import { useEffect, useMemo, useRef } from 'react';
import type { Session, SessionState } from '../types/agent';
import { deriveState } from '../types/agent';
import {
  getRecentSpans,
  getSessionSpans,
  onSessionUpdated,
} from '../ipc/sessions';
import { Lane } from './Lane';
import { TimeRuler } from './TimeRuler';
import { SwimlaneToolbar } from './SwimlaneToolbar';
import {
  useLiveEdgeTick,
  useSwimlaneShallow,
  useSwimlaneStore,
} from './store';
import { ZOOM_PRESETS, type ZoomPreset } from './positioning';

const LANE_HEIGHTS: Record<'compact' | 'default' | 'roomy', number> = {
  compact: 32,
  default: 48,
  roomy: 72,
};

interface SwimlaneProps {
  sessions: Session[];
}

export function Swimlane({ sessions }: SwimlaneProps) {
  useLiveEdgeTick();

  const containerRef = useRef<HTMLDivElement>(null);
  const { liveEdgeMs, scrubAt, density, pxPerSec, filter } = useSwimlaneShallow((s) => ({
    liveEdgeMs: s.liveEdgeMs,
    scrubAt: s.scrubAt,
    density: s.density,
    pxPerSec: s.pxPerSec,
    filter: s.filter,
  }));
  const setLaneSpans = useSwimlaneStore((s) => s.setLaneSpans);
  const appendLaneSpans = useSwimlaneStore((s) => s.appendLaneSpans);
  const removeLane = useSwimlaneStore((s) => s.removeLane);

  // Visible filtered session list -----------------------------------------
  const visibleSessions = useMemo(() => {
    const now = liveEdgeMs;
    return sessions.filter((s) => {
      const st = deriveState(s, now);
      if (!filter.states.has(st)) return false;
      if (!filter.sources.has(s.source)) return false;
      if (filter.query) {
        const q = filter.query.toLowerCase();
        const hay = (s.cwd + ' ' + (s.gitBranch ?? '') + ' ' + s.id).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sessions, liveEdgeMs, filter]);

  // Counts for toolbar chips ---------------------------------------------
  const stateCounts = useMemo(() => {
    const c: Record<SessionState, number> = { live: 0, idle: 0, waiting: 0, ended: 0 };
    for (const s of sessions) c[deriveState(s, liveEdgeMs)]++;
    return c;
  }, [sessions, liveEdgeMs]);

  // Prime: fetch recent spans for visible sessions in one IPC ------------
  // Re-run when session-id-set changes.
  const visibleIds = useMemo(
    () => visibleSessions.map((s) => s.id).sort().join('|'),
    [visibleSessions],
  );
  useEffect(() => {
    let cancelled = false;
    if (visibleSessions.length === 0) return;
    const ids = visibleSessions.map((s) => s.id);
    // Visible window = current zoom preset window; prime ~2x of that for
    // safety.
    const winMs = 2 * (1000 * (visibleSessions.length ? 60 : 60));
    const since = Date.now() - Math.max(winMs, 60 * 60_000); // ≥ last hour
    getRecentSpans(ids, since)
      .then((map) => {
        if (cancelled) return;
        for (const id of ids) {
          const ss = map[id] ?? [];
          setLaneSpans(id, ss);
        }
      })
      .catch((e) => {
        // eslint-disable-next-line no-console
        console.warn('getRecentSpans failed', e);
      });
    return () => {
      cancelled = true;
    };
  }, [visibleIds, setLaneSpans]); // eslint-disable-line react-hooks/exhaustive-deps

  // Drop store entries for sessions that disappeared --------------------
  useEffect(() => {
    const present = new Set(sessions.map((s) => s.id));
    const cur = useSwimlaneStore.getState().lanes;
    for (const id of cur.keys()) {
      if (!present.has(id)) removeLane(id);
    }
  }, [sessions, removeLane]);

  // Live append: subscribe to session-updated -----------------------------
  useEffect(() => {
    let unlisten: (() => void) | null = null;
    onSessionUpdated((sid) => {
      const cur = useSwimlaneStore.getState().lanes.get(sid);
      const since = cur?.lastSeenTs ?? 0;
      getSessionSpans(sid, since).then((ss) => {
        if (ss.length > 0) appendLaneSpans(sid, ss);
      });
    }).then((u) => {
      unlisten = u;
    });
    return () => {
      if (unlisten) unlisten();
    };
  }, [appendLaneSpans]);

  // Plot width = container width - lane header (200px). Recomputed on resize.
  const plotWidthPx = useContainerPlotWidth(containerRef);

  // Active zoom: nearest preset (purely informational for the toolbar).
  const _activeZoom: ZoomPreset = useMemo(() => {
    return (Object.keys(ZOOM_PRESETS) as ZoomPreset[]).reduce<ZoomPreset>((best, z) => {
      const target = (plotWidthPx * 1000) / ZOOM_PRESETS[z];
      const t2 = (plotWidthPx * 1000) / ZOOM_PRESETS[best];
      return Math.abs(target - pxPerSec) < Math.abs(t2 - pxPerSec) ? z : best;
    }, '10m');
  }, [plotWidthPx, pxPerSec]);

  const rightEdgeMs = scrubAt === 'live' ? liveEdgeMs : scrubAt;
  const laneHeight = LANE_HEIGHTS[density];

  return (
    <div className="swimlane-root" data-testid="swimlane" ref={containerRef}>
      <SwimlaneToolbar plotWidthPx={plotWidthPx} stateCounts={stateCounts} />
      <div className="lane-stack" role="grid" aria-label="Session swimlane">
        {visibleSessions.length === 0 ? (
          <div className="swimlane-empty t-body t-secondary">
            No sessions match the current filter.
          </div>
        ) : (
          visibleSessions.map((s) => (
            <Lane
              key={s.id}
              session={s}
              plotWidthPx={plotWidthPx}
              rightEdgeMs={rightEdgeMs}
              heightPx={laneHeight}
            />
          ))
        )}
      </div>
      <TimeRuler zoom={_activeZoom} plotWidthPx={plotWidthPx} />
    </div>
  );
}

function useContainerPlotWidth(ref: React.RefObject<HTMLDivElement | null>): number {
  // Subscribe to width via ResizeObserver. Default to a sane value during SSR / tests.
  const [w, setW] = useReactState<number>(880);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) {
        const total = e.contentRect.width;
        const plot = Math.max(200, total - /* LANE_HEADER_W */ 200);
        setW(plot);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return w;
}

// Re-export from React (kept inline-imported to avoid a stray top-level import line).
import { useState as useReactState } from 'react';
