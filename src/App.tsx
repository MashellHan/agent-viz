import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  getSessionSpans,
  listSessions,
  onSessionListChanged,
  rescan,
} from './ipc/sessions';
import { SessionList } from './components/SessionList';
import { SidebarTabs } from './components/SidebarTabs';
import { ModeTabs, type CenterMode } from './replay/ModeTabs';
import { ReplayShell } from './replay/ReplayShell';
import { AgentDetail } from './replay/AgentDetail';
import { LiveFlowShell } from './flow/LiveFlowShell';
import { useReplayStore } from './replay/store';
import { deriveTitle } from './replay/selectors/deriveTitle';
import {
  partitionSessionsByTab,
  type SidebarTab,
} from './replay/selectors/deriveSidebarTab';
import { hydrateCenterMode } from './replay/selectors/hydrateCenterMode';
import { Inspector } from './inspector/Inspector';
import { KIND_META } from './components/KindIcon';
import { summarizeSpan } from './replay/flow/FlowNodeDom';
import type { Session, Span } from './types/agent';
import { recordPhase, recordPhaseSync, recordPhaseDirect } from './perf/recordPhase';
import { PerfHud } from './perf/PerfHud';
import './App.css';
import './replay/replay.css';

// perf-monitoring: surface the URL gate once at module evaluation so render
// is a pure read. ⌘⇧P toggle flips a sessionStorage flag the HUD honors.
const PERF_HUD_ENABLED =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('perf') === 'hud';
const PERF_HUD_HIDDEN_KEY = 'agent-viz.perf-hud.hidden';

// Cold-start marker: time from module-evaluation to the first React commit
// of <App>. Captured at module-load so the closure remembers it across
// re-renders.
const COLD_START_T0 =
  typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();

