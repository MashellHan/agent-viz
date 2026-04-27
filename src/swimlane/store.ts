/**
 * Zustand store — the swimlane's single source of truth for lane data,
 * cursor, zoom, density, filters and view mode.
 *
 * Why Zustand and not React context: per Designer § 15 we have three surfaces
 * (SessionList, Swimlane, RightPane) all reading/mutating the same selection
 * state plus each lane subscribing to its own span slice. Context re-renders
 * every consumer subtree on any change; Zustand selectors let lanes subscribe
 * narrowly.
 *
 * Single global rAF: a `tick()` action advances `liveEdgeMs` once per frame
 * while `scrubAt === 'live'`. Mounted exactly once by the `<Swimlane>` root
 * via the `useLiveEdgeTick()` hook; lanes do NOT schedule their own rAFs.
 */

import { useEffect } from 'react';
import { create } from 'zustand';
import { shallow } from 'zustand/shallow';
import { useStoreWithEqualityFn } from 'zustand/traditional';
import type { AgentActionKind, SessionState, Span, SessionSource } from '../types/agent';

export type ViewMode = 'swimlane' | 'list';
export type Density = 'compact' | 'default' | 'roomy';

export interface LaneState {
  spans: Span[];
  lastSeenTs: number;
}

export interface BurstSelection {
  sessionId: string;
  /** Indices into the lane's span array. */
  spanIds: string[];
  /** Anchor (svg-relative) for the popover. */
  anchorX: number;
  anchorY: number;
}

export interface FilterState {
  states: Set<SessionState>;
  sources: Set<SessionSource>;
  /** Excluded kinds (additive — empty set means show all). */
  kindsExcluded: Set<AgentActionKind>;
  query: string;
}

export interface SwimlaneState {
  view: ViewMode;
  lanes: Map<string, LaneState>;
  liveEdgeMs: number;
  scrubAt: number | 'live';
  pxPerSec: number;
  density: Density;
  filter: FilterState;
  /** ⌘E elastic-gap mode — compresses silences > 30s into 12px stamps. */
  elasticGap: boolean;
  /** Currently focused lane (for kbd nav). */
  focusedSessionId: string | null;
  /** Currently selected dot/span across all lanes. */
  selectedSpanId: string | null;
  /** Currently open burst-cluster popover (null = none). */
  selectedBurst: BurstSelection | null;

  // Actions ----------------------------------------------------------------
  setView: (v: ViewMode) => void;
  setLaneSpans: (sessionId: string, spans: Span[]) => void;
  appendLaneSpans: (sessionId: string, newSpans: Span[]) => void;
  removeLane: (sessionId: string) => void;
  tick: (nowMs?: number) => void;
  setScrubAt: (s: number | 'live') => void;
  setPxPerSec: (n: number) => void;
  setDensity: (d: Density) => void;
  toggleFilterState: (s: SessionState) => void;
  toggleFilterSource: (s: SessionSource) => void;
  toggleFilterKind: (k: AgentActionKind) => void;
  resetKindFilter: () => void;
  setFilterQuery: (q: string) => void;
  setFocusedSessionId: (id: string | null) => void;
  setSelectedSpanId: (id: string | null) => void;
  setElasticGap: (on: boolean) => void;
  toggleElasticGap: () => void;
  setSelectedBurst: (b: BurstSelection | null) => void;
  /** Move focused lane up or down (delta = -1 / +1) within a sorted id list. */
  moveFocus: (orderedIds: string[], delta: 1 | -1) => void;
}

const DEFAULT_PX_PER_SEC = 880 / 600; // 10-min visible window over ~880px

function defaultFilter(): FilterState {
  return {
    states: new Set<SessionState>(['live', 'idle', 'waiting']),
    sources: new Set<SessionSource>(['claude-code', 'codex-cli', 'cursor-agent', 'custom']),
    kindsExcluded: new Set<AgentActionKind>(),
    query: '',
  };
}

