/**
 * <LiveFlowShell> — top-level component for the ⌘1 Flow live cockpit.
 *
 * Composes `<LiveHeaderBar>` + `<MainAgentLiveStrip>` + `<SubagentSwimlane>`
 * + `<LiveFilesTicker>`. Subscribes to backend `session-updated` events
 * (existing `watcher.rs` channel — no new file watcher per AC30).
 *
 * Iter-2 changes (QA bugs B-1..B-4):
 *   - B-1: cold render uses `getSessionTail` (bounded ≤256 KB / ≤500 spans
 *     IPC) instead of `getSessionSpans` (full-file). Live tail ticks still
 *     use `since`-bounded `getSessionSpans` because the watcher already
 *     limits us to the small delta.
 *   - B-2: <QuietBanner> renders above the swimlane after 60 s of silence.
 *   - B-3: <EndedBanner> renders when the session has ended; one-click
 *     handler routes to ⌘2 Replay via `onJumpToReplay` (App-supplied).
 *   - B-4: 1 Hz grace-period sweep evicts agents whose `exitedAt + 30s`
 *     has passed; design tokens drive the cutoff.
 *
 * Perf markers emitted:
 *   - flow.live.cold_render — time to first paint after attach
 *   - flow.live.tail_tick   — per-batch ingest time
 *   - flow.live.tile_repaint — per-tile click → selection
 *   - flow.live.ticker_re   — per-row recompute
 */
import { useEffect, useMemo, useState } from 'react';
import { useLiveFlowStore, type AgentAggregate } from './store';
import { LiveHeaderBar } from './LiveHeaderBar';
import { LiveAgentTile } from './LiveAgentTile';
import { LiveFilesTicker } from './LiveFilesTicker';
import { QuietBanner } from './QuietBanner';
import { EndedBanner } from './EndedBanner';
import { getSessionTail, getSessionSpans, onSessionUpdated } from '../ipc/sessions';
import { recordPhase, recordPhaseDirect } from '../perf/recordPhase';
import type { Span } from '../types/agent';
import './live.css';

interface Props {
  /** Currently-selected session id, propagated from <App>. */
  sessionId: string | null;
  /** Switch the centerMode to 'replay' so the user can scrub the full
   *  history. Wired in <App>; passed through so we don't need a global
   *  router. */
  onJumpToReplay?: () => void;
}

/** AC4 cold-render budget — keep in sync with `tail_reader::DEFAULT_*`. */
const COLD_RENDER_MAX_BYTES = 256 * 1024;
const COLD_RENDER_MAX_SPANS = 500;
/** AC25 quiet-window threshold (ms). */
const QUIET_WINDOW_MS = 60_000;
/** AC13 grace period for exited agent tiles (design token
 *  `--live-exit-grace-ms`). */
const EXIT_GRACE_MS = 30_000;
/** Last-N-ms of grace where opacity ramps down (design token
 *  `--live-exit-fade-window-ms`). */
const EXIT_FADE_WINDOW_MS = 5_000;
/** Sweep interval — coarse 1 Hz tick is enough to drive the 30 s cutoff. */
const GRACE_SWEEP_MS = 1_000;
/** A session counts as "ENDED" when its most-recent activity is > this old
 *  AND every materialized agent has exited. Heuristic; the server doesn't
 *  flag end-of-session explicitly. */
const SESSION_ENDED_QUIET_MS = 90_000;

