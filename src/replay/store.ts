/**
 * useReplayStore — single source of truth for the Replay canvas.
 *
 * Holds: per-session frame data, current frame, play/speed, view mode,
 * selection, search state, bookmarks, breadcrumb stack, autoFollow, drawer
 * visibility, and the lazy-diff "loaded" gate.
 *
 * Bookmarks persist to localStorage keyed by sessionId.
 */

import { useEffect } from 'react';
import { create } from 'zustand';
import type { Span } from '../types/agent';
import { sortSpans, SPEED_PRESETS, type Speed, speedToTickMs, clampFrame } from './frame';
import type { Crumb } from './breadcrumb';
import { popCrumb, pushCrumb, popToCrumb } from './breadcrumb';

export type ReplayView = 'flow' | 'timeline' | 'graph';
export type Density = 'compact' | 'default' | 'roomy';

export interface Bookmark {
  frame: number;
  label: string;
  note?: string;
  createdAt: number;
}

export interface ReplaySessionData {
  sessionId: string;
  frames: Span[]; // sorted
}

interface ReplayState {
  /** Active replay session id (null = no replay open). */
  activeSessionId: string | null;
  /**
   * Sidebar selection — which session the Agent Detail page is scoped to.
   * Independent from `activeSessionId` (which tracks the hydrated frame
   * cache). The Agent Detail shell mounts iff this is non-null.
   * (session-agent-detail iter-1, Pass A)
   */
  selectedSessionId: string | null;
  /** Per-session frame data. Keyed by sessionId. */
  sessions: Map<string, ReplaySessionData>;

  currentFrame: number;
  isPlaying: boolean;
  speed: Speed;
  view: ReplayView;
  density: Density;

  /** Selected span id (drawer focus) — independent of playhead. */
  selectedSpanId: string | null;
  /** Drawer visible? */
  drawerOpen: boolean;

  /** Search overlay state. */
  searchOpen: boolean;
  searchQuery: string;
  searchCaseSensitive: boolean;
  searchRegex: boolean;
  searchResults: number[]; // frame indices
  searchActiveIndex: number; // index into searchResults

  /** Bookmarks per session, keyed by sessionId. */
  bookmarks: Map<string, Bookmark[]>;

  /** Cross-session navigation breadcrumb stack. */
  breadcrumb: Crumb[];

  /** Live mode auto-follow (advances playhead to latest frame on append). */
  autoFollow: boolean;

  /** Has the diff viewer been lazily imported yet? */
  diffViewerLoaded: boolean;

  // Actions ----------------------------------------------------------------
  enterReplay: (sessionId: string, label: string, frames: Span[], frame?: number) => void;
  exitReplay: () => void;
  setFrames: (sessionId: string, frames: Span[]) => void;
  appendFrames: (sessionId: string, newFrames: Span[]) => void;
  setCurrentFrame: (n: number) => void;
  stepFrame: (delta: number) => void;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  setSpeed: (s: Speed) => void;
  setView: (v: ReplayView) => void;
  setDensity: (d: Density) => void;
  setSelected: (spanId: string | null) => void;
  setDrawerOpen: (open: boolean) => void;
  toggleDrawer: () => void;
  // Search
  openSearch: () => void;
  closeSearch: () => void;
  setSearchQuery: (q: string) => void;
  setSearchCaseSensitive: (b: boolean) => void;
  setSearchRegex: (b: boolean) => void;
  setSearchResults: (frames: number[]) => void;
  cycleSearch: (delta: 1 | -1) => void;
  // Bookmarks
  addBookmark: (frame: number, label: string) => void;
  removeBookmark: (frame: number) => void;
  updateBookmarkLabel: (frame: number, label: string) => void;
  // Breadcrumbs
  pushBreadcrumb: (c: Crumb) => void;
  popBreadcrumb: () => void;
  popToBreadcrumb: (idx: number) => void;
  clearBreadcrumb: () => void;
  // Live
  setAutoFollow: (b: boolean) => void;
  toggleAutoFollow: () => void;
  // Lazy
  markDiffViewerLoaded: () => void;
  // Sidebar selection (session-agent-detail iter-1, Pass A)
  setSelectedSessionId: (id: string | null) => void;

  /**
   * Sub-agent status filter for the AgentDetail rollup pills
   * (session-agent-detail iter-1, Pass B). When non-null, the SubAgentCardList
   * only renders cards whose `status` matches. Click same chip twice → null.
   */
  subAgentStatusFilter: 'active' | 'done' | 'failed' | 'stuck' | 'idle' | null;
  setSubAgentStatusFilter: (
    s: 'active' | 'done' | 'failed' | 'stuck' | 'idle' | null,
  ) => void;
}