export default function App() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  // perf-monitoring: HUD-hidden flag persisted to sessionStorage so ⌘⇧P
  // survives in-tab reloads (Designer §0 Q-DESIGN-2). Only meaningful when
  // PERF_HUD_ENABLED is true; the flag itself is read regardless so the
  // toggle doesn't need conditional state.
  const [perfHudHidden, setPerfHudHidden] = useState<boolean>(() => {
    if (typeof sessionStorage === 'undefined') return false;
    return sessionStorage.getItem(PERF_HUD_HIDDEN_KEY) === '1';
  });
  useEffect(() => {
    if (typeof sessionStorage === 'undefined') return;
    try {
      sessionStorage.setItem(PERF_HUD_HIDDEN_KEY, perfHudHidden ? '1' : '0');
    } catch {
      /* quota / disabled — ignore */
    }
  }, [perfHudHidden]);
  // session-agent-detail iter-1 (B1 hotpatch): sidebar lifecycle filter.
  // Default tab = 'active'; persists to localStorage under
  // `agent-viz.sidebarTab`.
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>(() => {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem('agent-viz.sidebarTab');
      if (saved === 'active' || saved === 'idle' || saved === 'ended') return saved;
    }
    return 'active';
  });
  useEffect(() => {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem('agent-viz.sidebarTab', sidebarTab);
    } catch {
      /* quota / disabled — ignore */
    }
  }, [sidebarTab]);
  // URL param `?mode=replay|overview` lets QA / screenshot tooling boot
  // directly into a mode without simulating clicks. Optional `&view=graph`
  // opens the Graph variant straight away (used by the iter1 follow-up
  // real-shell screenshot pipeline).
  // Iter-2: Replay is now the default mode (re-promoted as primary surface);
  // user choice persists to localStorage under `agent-viz.mode`. The
  // `swimlane-retire` feature (v0.4.4) silently migrates legacy `'swimlane'`
  // values (URL or storage) to `'overview'` via `hydrateCenterMode`.
  const [centerMode, setCenterMode] = useState<CenterMode>(() => {
    if (typeof window === 'undefined') return 'replay';
    const urlMode = new URLSearchParams(window.location.search).get('mode');
    const storage = typeof localStorage !== 'undefined' ? localStorage : null;
    return hydrateCenterMode({ urlMode, storage });
  });
  // Persist mode choice across launches.
  useEffect(() => {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem('agent-viz.mode', centerMode);
    } catch {
      /* quota / disabled — ignore */
    }
  }, [centerMode]);
  const setReplayView = useReplayStore((s) => s.setView);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const v = new URLSearchParams(window.location.search).get('view');
    if (v === 'graph') setReplayView('graph');
  }, [setReplayView]);
  const enterReplay = useReplayStore((s) => s.enterReplay);
  const exitReplay = useReplayStore((s) => s.exitReplay);
  const replayActiveSessionId = useReplayStore((s) => s.activeSessionId);
  const setSelectedSessionId = useReplayStore((s) => s.setSelectedSessionId);
  const selectedSessionId = useReplayStore((s) => s.selectedSessionId);
  // session-agent-detail iter-1, Pass A: mirror sidebar selection into the
  // replay store so AgentDetail can scope. Independent from `activeSessionId`
  // (which tracks the hydrated frame cache).
  useEffect(() => {
    setSelectedSessionId(selectedId);
  }, [selectedId, setSelectedSessionId]);

  const refresh = useCallback(async () => {
    try {
      const list = await listSessions();
      setSessions(list);
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error('list_sessions failed', e);
    }
  }, []);

  // Initial load + subscribe to backend list-changed events.
  useEffect(() => {
    // perf-monitoring: cold-start.first_paint (time from module evaluation
    // to the first effect that fires after mount) plus the first
    // list_sessions IPC under cold_start.list_sessions.
    const firstPaintMs =
      (typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now()) - COLD_START_T0;
    recordPhaseDirect('cold_start.first_paint', firstPaintMs, 'ts');
    void recordPhase('cold_start.list_sessions', refresh);
    let unlisten: (() => void) | null = null;
    onSessionListChanged(() => {
      refresh();
    }).then((u) => {
      unlisten = u;
    });
    return () => {
      if (unlisten) unlisten();
    };
  }, [refresh]);

  // ⌘R / ⌘⇧D global shortcuts.
  useEffect(() => {
    const onKey = async (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        setScanning(true);
        try {
          await rescan();
          await refresh();
        } finally {
          setScanning(false);
        }
      } else if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        const cur = document.documentElement.getAttribute('data-theme');
        document.documentElement.setAttribute('data-theme', cur === 'dark' ? 'light' : 'dark');
      } else if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key === '1') {
        e.preventDefault();
        recordPhaseSync('mode_switch.to_flow', () => setCenterMode('flow'));
      } else if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key === '2') {
        // ⌘2 — Replay (was Flow pre-flow-live-activity split).
        e.preventDefault();
        recordPhaseSync('mode_switch.to_replay', () => setCenterMode('replay'));
      } else if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key === '3') {
        e.preventDefault();
        recordPhaseSync('mode_switch.to_overview', () => setCenterMode('overview'));
      } else if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'b') {
        // ⌘B — toggle Inspector collapsed state (flow-layout-redesign AC4).
        e.preventDefault();
        useReplayStore.getState().toggleInspector();
      } else if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'p') {
        // ⌘⇧P — perf-monitoring HUD visibility toggle. Always wired (cheap)
        // even when ?perf=hud is absent; without the URL param the HUD is
        // not in the tree, so this is a no-op for non-dev users.
        e.preventDefault();
        setPerfHudHidden((h) => !h);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [refresh]);

  // Responsive auto-collapse at < 1100 px (flow-layout-redesign §2.1).
  // Does NOT mutate the user's persisted choice — autoCollapseInspector
  // restores `lastUserCollapsedState` when the viewport widens again.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const NARROW = 1100;
    const apply = () => {
      const narrow = window.innerWidth < NARROW;
      useReplayStore.getState().autoCollapseInspector(narrow);
    };
    apply();
    window.addEventListener('resize', apply);
    return () => window.removeEventListener('resize', apply);
  }, []);

  // Default-select the most-recent session once we have data.
  useEffect(() => {
    if (!selectedId && sessions.length > 0) {
      setSelectedId(sessions[0].id);
    }
  }, [sessions, selectedId]);

  // When the user switches to Replay mode (or selects a different session
  // while in Replay mode), hydrate the replay store with that session's
  // frames. The store's `enterReplay` is idempotent for the same session.
  useEffect(() => {
    if (centerMode !== 'replay') return;
    if (!selectedId) return;
    if (replayActiveSessionId === selectedId) return;
    let cancelled = false;
    // perf-monitoring: session_switch.hydrate covers the IPC + post-IPC
    // store mutation. session_switch.ipc isolates the network leg.
    const ipcStart =
      typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now();
    void recordPhase('session_switch.hydrate', async () => {
      const spans = await getSessionSpans(selectedId);
      const ipcEnd =
        typeof performance !== 'undefined' && typeof performance.now === 'function'
          ? performance.now()
          : Date.now();
      recordPhaseDirect('session_switch.ipc', ipcEnd - ipcStart, 'ts');
      if (cancelled) return;
      const sess = sessions.find((s) => s.id === selectedId);
      const label = sess?.cwd?.split('/').slice(-1)[0] || selectedId.slice(0, 8);
      enterReplay(selectedId, label, spans, 0);
    }).catch((e) => {
      // eslint-disable-next-line no-console
      console.error('replay hydrate failed', e);
    });
    return () => {
      cancelled = true;
    };
  }, [centerMode, selectedId, sessions, enterReplay, replayActiveSessionId]);

  // session-agent-detail iter-1 Pass B: surface the active session's spans
  // to AgentDetail so SubAgentRollup / SubAgentCardList can derive against
  // the same hydrated frame cache the Replay shell uses. Re-deriving the
  // Map identity only when the active session's frame array changes keeps
  // referential stability for AgentDetail's useMemo.
  const replayFrames = useReplayStore((s) =>
    s.activeSessionId ? s.sessions.get(s.activeSessionId)?.frames : undefined,
  );
  const spansBySession = useMemo(() => {
    const m = new Map<string, Span[]>();
    if (replayActiveSessionId && replayFrames) {
      m.set(replayActiveSessionId, replayFrames);
    }
    return m;
  }, [replayActiveSessionId, replayFrames]);

  // When leaving Replay mode, clear replay state so re-entry re-hydrates
  // fresh. (This also stops the rAF play loop.)
  useEffect(() => {
    if (centerMode !== 'replay' && replayActiveSessionId) {
      exitReplay();
    }
  }, [centerMode, replayActiveSessionId, exitReplay]);

  // Cross-session navigation handler for the replay drawer "open child" button.
  const handleOpenChildSession = useCallback(
    async (childSessionId: string) => {
      try {
        const frames = await getSessionSpans(childSessionId);
        const sess = sessions.find((s) => s.id === childSessionId);
        const label = sess?.cwd?.split('/').slice(-1)[0] || childSessionId.slice(0, 8);
        return { label, frames };
      } catch (e) {
        // eslint-disable-next-line no-console
        console.error('open child session failed', e);
        return null;
      }
    },
    [sessions],
  );

  // Inspector-shaped variant: opens the child session and pushes it onto
  // the replay breadcrumb. Mirrors the inlined work that ReplayDrawerHost
  // used to do (now retired).
  const handleNavigateChild = useCallback(
    async (childSessionId: string, label: string) => {
      const child = await handleOpenChildSession(childSessionId);
      if (!child) return;
      const store = useReplayStore.getState();
      store.setFrames(childSessionId, child.frames);
      store.pushBreadcrumb({ sessionId: childSessionId, label: child.label || label });
      useReplayStore.setState({
        activeSessionId: childSessionId,
        currentFrame: 0,
        selectedSpanId: null,
        drawerOpen: false,
      });
    },
    [handleOpenChildSession],
  );

  const liveCount = sessions.filter((s) => Date.now() - s.lastActivityAt < 30_000).length;
  // B1 hotpatch: bucket sessions by lifecycle tab and feed only the active
  // bucket into SessionList. Counts also feed SidebarTabs pills.
  const sidebarBuckets = useMemo(() => partitionSessionsByTab(sessions), [sessions]);
  const sidebarCounts = useMemo(
    () => ({
      active: sidebarBuckets.active.length,
      idle: sidebarBuckets.idle.length,
      ended: sidebarBuckets.ended.length,
    }),
    [sidebarBuckets],
  );
  const visibleSessions = sidebarBuckets[sidebarTab];

  // AC26 — handler the Flow cockpit's <EndedBanner> calls when the user
  // clicks "Open in Replay (⌘2) →". Same code path as the ⌘2 keymap.
  const handleJumpToReplay = useCallback(() => {
    recordPhaseSync('mode_switch.to_replay', () => setCenterMode('replay'));
  }, []);

  // Iter-2 wiring: derive each sidebar row's title from the replay store's
  // hydrated frame cache when present. Sessions the user has not yet opened
  // fall through to deriveTitle's cwd basename, which the SessionList
  // collision sentinel then suppresses to "(no preview)" if the basename
  // equals the project label.
  const replaySessions = useReplayStore((s) => s.sessions);
  const titleFor = useCallback(
    (sess: Session) => {
      const cached = replaySessions.get(sess.id);
      return deriveTitle(sess, cached?.frames ?? EMPTY_SPANS);
    },
    [replaySessions],
  );

  return (
    <div className="app">
      <aside className="left-pane">
        <header className="left-header">
          <div className="left-header-title t-title">
            Sessions{' '}
            <span className="t-meta t-secondary">
              {sessions.length}
              {liveCount > 0 && <> · {liveCount} live</>}
            </span>
          </div>
          {scanning && <div className="t-meta t-secondary">scanning…</div>}
        </header>
        <SidebarTabs tab={sidebarTab} counts={sidebarCounts} onChange={setSidebarTab} />
        {sessions.length === 0 ? (
          <div className="left-empty t-body t-secondary">
            No Claude Code sessions found in <code>~/.claude/projects/</code>. Run{' '}
            <code>⌘R</code> to rescan.
          </div>
        ) : visibleSessions.length === 0 ? (
          <div className="left-empty t-body t-secondary">
            No sessions in <strong>{sidebarTab}</strong>.
          </div>
        ) : (
          <SessionList
            sessions={visibleSessions}
            selectedId={selectedId}
            onSelect={setSelectedId}
            titleFor={titleFor}
          />
        )}
      </aside>
      <main className="center-pane">
        <ModeTabs mode={centerMode} onChange={setCenterMode} />
        {centerMode === 'flow' ? (
          <LiveFlowShell sessionId={selectedId} onJumpToReplay={handleJumpToReplay} />
        ) : selectedSessionId ? (
          <AgentDetail sessions={sessions} spansBySession={spansBySession} />
        ) : (
          <ReplayShell onOpenChildSession={handleOpenChildSession} />
        )}
      </main>
      <aside className="right-pane-host">
        <Inspector mode={centerMode} onNavigateChild={handleNavigateChild} />
      </aside>
      <footer className="footer t-micro">
        <FooterSelection />
        <span>↑↓ navigate</span>
        <span>Enter open</span>
        <span>⌘R rescan</span>
        <span>⌘⇧D theme</span>
        <span>⌘B inspector</span>
        {centerMode === 'replay' && (
          <>
            <span>Space play</span>
            <span>← → step</span>
            <span>T toggle view</span>
            <span>/ search</span>
          </>
        )}
        <span className="footer-spacer" />
        <span>
          {sessions.length} sessions{liveCount > 0 && <>, {liveCount} live</>}
        </span>
      </footer>
      {PERF_HUD_ENABLED && <PerfHud hidden={perfHudHidden} />}
    </div>
  );
}

