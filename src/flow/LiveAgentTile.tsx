/**
 * <LiveAgentTile> — fixed-size tile for one live agent (main or subagent).
 *
 * Composition (top→bottom): header (label + status badge + spawn offset) →
 * active tool slot → token meter → context bar.
 *
 * Click target: opens Inspector via the canonical selection atom in
 * `src/replay/store.ts` (AC22 reuse mandate). We push a `{kind: 'agent'}`
 * selection so the Inspector renders `<SubagentLiveBody>` (NodeBody kind
 * extension) — the agent's drilldown view.
 */
import { useCallback, type CSSProperties } from 'react';
import { useReplayStore } from '../replay/store';
import { recordPhaseDirect } from '../perf/recordPhase';
import { contextUsedPct, lookupContextWindow } from '../perf/modelContext';
import { ContextBar } from './ContextBar';
import type { AgentAggregate } from './store';

interface Props {
  agent: AgentAggregate;
  /** Most-recent in-flight tool span owned by this agent (for the active
   *  tool slot). May be null for `idle` tiles. */
  activeToolSummary?: string | null;
  /** True when this agent has at least one in-flight tool call. */
  isRunning?: boolean;
  /** Wall-clock now (deterministic-test seam). */
  now?: number;
  /** Session id (used to scope the selection). */
  sessionId: string;
  /** AC13: total grace period before an exited tile gets evicted (ms). */
  graceMs?: number;
  /** AC13: last-N-ms of grace where opacity ramps from 1 → 0.4 (ms). */
  fadeWindowMs?: number;
}

function fmtTokens(n: number): string {
  if (n < 1000) return String(n);
  if (n < 100_000) return `${(n / 1000).toFixed(1)}k`;
  return `${Math.round(n / 1000)}k`;
}

function fmtRel(ts: number, now: number): string {
  const d = Math.max(0, Math.floor((now - ts) / 1000));
  if (d < 60) return `${d}s ago`;
  const m = Math.floor(d / 60);
  return `${m}m ago`;
}

export function LiveAgentTile({
  agent,
  activeToolSummary,
  isRunning,
  now = Date.now(),
  sessionId,
  graceMs = 30_000,
  fadeWindowMs = 5_000,
}: Props) {
  const setSelection = useReplayStore((s) => s.setSelection);
  const onClick = useCallback(() => {
    const t0 = performance.now();
    setSelection({ kind: 'agent', sessionId, agentId: agent.id });
    recordPhaseDirect('flow.live.tile_repaint', performance.now() - t0, 'ts');
  }, [setSelection, sessionId, agent.id]);

  const totalTokens = agent.inputTokens + agent.outputTokens;
  const pct = contextUsedPct(totalTokens, agent.model);
  const win = lookupContextWindow(agent.model);
  const tokenLabel = `${fmtTokens(agent.inputTokens)} → ${fmtTokens(agent.outputTokens)}`;
  const ctxLabel = win
    ? `${fmtTokens(totalTokens)} / ${fmtTokens(win)} (${Math.round(pct ?? 0)}%)`
    : `${fmtTokens(totalTokens)} / ?`;

  let statusLabel: string;
  if (agent.exited) {
    const since = agent.exitedAt ? fmtRel(agent.exitedAt, now) : 'just now';
    statusLabel = `exited (${since})`;
  } else if (isRunning && activeToolSummary) {
    statusLabel = `running ${activeToolSummary}`;
  } else if (isRunning) {
    statusLabel = 'running';
  } else if (now - agent.lastActivityAt > 10_000) {
    statusLabel = `idle (last activity ${fmtRel(agent.lastActivityAt, now)})`;
  } else {
    statusLabel = 'thinking';
  }

  const badgeClass = agent.exited
    ? 'live-tile-badge-ended'
    : isRunning
    ? 'live-tile-badge-running'
    : 'live-tile-badge-idle';

  // AC13: linear opacity ramp during the last `fadeWindowMs` of the grace
  // period. Before the fade window we show the tile at full opacity (CSS
  // already dims it slightly via `[data-exited='true']`); inside the
  // window we ramp 1 → 0.4 linearly. After grace the parent store evicts
  // the tile entirely so this branch is unreachable for `> graceMs`.
  let opacityStyle: CSSProperties | undefined;
  if (agent.exited && agent.exitedAt != null) {
    const elapsed = Math.max(0, now - agent.exitedAt);
    const fadeStart = Math.max(0, graceMs - fadeWindowMs);
    if (elapsed >= fadeStart && elapsed <= graceMs) {
      const t = Math.min(1, (elapsed - fadeStart) / Math.max(1, fadeWindowMs));
      const opacity = 1 - t * 0.6; // 1.0 → 0.4
      opacityStyle = { opacity };
    }
  }

  return (
    <button
      type="button"
      className={`live-tile live-tile-${agent.kind} ${agent.exited ? 'live-tile-exited' : ''}`}
      data-testid="live-agent-tile"
      data-agent-id={agent.id}
      data-running={isRunning ? 'true' : 'false'}
      data-exited={agent.exited ? 'true' : 'false'}
      data-fading={opacityStyle ? 'true' : 'false'}
      onClick={onClick}
      aria-label={`Agent ${agent.label}, ${statusLabel}`}
      style={opacityStyle}
    >
      <header className="live-tile-header">
        <span className="live-tile-label t-micro">{agent.label}</span>
        <span className={`live-tile-badge ${badgeClass}`} data-testid="live-tile-badge">
          {agent.exited ? 'ENDED' : isRunning ? '● RUN' : '◌ IDLE'}
        </span>
      </header>
      <div
        className="live-tile-tool-slot"
        data-testid="live-tile-tool-slot"
        title={statusLabel}
      >
        {isRunning && !agent.exited ? <span className="live-tile-spinner" aria-hidden="true">◐</span> : null}
        <span className="live-tile-tool-text">{statusLabel}</span>
      </div>
      <div className="live-tile-tokens t-meta" data-testid="live-tile-tokens">
        <span className="live-tile-model">{agent.model ?? 'model: ?'}</span>
        <span> · </span>
        <span>{tokenLabel}</span>
      </div>
      <div className="live-tile-ctx-row">
        <ContextBar pct={pct} />
        <span className="live-tile-ctx-label t-micro" data-testid="live-tile-ctx-label">
          {ctxLabel}
        </span>
      </div>
    </button>
  );
}