function loadBookmarks(sessionId: string): Bookmark[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(`agent-viz.bookmarks.${sessionId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Bookmark[];
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

function saveBookmarks(sessionId: string, bookmarks: Bookmark[]): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(
      `agent-viz.bookmarks.${sessionId}`,
      JSON.stringify(bookmarks),
    );
  } catch {
    // Quota exceeded or storage disabled — silently ignore.
  }
}

export const useReplayStore = create<ReplayState>((set, get) => ({
  activeSessionId: null,
  selectedSessionId: null,
  sessions: new Map(),
  currentFrame: 0,
  isPlaying: false,
  speed: 1 as Speed,
  view: 'flow',
  density: 'default',
  selectedSpanId: null,
  drawerOpen: false,
  searchOpen: false,
  searchQuery: '',
  searchCaseSensitive: false,
  searchRegex: false,
  searchResults: [],
  searchActiveIndex: 0,
  bookmarks: new Map(),
  breadcrumb: [],
  autoFollow: true,
  diffViewerLoaded: false,

  enterReplay: (sessionId, label, frames, frame) =>
    set((s) => {
      const sorted = sortSpans(frames);
      const next = new Map(s.sessions);
      next.set(sessionId, { sessionId, frames: sorted });
      const bms = new Map(s.bookmarks);
      if (!bms.has(sessionId)) bms.set(sessionId, loadBookmarks(sessionId));
      return {
        activeSessionId: sessionId,
        sessions: next,
        currentFrame: clampFrame(sorted, frame ?? 0),
        isPlaying: false,
        bookmarks: bms,
        breadcrumb: [{ sessionId, label }],
        selectedSpanId: null,
        drawerOpen: false,
      };
    }),

  exitReplay: () =>
    set({
      activeSessionId: null,
      isPlaying: false,
      breadcrumb: [],
      drawerOpen: false,
      searchOpen: false,
    }),

  setFrames: (sessionId, frames) =>
    set((s) => {
      const sorted = sortSpans(frames);
      const next = new Map(s.sessions);
      next.set(sessionId, { sessionId, frames: sorted });
      return { sessions: next };
    }),

  appendFrames: (sessionId, newFrames) =>
    set((s) => {
      const cur = s.sessions.get(sessionId);
      const merged = cur ? mergeUnique(cur.frames, newFrames) : sortSpans(newFrames);
      const next = new Map(s.sessions);
      next.set(sessionId, { sessionId, frames: merged });
      const isActive = s.activeSessionId === sessionId;
      const newCurrent =
        isActive && s.autoFollow && !s.isPlaying === false /* play state irrelevant */
          ? merged.length - 1
          : isActive && s.autoFollow
          ? merged.length - 1
          : s.currentFrame;
      return {
        sessions: next,
        currentFrame: isActive ? clampFrame(merged, newCurrent) : s.currentFrame,
      };
    }),

  setCurrentFrame: (n) =>
    set((s) => {
      const cur = s.activeSessionId ? s.sessions.get(s.activeSessionId) : undefined;
      if (!cur) return { currentFrame: 0 };
      return { currentFrame: clampFrame(cur.frames, n) };
    }),

  stepFrame: (delta) =>
    set((s) => {
      const cur = s.activeSessionId ? s.sessions.get(s.activeSessionId) : undefined;
      if (!cur) return {};
      return { currentFrame: clampFrame(cur.frames, s.currentFrame + delta) };
    }),

  play: () => set({ isPlaying: true }),
  pause: () => set({ isPlaying: false }),
  togglePlay: () => set((s) => ({ isPlaying: !s.isPlaying })),
  setSpeed: (sp) => {
    if (!SPEED_PRESETS.includes(sp)) return;
    set({ speed: sp });
  },
  setView: (v) => set({ view: v }),
  setDensity: (d) => set({ density: d }),
  setSelected: (id) => set({ selectedSpanId: id, drawerOpen: id != null }),
  setDrawerOpen: (open) => set({ drawerOpen: open }),
  toggleDrawer: () => set((s) => ({ drawerOpen: !s.drawerOpen })),

  openSearch: () => set({ searchOpen: true }),
  closeSearch: () => set({ searchOpen: false }),
  setSearchQuery: (q) => set({ searchQuery: q }),
  setSearchCaseSensitive: (b) => set({ searchCaseSensitive: b }),
  setSearchRegex: (b) => set({ searchRegex: b }),
  setSearchResults: (frames) => set({ searchResults: frames, searchActiveIndex: 0 }),
  cycleSearch: (delta) =>
    set((s) => {
      if (s.searchResults.length === 0) return {};
      const next = (s.searchActiveIndex + delta + s.searchResults.length) % s.searchResults.length;
      return { searchActiveIndex: next, currentFrame: s.searchResults[next] };
    }),

  addBookmark: (frame, label) =>
    set((s) => {
      const sid = s.activeSessionId;
      if (!sid) return {};
      const bms = new Map(s.bookmarks);
      const cur = bms.get(sid) ?? [];
      if (cur.some((b) => b.frame === frame)) return {};
      const next = [...cur, { frame, label, createdAt: Date.now() }].sort(
        (a, b) => a.frame - b.frame,
      );
      bms.set(sid, next);
      saveBookmarks(sid, next);
      return { bookmarks: bms };
    }),

  removeBookmark: (frame) =>
    set((s) => {
      const sid = s.activeSessionId;
      if (!sid) return {};
      const bms = new Map(s.bookmarks);
      const cur = bms.get(sid) ?? [];
      const next = cur.filter((b) => b.frame !== frame);
      bms.set(sid, next);
      saveBookmarks(sid, next);
      return { bookmarks: bms };
    }),

  updateBookmarkLabel: (frame, label) =>
    set((s) => {
      const sid = s.activeSessionId;
      if (!sid) return {};
      const bms = new Map(s.bookmarks);
      const cur = bms.get(sid) ?? [];
      const next = cur.map((b) => (b.frame === frame ? { ...b, label } : b));
      bms.set(sid, next);
      saveBookmarks(sid, next);
      return { bookmarks: bms };
    }),

  pushBreadcrumb: (c) => set((s) => ({ breadcrumb: pushCrumb(s.breadcrumb, c) })),
  popBreadcrumb: () => set((s) => ({ breadcrumb: popCrumb(s.breadcrumb) })),
  popToBreadcrumb: (idx) => set((s) => ({ breadcrumb: popToCrumb(s.breadcrumb, idx) })),
  clearBreadcrumb: () => set({ breadcrumb: [] }),

  setAutoFollow: (b) => set({ autoFollow: b }),
  toggleAutoFollow: () => set((s) => ({ autoFollow: !s.autoFollow })),

  markDiffViewerLoaded: () => {
    if (get().diffViewerLoaded) return;
    set({ diffViewerLoaded: true });
  },

  setSelectedSessionId: (id) =>
    set((s) => (s.selectedSessionId === id ? {} : { selectedSessionId: id })),

  subAgentStatusFilter: null,
  setSubAgentStatusFilter: (f) =>
    set((s) => (s.subAgentStatusFilter === f ? {} : { subAgentStatusFilter: f })),
}));

function mergeUnique(existing: Span[], newer: Span[]): Span[] {
  const seen = new Set(existing.map((s) => s.id));
  const out = existing.slice();
  for (const sp of newer) {
    if (!seen.has(sp.id)) {
      out.push(sp);
      seen.add(sp.id);
    }
  }
  return sortSpans(out);
}

/** Convenience selector: the currently active session's frames. */
export function useActiveFrames(): Span[] {
  return useReplayStore((s) => {
    const sid = s.activeSessionId;
    if (!sid) return EMPTY;
    return s.sessions.get(sid)?.frames ?? EMPTY;
  });
}
const EMPTY: Span[] = [];

/**
 * Drives the play tick — advances `currentFrame` by 1 every (1000/fps) ms
 * while `isPlaying` is true. Mounted once by `<ReplayShell>`.
 */
export function useReplayTick() {
  const isPlaying = useReplayStore((s) => s.isPlaying);
  const speed = useReplayStore((s) => s.speed);
  const stepFrame = useReplayStore((s) => s.stepFrame);
  const pause = useReplayStore((s) => s.pause);

  useEffect(() => {
    if (!isPlaying) return;
    const tickMs = speedToTickMs(speed);
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      // Stop if we've reached the last frame.
      const st = useReplayStore.getState();
      const sid = st.activeSessionId;
      const total = sid ? st.sessions.get(sid)?.frames.length ?? 0 : 0;
      if (st.currentFrame >= total - 1) {
        pause();
        return;
      }
      if (now - last >= tickMs) {
        stepFrame(1);
        last = now;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, speed, stepFrame, pause]);
}
