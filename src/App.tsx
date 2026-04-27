import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import "./App.css";

type LiveSession = {
  pid: number;
  sessionId: string;
  cwd: string;
  startedAt: number;
  kind: string;
  entrypoint: string;
  alive: boolean;
};

type TranscriptEvent = {
  ts: string | null;
  role: string | null;
  kind: "message" | "tool_use" | "tool_result" | "other";
  summary: string;
};

type TodoItem = {
  content: string;
  status: string;
  activeForm: string | null;
};

const REFRESH_MS = 2000;

function fmtAge(ms: number) {
  const s = Math.floor(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  return `${h}h${m % 60}m`;
}

export default function App() {
  const [sessions, setSessions] = useState<LiveSession[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [events, setEvents] = useState<TranscriptEvent[]>([]);
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [showDead, setShowDead] = useState(false);

  useEffect(() => {
    let mounted = true;
    const tick = async () => {
      try {
        const list = await invoke<LiveSession[]>("list_live_sessions");
        if (mounted) setSessions(list);
      } catch (e) {
        console.error(e);
      }
    };
    tick();
    const id = setInterval(tick, REFRESH_MS);
    return () => {
      mounted = false;
      clearInterval(id);
    };
  }, []);

  useEffect(() => {
    if (!selected) return;
    const s = sessions.find((x) => x.sessionId === selected);
    if (!s) return;
    let mounted = true;
    const tick = async () => {
      try {
        const [evs, td] = await Promise.all([
          invoke<TranscriptEvent[]>("read_transcript", {
            cwd: s.cwd,
            sessionId: s.sessionId,
            limit: 100,
          }),
          invoke<TodoItem[]>("read_todos", { sessionId: s.sessionId }),
        ]);
        if (mounted) {
          setEvents(evs);
          setTodos(td);
        }
      } catch (e) {
        console.error(e);
      }
    };
    tick();
    const id = setInterval(tick, REFRESH_MS);
    return () => {
      mounted = false;
      clearInterval(id);
    };
  }, [selected, sessions]);

  const visible = sessions.filter((s) => showDead || s.alive);
  const sel = sessions.find((x) => x.sessionId === selected);

  return (
    <div className="app">
      <aside className="sidebar">
        <header>
          <h1>agent-viz</h1>
          <label>
            <input
              type="checkbox"
              checked={showDead}
              onChange={(e) => setShowDead(e.target.checked)}
            />
            show ended
          </label>
        </header>
        <ul className="sessions">
          {visible.map((s) => {
            const age = fmtAge(Date.now() - s.startedAt);
            const dirName = s.cwd.split("/").filter(Boolean).slice(-1)[0] || s.cwd;
            return (
              <li
                key={s.sessionId}
                className={`session ${s.alive ? "alive" : "dead"} ${
                  selected === s.sessionId ? "selected" : ""
                }`}
                onClick={() => setSelected(s.sessionId)}
              >
                <div className="row1">
                  <span className={`dot ${s.alive ? "g" : "r"}`} />
                  <span className="dir">{dirName}</span>
                  <span className="age">{age}</span>
                </div>
                <div className="row2">
                  pid {s.pid} · {s.kind || "?"}
                </div>
              </li>
            );
          })}
          {visible.length === 0 && <li className="empty">no sessions</li>}
        </ul>
      </aside>

      <main className="main">
        {!sel ? (
          <div className="placeholder">select a session</div>
        ) : (
          <>
            <div className="meta">
              <div className="cwd">{sel.cwd}</div>
              <div className="sub">
                {sel.sessionId} · pid {sel.pid} · {sel.alive ? "running" : "ended"}
              </div>
            </div>

            {todos.length > 0 && (
              <div className="todos">
                <h3>todos</h3>
                <ul>
                  {todos.map((t, i) => (
                    <li key={i} className={`todo ${t.status}`}>
                      <span className="status">{t.status}</span>
                      <span>
                        {t.status === "in_progress" && t.activeForm
                          ? t.activeForm
                          : t.content}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="events">
              <h3>activity</h3>
              <ul>
                {events.map((e, i) => (
                  <li key={i} className={`evt ${e.kind}`}>
                    <span className="role">{e.role || e.kind}</span>
                    <span className="summary">{e.summary}</span>
                  </li>
                ))}
                {events.length === 0 && <li className="empty">no events</li>}
              </ul>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