export function LiveFlowShell({ sessionId, onJumpToReplay }: Props) {
  const attach = useLiveFlowStore((s) => s.attach);
  const detach = useLiveFlowStore((s) => s.detach);
  const ingest = useLiveFlowStore((s) => s.ingest);
  const togglePause = useLiveFlowStore((s) => s.togglePause);
  const sweepExited = useLiveFlowStore((s) => s.sweepExited);
  const setBytesRead = useLiveFlowStore((s) => s.setBytesRead);
  const spans = useLiveFlowStore((s) => s.spans);
  const agents = useLiveFlowStore((s) => s.agents);
  const attached = useLiveFlowStore((s) => s.attachedSessionId);

  // 1 Hz wall-clock tick — drives QuietBanner's "Xs ago" copy, the EndedBanner
  // gate, and (via the sweep effect) AC13 grace-period eviction. We keep the
  // resolution coarse so the cockpit doesn't repaint every frame.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), GRACE_SWEEP_MS);
    return () => window.clearInterval(t);
  }, []);

  // AC13: evict exited tiles whose grace period has elapsed. Runs on every
  // `now` tick (1 Hz) — store action is a no-op when nothing to evict.
  useEffect(() => {
    sweepExited(now, EXIT_GRACE_MS);
  }, [now, sweepExited]);

  // Attach to / detach from the selected session.
  useEffect(() => {
    if (!sessionId) {
      detach();
      return;
    }
    attach(sessionId);
    // Cold-render: prime the store via the BOUNDED tail IPC (B-1 / AC4).
    // Hard contract: ≤ 256 KB read from disk, ≤ 500 spans returned.
    const t0 = performance.now();
    void recordPhase('flow.live.cold_render', async () => {
      try {
        const tail = await getSessionTail(
          sessionId,
          COLD_RENDER_MAX_BYTES,
          COLD_RENDER_MAX_SPANS,
        );
        setBytesRead(tail.bytesRead);
        if (tail.spans.length > 0) ingest(tail.spans);
      } catch (e) {
        // eslint-disable-next-line no-console
        console.warn('flow.live cold render (tail) failed', e);
      } finally {
        recordPhaseDirect('flow.live.cold_render', performance.now() - t0, 'ts');
      }
    });

    let unlisten: (() => void) | null = null;
    onSessionUpdated((sid) => {
      if (sid !== sessionId) return;
      const t1 = performance.now();
      void recordPhase('flow.live.tail_tick', async () => {
        try {
          // Live tail tick — fetch only spans newer than what we already
          // have, via the existing in-memory `since`-filtered IPC. The
          // delta is small (debouncer is 250ms), so this is fine even
          // without a true tail-from-EOF for the watcher path.
          const known = useLiveFlowStore.getState().spans;
          const lastTs = known.length > 0 ? known[known.length - 1].timestamp : 0;
          const fresh = await getSessionSpans(sessionId, lastTs);
          if (fresh.length > 0) {
            const knownIds = new Set(known.map((s) => s.id));
            const newOnes = fresh.filter((s) => !knownIds.has(s.id));
            if (newOnes.length > 0) ingest(newOnes);
          }
        } finally {
          recordPhaseDirect('flow.live.tail_tick', performance.now() - t1, 'ts');
        }
      });
    }).then((u) => {
      unlisten = u;
    });

    return () => {
      if (unlisten) unlisten();
    };
  }, [sessionId, attach, detach, ingest, setBytesRead]);

  // Spacebar pause/resume — only fires when no input/textarea is focused.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      // Only fire when the cockpit is mounted (sessionId attached).
      if (!useLiveFlowStore.getState().attachedSessionId) return;
      e.preventDefault();
      togglePause();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [togglePause]);

  const { mainAgent, subagents, runningByAgent, activeToolByAgent } = useMemo(
    () => deriveTileModel(spans, agents),
    [spans, agents],
  );

  // Quiet / ended derivations — pure read of the agent aggregates.
  const lastActivityAt = useMemo(() => {
    let max = 0;
    for (const a of agents.values()) {
      if (a.lastActivityAt > max) max = a.lastActivityAt;
    }
    return max;
  }, [agents]);
  const lastSpan = useMemo(() => {
    if (spans.length === 0) return null;
    return spans[spans.length - 1];
  }, [spans]);
  const allExited =
    agents.size > 0 && Array.from(agents.values()).every((a) => a.exited);
  const quiet =
    lastActivityAt > 0 && now - lastActivityAt > QUIET_WINDOW_MS && !allExited;
  const sessionEnded =
    agents.size > 0 &&
    (allExited || (lastActivityAt > 0 && now - lastActivityAt > SESSION_ENDED_QUIET_MS));

  if (!sessionId) {
    return (
      <div className="live-flow-shell live-flow-empty" data-testid="live-flow-shell">
        <p className="t-body">
          No live session attached. Pick one in the sidebar — or open Replay
          (⌘2) to inspect a finished session.
        </p>
      </div>
    );
  }

  return (
    <div className="live-flow-shell" data-testid="live-flow-shell">
      <div className="live-flow-topbar">
        <h2 className="t-title">Flow · live</h2>
        <span className="live-flow-spacer" />
        <LiveHeaderBar ended={sessionEnded} />
      </div>
      {sessionEnded && (
        <EndedBanner
          lastActivityAt={lastActivityAt}
          now={now}
          onJumpToReplay={onJumpToReplay}
        />
      )}
      {quiet && !sessionEnded && (
        <QuietBanner lastActivityAt={lastActivityAt} now={now} lastSpan={lastSpan} />
      )}
      {mainAgent ? (
        <section className="live-main-agent-strip" data-testid="live-main-agent-strip">
          <LiveAgentTile
            agent={mainAgent}
            isRunning={runningByAgent.get(mainAgent.id) ?? false}
            activeToolSummary={activeToolByAgent.get(mainAgent.id) ?? null}
            sessionId={attached ?? sessionId}
            now={now}
            graceMs={EXIT_GRACE_MS}
            fadeWindowMs={EXIT_FADE_WINDOW_MS}
          />
        </section>
      ) : (
        <section className="live-main-agent-strip live-main-agent-empty">
          <p className="t-meta t-secondary">No main-agent activity in the live window.</p>
        </section>
      )}
      <section className="live-subagent-swimlane" data-testid="live-subagent-swimlane">
        <header className="live-subagent-swimlane-header t-micro">
          SUBAGENTS ({subagents.length})
        </header>
        {subagents.length === 0 ? (
          <div className="live-subagent-swimlane-empty t-meta t-secondary">
            No active subagents.
          </div>
        ) : (
          <div className="live-subagent-swimlane-row">
            {subagents.map((a) => (
              <LiveAgentTile
                key={a.id}
                agent={a}
                isRunning={runningByAgent.get(a.id) ?? false}
                activeToolSummary={activeToolByAgent.get(a.id) ?? null}
                sessionId={attached ?? sessionId}
                now={now}
                graceMs={EXIT_GRACE_MS}
                fadeWindowMs={EXIT_FADE_WINDOW_MS}
              />
            ))}
          </div>
        )}
      </section>
      <LiveFilesTicker />
    </div>
  );
}

