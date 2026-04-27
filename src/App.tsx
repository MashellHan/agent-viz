import { useCallback, useEffect, useState } from 'react';
import {
  listSessions,
  onSessionListChanged,
  rescan,
} from './ipc/sessions';
import { RightPane } from './components/RightPane';
import { SessionList } from './components/SessionList';
import { Swimlane } from './swimlane/Swimlane';
import type { Session } from './types/agent';
import './App.css';
import './swimlane/swimlane.css';

export default function App() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);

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

  const selected = sessions.find((s) => s.id === selectedId) ?? null;
  const liveCount = sessions.filter((s) => Date.now() - s.lastActivityAt < 30_000).length;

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
        {sessions.length === 0 ? (
          <div className="left-empty t-body t-secondary">
            No Claude Code sessions found in <code>~/.claude/projects/</code>. Run{' '}
            <code>⌘R</code> to rescan.
          </div>
        ) : (
          <SessionList
            sessions={sessions}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
        )}
      </aside>
      <main className="center-pane">
        <Swimlane sessions={sessions} />
      </main>
      <aside className="right-pane-host">
        <RightPane session={selected} />
      </aside>
      <footer className="footer t-micro">
        <span>↑↓ navigate</span>
        <span>Enter open</span>
        <span>⌘R rescan</span>
        <span>⌘⇧D theme</span>
        <span className="footer-spacer" />
        <span>
          {sessions.length} sessions{liveCount > 0 && <>, {liveCount} live</>}
        </span>
      </footer>
    </div>
  );
}
