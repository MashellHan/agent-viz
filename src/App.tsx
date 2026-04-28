import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  getSessionSpans,
  listSessions,
  onSessionListChanged,
  rescan,
} from './ipc/sessions';
import { RightPane } from './components/RightPane';
import { SessionList } from './components/SessionList';
import { SidebarTabs } from './components/SidebarTabs';
import { Swimlane } from './swimlane/Swimlane';
import { ModeTabs, type CenterMode } from './replay/ModeTabs';
import { ReplayShell, ReplayDrawerHost } from './replay/ReplayShell';
import { AgentDetail } from './replay/AgentDetail';
import { useReplayStore } from './replay/store';
import {
  partitionSessionsByTab,
  type SidebarTab,
} from './replay/selectors/deriveSidebarTab';
import type { Session, Span } from './types/agent';
import './App.css';
import './swimlane/swimlane.css';
import './replay/replay.css';

export default function App() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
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
  // URL param `?mode=replay` lets QA / screenshot tooling boot directly into
  // Replay mode without simulating clicks. No-op when the param is absent.
  // Optional `&view=graph` opens the Graph variant straight away (used by
  // the iter1 follow-up real-shell screenshot pipeline).
  // Iter-2: Replay is now the default mode (re-promoted as primary surface);
  // user choice persists to localStorage under `agent-viz.mode`.
  const [centerMode, setCenterMode] = useState<CenterMode>(() => {
    if (typeof window === 'undefined') return 'replay';
    const m = new URLSearchParams(window.location.search).get('mode');
    if (m === 'replay' || m === 'swimlane') return m;
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem('agent-viz.mode');
      if (saved === 'replay' || saved === 'swimlane') return saved as CenterMode;
    }
    return 'replay';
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
    refresh();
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
        setCenterMode('replay');
      } else if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key === '2') {
        e.preventDefault();
        setCenterMode('swimlane');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [refresh]);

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
    getSessionSpans(selectedId)
      .then((spans) => {
        if (cancelled) return;
        const sess = sessions.find((s) => s.id === selectedId);
        const label = sess?.cwd?.split('/').slice(-1)[0] || selectedId.slice(0, 8);
        enterReplay(selectedId, label, spans, 0);
      })
      .catch((e) => {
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
    if (centerMode === 'swimlane' && replayActiveSessionId) {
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

  const selected = sessions.find((s) => s.id === selectedId) ?? null;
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
          />
        )}
      </aside>
      <main className="center-pane">
        <ModeTabs mode={centerMode} onChange={setCenterMode} />
        {centerMode === 'swimlane' ? (
          <Swimlane sessions={sessions} />
        ) : selectedSessionId ? (
          <AgentDetail sessions={sessions} spansBySession={spansBySession} />
        ) : (
          <ReplayShell onOpenChildSession={handleOpenChildSession} />
        )}
      </main>
      <aside className="right-pane-host">
        {centerMode === 'replay' ? (
          <ReplayDrawerHost onOpenChildSession={handleOpenChildSession} />
        ) : (
          <RightPane session={selected} />
        )}
      </aside>
      <footer className="footer t-micro">
        <span>↑↓ navigate</span>
        <span>Enter open</span>
        <span>⌘R rescan</span>
        <span>⌘⇧D theme</span>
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
    </div>
  );
}
