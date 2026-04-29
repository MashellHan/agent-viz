/**
 * Inspector body extensions for the live cockpit.
 *
 * Three new body kinds (per design § 5):
 *   - SubagentLiveBody    — opened from a `<LiveAgentTile>` click.
 *   - InflightToolCallBody — opened from clicking a tile's active-tool slot.
 *   - FileTouchedBody     — opened from a `<LiveFilesTicker>` row click.
 *
 * Selection schema reuse (AC31): we route through the existing
 * `useReplayStore.selection` atom. The variant is `{kind: 'agent', sessionId,
 * agentId}`; `agentId` carries the encoded resource id:
 *   - `'main'`              → main agent
 *   - `<dispatchSpanId>`    → subagent (matches `useLiveFlowStore.agents`
 *                             key)
 *   - `'file:<path>'`       → files-ticker row
 *   - `'tool:<spanId>'`     → in-flight tool span
 */
import type { ReactNode } from 'react';
import { useLiveFlowStore } from '../flow/store';
import { contextUsedPct, lookupContextWindow } from '../perf/modelContext';

/** Decide which body to render for a given encoded selection id. Returns
 *  null when nothing matches (caller falls back to InspectorEmpty). */
export function liveBodyFor(agentId: string): ReactNode | null {
  if (agentId.startsWith('file:')) {
    return <FileTouchedBody path={agentId.slice('file:'.length)} />;
  }
  if (agentId.startsWith('tool:')) {
    return <InflightToolCallBody spanId={agentId.slice('tool:'.length)} />;
  }
  return <SubagentLiveBody agentKey={agentId} />;
}

function fmtTokens(n: number): string {
  if (n < 1000) return String(n);
  if (n < 100_000) return `${(n / 1000).toFixed(1)}k`;
  return `${Math.round(n / 1000)}k`;
}

export function SubagentLiveBody({ agentKey }: { agentKey: string }) {
  const agent = useLiveFlowStore((s) => s.agents.get(agentKey));
  const spans = useLiveFlowStore((s) => s.spans);
  if (!agent) {
    return (
      <div className="drawer-meta" data-testid="subagent-live-body-empty">
        Agent <code>{agentKey}</code> is no longer in the live window.
      </div>
    );
  }
  const totalTokens = agent.inputTokens + agent.outputTokens;
  const pct = contextUsedPct(totalTokens, agent.model);
  const win = lookupContextWindow(agent.model);
  // Last 8 spans owned by this agent (heuristic: any span whose ownerAgentId
  // resolves to this key).
  const ownSpans = spans
    .filter((s) =>
      agentKey === 'main'
        ? s.action.kind !== 'subagent_dispatch' && !s.isSidechain
        : s.id === agentKey || s.parentId === agentKey,
    )
    .slice(-8)
    .reverse();
  return (
    <div data-testid="subagent-live-body">
      <div className="drawer-section-label">{agent.kind === 'main' ? 'MAIN AGENT' : agent.label}</div>
      <div className="drawer-meta">
        spawned {new Date(agent.spawnedAt).toLocaleTimeString()}
        {agent.exited && agent.exitedAt && (
          <> · exited {new Date(agent.exitedAt).toLocaleTimeString()}</>
        )}
      </div>
      <div className="drawer-section-label" style={{ marginTop: 12 }}>
        AGGREGATES
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
        <div>
          <div className="t-micro">INPUT</div>
          <div className="t-title">{fmtTokens(agent.inputTokens)}</div>
        </div>
        <div>
          <div className="t-micro">OUTPUT</div>
          <div className="t-title">{fmtTokens(agent.outputTokens)}</div>
        </div>
        <div>
          <div className="t-micro">CONTEXT</div>
          <div className="t-title">{pct == null ? '?' : `${Math.round(pct)}%`}</div>
          {win != null && (
            <div className="t-micro">{fmtTokens(totalTokens)} / {fmtTokens(win)}</div>
          )}
        </div>
      </div>
      <div className="drawer-section-label" style={{ marginTop: 12 }}>
        RECENT TIMELINE ({ownSpans.length})
      </div>
      <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
        {ownSpans.map((s) => (
          <li
            key={s.id}
            className="t-meta"
            data-testid="subagent-live-body-row"
            style={{ padding: '4px 0', borderBottom: '1px solid var(--border-hairline, #2a2a2e)' }}
          >
            <span style={{ color: 'var(--text-tertiary, #6a6e76)' }}>
              {new Date(s.timestamp).toLocaleTimeString()}
            </span>
            <span style={{ marginLeft: 8 }}>{s.action.kind}</span>
          </li>
        ))}
        {ownSpans.length === 0 && (
          <li className="t-meta" style={{ color: 'var(--text-tertiary, #6a6e76)' }}>
            No spans owned by this agent in the live window.
          </li>
        )}
      </ul>
    </div>
  );
}

export function InflightToolCallBody({ spanId }: { spanId: string }) {
  const span = useLiveFlowStore((s) => s.spans.find((sp) => sp.id === spanId));
  if (!span) {
    return (
      <div className="drawer-meta" data-testid="inflight-tool-call-body-empty">
        Tool call <code>{spanId}</code> is no longer in the live window.
      </div>
    );
  }
  const isInflight = span.durationMs == null || span.durationMs === 0;
  return (
    <div data-testid="inflight-tool-call-body">
      <div
        className="drawer-section-label"
        style={{
          borderLeft: `4px solid ${isInflight ? 'var(--state-live, #34c759)' : 'var(--text-tertiary, #6a6e76)'}`,
          paddingLeft: 8,
        }}
      >
        {isInflight ? '◐ RUNNING' : '✓ COMPLETED'} · {span.action.kind}
        {span.durationMs != null && <> · {span.durationMs} ms</>}
      </div>
      <pre className="drawer-mono">{JSON.stringify(span.action, null, 2)}</pre>
    </div>
  );
}

export function FileTouchedBody({ path }: { path: string }) {
  const entry = useLiveFlowStore((s) => s.files.get(path));
  const spans = useLiveFlowStore((s) => s.spans);
  if (!entry) {
    return (
      <div className="drawer-meta" data-testid="file-touched-body-empty">
        Path <code>{path}</code> has no recent ops in the live window.
      </div>
    );
  }
  // Last 10 ops touching this path.
  const ops = spans
    .filter((s) => {
      const a = s.action;
      if (a.kind === 'file_read' || a.kind === 'file_edit' || a.kind === 'file_write') {
        return a.filePath === path;
      }
      if (a.kind === 'glob' || a.kind === 'grep') {
        return a.path === path;
      }
      return false;
    })
    .slice(-10)
    .reverse();
  return (
    <div data-testid="file-touched-body">
      <div className="drawer-section-label">FILE</div>
      <pre className="drawer-mono">{path}</pre>
      <div className="drawer-meta">
        {entry.count} ops · last touched {new Date(entry.lastAt).toLocaleTimeString()}
      </div>
      <div className="drawer-section-label" style={{ marginTop: 12 }}>
        RECENT OPS ({ops.length})
      </div>
      <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
        {ops.map((s) => (
          <li
            key={s.id}
            className="t-meta"
            data-testid="file-touched-body-row"
            style={{ padding: '4px 0', borderBottom: '1px solid var(--border-hairline, #2a2a2e)' }}
          >
            {s.action.kind} · {new Date(s.timestamp).toLocaleTimeString()}
          </li>
        ))}
      </ul>
    </div>
  );
}