interface TileModel {
  mainAgent: AgentAggregate | null;
  subagents: AgentAggregate[];
  runningByAgent: Map<string, boolean>;
  activeToolByAgent: Map<string, string | null>;
}

function deriveTileModel(spans: Span[], agents: Map<string, AgentAggregate>): TileModel {
  const main = agents.get('main') ?? null;
  const subagents = Array.from(agents.values())
    .filter((a) => a.kind === 'subagent')
    .sort((a, b) => a.spawnedAt - b.spawnedAt);
  // A span is in-flight when its `durationMs` is missing/zero AND it's the
  // most recent span for that agent.
  const lastSpanByAgent = new Map<string, Span>();
  for (const s of spans) {
    const agentId = resolveOwnerAgentId(s, agents);
    const cur = lastSpanByAgent.get(agentId);
    if (!cur || s.timestamp > cur.timestamp) lastSpanByAgent.set(agentId, s);
  }
  const runningByAgent = new Map<string, boolean>();
  const activeToolByAgent = new Map<string, string | null>();
  for (const [agentId, span] of lastSpanByAgent) {
    const isRunning =
      span.durationMs == null || span.durationMs === 0
        ? isToolKind(span.action.kind)
        : false;
    runningByAgent.set(agentId, isRunning);
    activeToolByAgent.set(agentId, isRunning ? summarizeToolSpan(span) : null);
  }
  return { mainAgent: main, subagents, runningByAgent, activeToolByAgent };
}

function resolveOwnerAgentId(s: Span, agents: Map<string, AgentAggregate>): string {
  if (s.action.kind === 'subagent_dispatch' && agents.has(s.id)) return s.id;
  if (s.action.kind === 'subagent_return' && agents.has(s.action.parentSpanId)) {
    return s.action.parentSpanId;
  }
  if (s.isSidechain && s.parentId && agents.has(s.parentId)) return s.parentId;
  return 'main';
}

function isToolKind(k: string): boolean {
  return (
    k === 'bash' ||
    k === 'file_read' ||
    k === 'file_edit' ||
    k === 'file_write' ||
    k === 'glob' ||
    k === 'grep' ||
    k === 'web_fetch' ||
    k === 'web_search' ||
    k === 'mcp_tool_call' ||
    k === 'tool_other'
  );
}

function summarizeToolSpan(s: Span): string {
  const a = s.action;
  switch (a.kind) {
    case 'bash':
      return `bash(${(a.command || '').slice(0, 40)})`;
    case 'file_read':
    case 'file_edit':
    case 'file_write':
      return `${a.kind} ${a.filePath}`;
    case 'glob':
    case 'grep':
      return `${a.kind} ${a.pattern}`;
    default:
      return a.kind;
  }
}
