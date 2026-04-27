/**
 * NodeDetailDrawer — 420px right-pane in Replay mode. Per-kind body via
 * <NodeBody/>. file_edit lazy-loads react-diff-viewer-continued.
 */
import { lazy, Suspense, useState } from 'react';
import { useActiveFrames, useReplayStore } from './store';
import { KIND_META, KindIcon } from '../components/KindIcon';
import type { AgentAction } from '../types/agent';

// Lazy-import the diff viewer ONLY when first needed (Q-DEV-2 / AC10).
const DiffViewerLazy = lazy(async () => {
  const mod = await import('react-diff-viewer-continued');
  // Mark in store so tests can assert the gate.
  useReplayStore.getState().markDiffViewerLoaded();
  return { default: ((mod as any).default ?? (mod as any)) as React.ComponentType<any> };
});

function fmtAbsTime(ms: number): string {
  if (!ms) return '—';
  return new Date(ms).toLocaleTimeString();
}

function fmtRel(ms: number, base: number): string {
  if (!ms || !base) return '—';
  const d = Math.max(0, Math.floor((ms - base) / 1000));
  const m = Math.floor(d / 60);
  const s = d % 60;
  return `+${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function NodeDetailDrawer({ onNavigateChild }: { onNavigateChild?: (childSessionId: string, label: string) => void }) {
  const drawerOpen = useReplayStore((s) => s.drawerOpen);
  const selectedSpanId = useReplayStore((s) => s.selectedSpanId);
  const setSelected = useReplayStore((s) => s.setSelected);
  const frames = useActiveFrames();

  if (!drawerOpen || !selectedSpanId) {
    return (
      <aside className="node-drawer" data-testid="node-drawer-empty">
        <div className="node-drawer-empty">
          Click any frame to inspect its node.
          <br />
          <span style={{ color: 'var(--text-tertiary)', fontSize: 11 }}>Esc closes the drawer.</span>
        </div>
      </aside>
    );
  }

  const idx = frames.findIndex((f) => f.id === selectedSpanId);
  const span = idx >= 0 ? frames[idx] : null;
  if (!span) {
    return <aside className="node-drawer" data-testid="node-drawer-empty" />;
  }
  const meta = KIND_META[span.action.kind];
  const baseMs = frames[0]?.timestamp ?? 0;

  return (
    <aside className="node-drawer" data-testid="node-drawer">
      <div className="drawer-header">
        <div className="drawer-header-row1">
          <KindIcon kind={span.action.kind} size={20} />
          <span className="drawer-kind-label" style={{ color: meta.color }}>
            {meta.label}
          </span>
          <button
            className="drawer-close"
            onClick={() => setSelected(null)}
            aria-label="Close drawer"
          >
            ×
          </button>
        </div>
        <div className="drawer-meta">
          Frame {idx + 1} / {frames.length} · {fmtAbsTime(span.timestamp)} · {fmtRel(span.timestamp, baseMs)}
          {span.durationMs != null && <> · {span.durationMs} ms</>}
          {span.tokenUsage && (
            <> · {(span.tokenUsage.input + span.tokenUsage.output).toLocaleString()} tokens</>
          )}
        </div>
      </div>
      <div className="drawer-body">
        <NodeBody action={span.action} onNavigateChild={onNavigateChild} />
      </div>
    </aside>
  );
}

function NodeBody({
  action,
  onNavigateChild,
}: {
  action: AgentAction;
  onNavigateChild?: (childSessionId: string, label: string) => void;
}) {
  switch (action.kind) {
    case 'user_message':
    case 'assistant_text':
      return <pre className="drawer-prose">{action.text}</pre>;
    case 'assistant_thinking':
      return <pre className="drawer-prose dim">{action.text}</pre>;
    case 'file_read':
      return (
        <div>
          <div className="drawer-section-label">file</div>
          <pre className="drawer-mono">{action.filePath}</pre>
          {(action.offset != null || action.limit != null) && (
            <div className="drawer-meta">
              offset {action.offset ?? 0} · limit {action.limit ?? '∞'} · {action.bytesReturned ?? 0} B
            </div>
          )}
        </div>
      );
    case 'file_edit':
      return <FileEditBody action={action} />;
    case 'file_write':
      return (
        <div>
          <div className="drawer-section-label">file</div>
          <pre className="drawer-mono">{action.filePath}</pre>
          <div className="drawer-meta">{action.bytesWritten ?? 0} bytes written</div>
        </div>
      );
    case 'bash':
      return <BashBody action={action} />;
    case 'grep':
      return (
        <div>
          <div className="drawer-section-label">pattern</div>
          <pre className="drawer-mono">{action.pattern}</pre>
          {action.path && (
            <>
              <div className="drawer-section-label">path</div>
              <pre className="drawer-mono">{action.path}</pre>
            </>
          )}
          <div className="drawer-meta">{action.matchCount ?? '?'} matches</div>
        </div>
      );
    case 'glob':
      return (
        <div>
          <div className="drawer-section-label">glob</div>
          <pre className="drawer-mono">{action.pattern}</pre>
          {action.path && <pre className="drawer-mono">{action.path}</pre>}
          <div className="drawer-meta">{action.matchCount ?? '?'} matches</div>
        </div>
      );
    case 'todo_update':
      return (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {action.todos.map((t, i) => (
            <li
              key={i}
              style={{
                display: 'flex',
                gap: 8,
                padding: '4px 0',
                color:
                  t.status === 'completed'
                    ? 'var(--text-tertiary)'
                    : t.status === 'in_progress'
                    ? 'var(--text-primary)'
                    : 'var(--text-body)',
                textDecoration: t.status === 'completed' ? 'line-through' : 'none',
                fontWeight: t.status === 'in_progress' ? 600 : 400,
              }}
            >
              <span style={{ width: 16, color: 'var(--text-secondary)' }}>
                {t.status === 'completed' ? '✔' : t.status === 'in_progress' ? '→' : '○'}
              </span>
              <span>{t.status === 'in_progress' && t.activeForm ? t.activeForm : t.content}</span>
            </li>
          ))}
        </ul>
      );
    case 'web_fetch':
      return (
        <div>
          <a href={action.url} target="_blank" rel="noreferrer" className="drawer-prose">
            {action.url}
          </a>
          <div className="drawer-meta">{action.ok ? '✔ ok' : '✘ failed'}</div>
        </div>
      );
    case 'web_search':
      return (
        <div>
          <pre className="drawer-mono">{action.query}</pre>
          <div className="drawer-meta">{action.resultCount ?? '?'} results</div>
        </div>
      );
    case 'mcp_tool_call':
      return <McpBody action={action} />;
    case 'skill_invoke':
      return (
        <div>
          <div className="drawer-section-label">skill</div>
          <pre className="drawer-mono">{action.skillName}</pre>
          <div className="drawer-section-label">args</div>
          <pre className="drawer-mono">{safeJson(action.args)}</pre>
        </div>
      );
    case 'subagent_dispatch':
      return (
        <div>
          <div className="drawer-section-label">agent</div>
          <pre className="drawer-mono">{action.agentType}</pre>
          <div className="drawer-section-label">prompt</div>
          <pre className="drawer-prose">{action.prompt}</pre>
          {action.childSessionId && (
            <button
              className="subagent-jump"
              data-testid="subagent-jump"
              onClick={() => onNavigateChild?.(action.childSessionId!, action.agentType)}
            >
              ↪ Open child session
            </button>
          )}
        </div>
      );
    case 'subagent_return':
      return (
        <div>
          <div className="drawer-meta">{action.ok ? '✔ ok' : '✘ failed'}</div>
          {action.resultPreview && (
            <pre className="drawer-prose">{action.resultPreview}</pre>
          )}
        </div>
      );
    case 'hook_fired':
      return (
        <div>
          <div className="drawer-section-label">{action.hookEvent}</div>
          <pre className="drawer-mono">{safeJson(action.payload)}</pre>
        </div>
      );
    case 'tool_other':
      return (
        <div>
          <div className="drawer-section-label">{action.toolName}</div>
          <div className="drawer-section-label">input</div>
          <pre className="drawer-mono">{safeJson(action.input)}</pre>
          {action.output != null && (
            <>
              <div className="drawer-section-label">output</div>
              <pre className="drawer-mono">{safeJson(action.output)}</pre>
            </>
          )}
        </div>
      );
    case 'unknown':
      return (
        <div>
          <div className="drawer-section-label">unknown — {action.rawType}</div>
          <pre className="drawer-mono">{action.reason}</pre>
        </div>
      );
  }
}

function safeJson(v: unknown): string {
  if (v == null) return 'null';
  try {
    return JSON.stringify(v, null, 2);
  } catch {
    return String(v);
  }
}

function FileEditBody({
  action,
}: {
  action: Extract<AgentAction, { kind: 'file_edit' }>;
}) {
  const oldStr = action.oldString ?? '';
  const newStr = action.newString ?? '';
  return (
    <div data-testid="file-edit-body">
      <div className="drawer-section-label">file</div>
      <pre className="drawer-mono">{action.filePath}</pre>
      <div className="drawer-section-label">diff</div>
      <Suspense
        fallback={
          <div className="drawer-mono" data-testid="diff-fallback">
            Loading diff viewer…
          </div>
        }
      >
        <DiffViewerLazy
          oldValue={oldStr}
          newValue={newStr}
          splitView={true}
          showDiffOnly={false}
          compareMethod={'diffWords' as any}
          useDarkTheme={typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'dark'}
        />
      </Suspense>
    </div>
  );
}

function BashBody({
  action,
}: {
  action: Extract<AgentAction, { kind: 'bash' }>;
}) {
  const [showStdout, setShowStdout] = useState(true);
  const [showStderr, setShowStderr] = useState(false);
  const exitCode = action.exitCode;
  const exitClass = action.timedOut ? 'warn' : exitCode === 0 ? 'ok' : 'err';
  const exitLabel = action.timedOut ? 'timed out' : `exit ${exitCode ?? '?'}`;
  return (
    <div>
      <div className="drawer-section-label">
        command
        <span className={`exit-badge ${exitClass}`}>{exitLabel}</span>
      </div>
      <pre className="drawer-mono">$ {action.command}</pre>
      {action.description && (
        <div className="drawer-meta">{action.description}</div>
      )}
      {action.stdout && (
        <div className="bash-section">
          <button className="bash-toggle" onClick={() => setShowStdout((s) => !s)}>
            {showStdout ? '▼' : '▶'} stdout
          </button>
          {showStdout && <pre className="bash-out">{action.stdout}</pre>}
        </div>
      )}
      {action.stderr && (
        <div className="bash-section">
          <button className="bash-toggle" onClick={() => setShowStderr((s) => !s)}>
            {showStderr ? '▼' : '▶'} stderr
          </button>
          {showStderr && <pre className="bash-out err">{action.stderr}</pre>}
        </div>
      )}
    </div>
  );
}

function McpBody({
  action,
}: {
  action: Extract<AgentAction, { kind: 'mcp_tool_call' }>;
}) {
  return (
    <div>
      <div className="drawer-section-label">
        {action.server} · {action.tool}
        <span className={`exit-badge ${action.ok ? 'ok' : 'err'}`}>
          {action.ok ? 'ok' : 'fail'}
        </span>
      </div>
      <div className="mcp-grid">
        <div>
          <div className="drawer-section-label">args</div>
          <pre className="drawer-mono">{safeJson(action.args)}</pre>
        </div>
        <div>
          <div className="drawer-section-label">result</div>
          <pre className="drawer-mono">{safeJson(action.result)}</pre>
        </div>
      </div>
    </div>
  );
}