export const useSwimlaneStore = create<SwimlaneState>((set) => ({
  view: 'swimlane',
  lanes: new Map(),
  liveEdgeMs: Date.now(),
  scrubAt: 'live',
  pxPerSec: DEFAULT_PX_PER_SEC,
  density: 'default',
  filter: defaultFilter(),
  elasticGap: false,
  focusedSessionId: null,
  selectedSpanId: null,
  selectedBurst: null,

  setView: (v) => set({ view: v }),

  setLaneSpans: (sessionId, spans) =>
    set((s) => {
      const next = new Map(s.lanes);
      const sorted = [...spans].sort((a, b) => a.timestamp - b.timestamp);
      const lastSeen = sorted.length ? sorted[sorted.length - 1].timestamp : 0;
      next.set(sessionId, { spans: sorted, lastSeenTs: lastSeen });
      return { lanes: next };
    }),

  appendLaneSpans: (sessionId, newSpans) =>
    set((s) => {
      if (newSpans.length === 0) return {};
      const next = new Map(s.lanes);
      const cur = next.get(sessionId);
      if (!cur) {
        const sorted = [...newSpans].sort((a, b) => a.timestamp - b.timestamp);
        next.set(sessionId, {
          spans: sorted,
          lastSeenTs: sorted[sorted.length - 1].timestamp,
        });
      } else {
        const seen = new Set(cur.spans.map((sp) => sp.id));
        const dedup = newSpans.filter((sp) => !seen.has(sp.id));
        if (dedup.length === 0) return {};
        const merged = [...cur.spans, ...dedup].sort(
          (a, b) => a.timestamp - b.timestamp,
        );
        next.set(sessionId, {
          spans: merged,
          lastSeenTs: merged[merged.length - 1].timestamp,
        });
      }
      return { lanes: next };
    }),

  removeLane: (sessionId) =>
    set((s) => {
      if (!s.lanes.has(sessionId)) return {};
      const next = new Map(s.lanes);
      next.delete(sessionId);
      return { lanes: next };
    }),

  tick: (nowMs) =>
    set((s) => {
      if (s.scrubAt !== 'live') return {};
      return { liveEdgeMs: nowMs ?? Date.now() };
    }),

  setScrubAt: (sc) =>
    set(() => ({
      scrubAt: sc,
      ...(sc === 'live' ? { liveEdgeMs: Date.now() } : {}),
    })),

  setPxPerSec: (n) => set({ pxPerSec: n }),
  setDensity: (d) => set({ density: d }),

  toggleFilterState: (st) =>
    set((s) => {
      const next = new Set(s.filter.states);
      if (next.has(st)) next.delete(st);
      else next.add(st);
      return { filter: { ...s.filter, states: next } };
    }),

  toggleFilterSource: (src) =>
    set((s) => {
      const next = new Set(s.filter.sources);
      if (next.has(src)) next.delete(src);
      else next.add(src);
      return { filter: { ...s.filter, sources: next } };
    }),

  setFilterQuery: (q) =>
    set((s) => ({ filter: { ...s.filter, query: q } })),

  setFocusedSessionId: (id) => set({ focusedSessionId: id }),
  setSelectedSpanId: (id) => set({ selectedSpanId: id }),

  toggleFilterKind: (k) =>
    set((s) => {
      const next = new Set(s.filter.kindsExcluded);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return { filter: { ...s.filter, kindsExcluded: next } };
    }),

  resetKindFilter: () =>
    set((s) => ({ filter: { ...s.filter, kindsExcluded: new Set() } })),

  setElasticGap: (on) => set({ elasticGap: on }),
  toggleElasticGap: () => set((s) => ({ elasticGap: !s.elasticGap })),
  setSelectedBurst: (b) => set({ selectedBurst: b }),

  moveFocus: (orderedIds, delta) =>
    set((s) => {
      if (orderedIds.length === 0) return {};
      const cur = s.focusedSessionId;
      const idx = cur ? orderedIds.indexOf(cur) : -1;
      let next: number;
      if (idx === -1) {
        next = delta > 0 ? 0 : orderedIds.length - 1;
      } else {
        next = Math.max(0, Math.min(orderedIds.length - 1, idx + delta));
      }
      return { focusedSessionId: orderedIds[next] };
    }),
}));

/**
 * Mount once at the top of the swimlane to drive the live-edge slide. Single
 * global rAF — lanes never schedule their own. Throttles to ~30fps so the
 * 1s/s slide feels smooth without burning frames during steady state.
 */
export function useLiveEdgeTick() {
  const tick = useSwimlaneStore((s) => s.tick);
  useEffect(() => {
    let raf = 0;
    let lastTick = 0;
    const FRAME_BUDGET_MS = 33; // ~30 fps
    const loop = (now: number) => {
      if (now - lastTick >= FRAME_BUDGET_MS) {
        lastTick = now;
        tick();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [tick]);
}

/** Selector helper — narrowly subscribe to one lane's slice. */
export function useLane(sessionId: string): LaneState | undefined {
  return useSwimlaneStore((s) => s.lanes.get(sessionId));
}

/** Re-export shallow eq + a typed selector helper for compound subscriptions. */
export function useSwimlaneShallow<T>(selector: (s: SwimlaneState) => T): T {
  return useStoreWithEqualityFn(useSwimlaneStore, selector, shallow);
}