/**
 * Footer "Selection: …" segment (flow-layout-redesign AC8). Subscribes to
 * the same store atom the Inspector reads so the two stay in lockstep.
 * Falls back to the auto-followed current frame when nothing is explicitly
 * selected (matches Inspector's resolution rule for Flow mode).
 */
function FooterSelection() {
  const selection = useReplayStore((s) => s.selection);
  const autoFollow = useReplayStore((s) => s.autoFollow);
  const currentFrame = useReplayStore((s) => s.currentFrame);
  const activeSessionId = useReplayStore((s) => s.activeSessionId);
  const frames = useReplayStore((s) => {
    const sid = s.activeSessionId;
    if (!sid) return EMPTY_SPANS;
    return s.sessions.get(sid)?.frames ?? EMPTY_SPANS;
  });
  void activeSessionId;

  let kindLabel: string | null = null;
  let summary: string | null = null;
  if (selection?.kind === 'span') {
    const sp = frames.find((f) => f.id === selection.spanId);
    if (sp) {
      kindLabel = KIND_META[sp.action.kind].label;
      summary = summarizeSpan(sp);
    }
  } else if (selection?.kind === 'session') {
    kindLabel = 'SESSION';
    summary = selection.sessionId.slice(0, 12);
  } else if (selection?.kind === 'agent') {
    kindLabel = 'AGENT';
    summary = selection.agentId;
  } else if (autoFollow && frames.length > 0) {
    const sp = frames[Math.min(currentFrame, frames.length - 1)];
    if (sp) {
      kindLabel = KIND_META[sp.action.kind].label;
      summary = summarizeSpan(sp);
    }
  }

  if (!kindLabel) {
    return (
      <span className="footer-selection" data-testid="footer-selection">
        <span className="footer-selection-kind">Selection:</span>
        <span>(none)</span>
      </span>
    );
  }
  const truncated = summary && summary.length > 80 ? summary.slice(0, 80) + '…' : summary;
  return (
    <span className="footer-selection" data-testid="footer-selection" title={summary ?? undefined}>
      <span className="footer-selection-kind">Selection: {kindLabel}</span>
      {truncated && <span>· "{truncated}"</span>}
    </span>
  );
}

const EMPTY_SPANS: Span[] = [];
