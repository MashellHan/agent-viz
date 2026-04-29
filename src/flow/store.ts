/**
 * useLiveFlowStore — bounded ring-buffer of recent spans for the ⌘1 Flow
 * live cockpit, plus per-agent aggregates that survive span eviction
 * (Q-DEV-2 from `00-spec.md`).
 *
 * Contract:
 *   - `materialized` spans never exceed MAX_LIVE_SPANS (500). When the cap
 *     would be exceeded the oldest span evicts FIFO; its contribution to
 *     `aggregates` is preserved (token totals, file-op counts).
 *   - When `paused === true`, incoming spans accumulate in `pausedQueue`
 *     (also bounded to MAX_LIVE_SPANS; on overflow the oldest queued span
 *     is dropped and `pausedDropped` is incremented). Calling `resume()`
 *     drains the queue into the materialized buffer.
 *   - The store is a single Zustand atom; the cockpit subscribes via
 *     selectors (mutating arrays in place would break referential equality
 *     and waste the rAF schedule, so we always assign new arrays / Maps).
 *
 * Selection — per `ARCHITECTURE.md` and AC31, selection lives in the
 * existing `src/replay/store.ts` selection atom; this store does NOT hold
 * any selection state.
 */

import { create } from 'zustand';
import type { Span } from '../types/agent';

export const MAX_LIVE_SPANS = 500;
/** Default live window: max(last 200 spans, last 60s). Spec § 4.2. */
export const LIVE_WINDOW_SPANS = 200;
export const LIVE_WINDOW_MS = 60_000;

export interface AgentAggregate {
  /** Stable id — for the main agent this is `'main'`; for subagents, the
   *  dispatch span id. */
  id: string;
  /** Display label — `MAIN AGENT` or the spawned `agentType`. */
  label: string;
  kind: 'main' | 'subagent';
  /** First-seen timestamp (ms). For subagents, the dispatch span ts. */
  spawnedAt: number;
  /** Last-activity timestamp (ms). */
  lastActivityAt: number;
  /** Cumulative input tokens across this agent's spans. */
  inputTokens: number;
  /** Cumulative output tokens. */
  outputTokens: number;
  /** Last observed model name (most recent span with a model field). */
  model: string | null;
  /** True when an `subagent_return` span has arrived for this agent. */
  exited: boolean;
  /** Wall-clock ms when `exited` flipped to true (used for grace period). */
  exitedAt: number | null;
}

export interface FileTickerEntry {
  path: string;
  /** Per-op counts. Keyed by AgentAction kind for files (file_read,
   *  file_edit, file_write, glob, grep). */
  opCounts: Record<string, number>;
  count: number;
  firstAt: number;
  lastAt: number;
}

interface LiveFlowState {
  /** Currently-attached session id, or null. */
  attachedSessionId: string | null;
  /** Materialized spans (chronologically sorted, capped). */
  spans: Span[];
  /** Aggregations that survive eviction — keyed by agent id. */
  agents: Map<string, AgentAggregate>;
  /** Files-touched aggregator — survives eviction. */
  files: Map<string, FileTickerEntry>;
  /** True ⇒ ingest accumulates in pausedQueue rather than spans/aggregates. */
  paused: boolean;
  pausedQueue: Span[];
  /** Count of spans dropped from pausedQueue due to overflow. */
  pausedDropped: number;
  /** Bytes read from disk during the cold render (perf instrumentation). */
  bytesRead: number;
  /** Timestamp of last tail tick (perf). */
  lastTailTickAt: number | null;

  // Actions ---------------------------------------------------------------
  attach: (sessionId: string) => void;
  detach: () => void;
  /** Ingest a batch of spans. Caller is responsible for ensuring spans
   *  belong to the attached session. */
  ingest: (newSpans: Span[]) => void;
  pause: () => void;
  resume: () => void;
  togglePause: () => void;
  /** Test/utility: hard reset. */
  reset: () => void;
  /** Test hook: set bytes read counter (perf instrumentation seam). */
  setBytesRead: (n: number) => void;
  /**
   * AC13 grace-period sweep — evict agents whose `exitedAt + graceMs < now`.
   * Aggregates already include the spans they contributed to the buffer, so
   * dropping the agent record only removes the tile from the swimlane.
   * Returns true when at least one agent was evicted (caller may schedule
   * a re-render).
   */
  sweepExited: (now: number, graceMs: number) => boolean;
}

function emptyState(): Omit<
  LiveFlowState,
  'attach' | 'detach' | 'ingest' | 'pause' | 'resume' | 'togglePause' | 'reset' | 'setBytesRead' | 'sweepExited'
> {
  return {
    attachedSessionId: null,
    spans: [],
    agents: new Map(),
    files: new Map(),
    paused: false,
    pausedQueue: [],
    pausedDropped: 0,
    bytesRead: 0,
    lastTailTickAt: null,
  };
}

/** Apply a single span's contribution to running aggregates. Mutates
 *  `agents` and `files` in place; caller is expected to reassign Map
 *  identities outside the loop for React equality. */
export function applyAggregates(
  span: Span,
  agents: Map<string, AgentAggregate>,
  files: Map<string, FileTickerEntry>,
): void {
  // Resolve agent ownership: subagent spans (isSidechain or session-foreign)
  // attribute to the dispatch ancestor; everything else attributes to main.
  // For v1 we use a simple heuristic: if the span has a parentId pointing to
  // a known subagent, attribute there; else if isSidechain, attribute to a
  // synthetic id derived from sessionId; else attribute to 'main'.
  const agentId = resolveAgentId(span);
  const label = agentId === 'main' ? 'MAIN AGENT' : labelForAgent(span, agentId);
  const existing = agents.get(agentId);
  if (existing) {
    existing.lastActivityAt = Math.max(existing.lastActivityAt, span.timestamp);
    if (span.tokenUsage) {
      existing.inputTokens += span.tokenUsage.input ?? 0;
      existing.outputTokens += span.tokenUsage.output ?? 0;
    }
    if (span.model) existing.model = span.model;
    if (span.action.kind === 'subagent_return') {
      existing.exited = true;
      existing.exitedAt = existing.exitedAt ?? span.timestamp;
    }
  } else {
    agents.set(agentId, {
      id: agentId,
      label,
      kind: agentId === 'main' ? 'main' : 'subagent',
      spawnedAt: span.timestamp,
      lastActivityAt: span.timestamp,
      inputTokens: span.tokenUsage?.input ?? 0,
      outputTokens: span.tokenUsage?.output ?? 0,
      model: span.model ?? null,
      exited: span.action.kind === 'subagent_return',
      exitedAt: span.action.kind === 'subagent_return' ? span.timestamp : null,
    });
  }

  // Files aggregation — file_read / file_edit / file_write / glob / grep.
  const filePath = filePathFromAction(span);
  if (filePath) {
    const f = files.get(filePath);
    const opKey = span.action.kind;
    if (f) {
      f.opCounts[opKey] = (f.opCounts[opKey] ?? 0) + 1;
      f.count += 1;
      if (span.timestamp < f.firstAt) f.firstAt = span.timestamp;
      if (span.timestamp > f.lastAt) f.lastAt = span.timestamp;
    } else {
      files.set(filePath, {
        path: filePath,
        opCounts: { [opKey]: 1 },
        count: 1,
        firstAt: span.timestamp,
        lastAt: span.timestamp,
      });
    }
  }
}

export function resolveAgentId(span: Span): string {
  // Subagent dispatch span: it IS the subagent root, key by dispatch id.
  if (span.action.kind === 'subagent_dispatch') return span.id;
  // Subagent return: key by the parent dispatch span id (so the return
  // contributes to the same tile).
  if (span.action.kind === 'subagent_return') return span.action.parentSpanId;
  // Sidechain spans (subagent's own work) — we don't yet have a robust
  // dispatch-id back-pointer at the wire level, so attribute by parentId
  // chain heuristic. v1: fall through to 'main' for non-sidechain, treat
  // sidechain as attaching to the most-recent dispatch via parentId where
  // available; conservative fallback is 'main'.
  if (span.isSidechain && span.parentId) return span.parentId;
  return 'main';
}

function labelForAgent(span: Span, agentId: string): string {
  if (span.action.kind === 'subagent_dispatch') {
    return `Task: ${span.action.agentType || 'subagent'}`;
  }
  return agentId.slice(0, 8);
}

function filePathFromAction(span: Span): string | null {
  switch (span.action.kind) {
    case 'file_read':
    case 'file_edit':
    case 'file_write':
      return span.action.filePath;
    case 'glob':
    case 'grep':
      return span.action.path ?? null;
    default:
      return null;
  }
}

/** Sorted insert of new spans into a capped buffer. Returns the new array
 *  plus the list of evicted spans (oldest first). */
export function ingestIntoBuffer(
  current: Span[],
  newSpans: Span[],
  cap: number,
): { next: Span[]; evicted: Span[] } {
  if (newSpans.length === 0) return { next: current, evicted: [] };
  // Dedup by id.
  const seen = new Set(current.map((s) => s.id));
  const additions: Span[] = [];
  for (const s of newSpans) {
    if (seen.has(s.id)) continue;
    seen.add(s.id);
    additions.push(s);
  }
  if (additions.length === 0) return { next: current, evicted: [] };
  const merged = current.concat(additions);
  merged.sort((a, b) => a.timestamp - b.timestamp);
  if (merged.length <= cap) return { next: merged, evicted: [] };
  const overflow = merged.length - cap;
  const evicted = merged.slice(0, overflow);
  return { next: merged.slice(overflow), evicted };
}

export const useLiveFlowStore = create<LiveFlowState>((set, get) => ({
  ...emptyState(),

  attach: (sessionId) => {
    const cur = get();
    if (cur.attachedSessionId === sessionId) return;
    set({ ...emptyState(), attachedSessionId: sessionId });
  },

  detach: () => set({ ...emptyState() }),

  ingest: (newSpans) => {
    if (newSpans.length === 0) return;
    const cur = get();
    if (cur.paused) {
      // Bounded queue.
      let queue = cur.pausedQueue.concat(newSpans);
      let dropped = cur.pausedDropped;
      if (queue.length > MAX_LIVE_SPANS) {
        const over = queue.length - MAX_LIVE_SPANS;
        dropped += over;
        queue = queue.slice(over);
      }
      set({ pausedQueue: queue, pausedDropped: dropped, lastTailTickAt: Date.now() });
      return;
    }
    const { next, evicted } = ingestIntoBuffer(cur.spans, newSpans, MAX_LIVE_SPANS);
    void evicted; // aggregates already include evicted spans (we apply per ingest, not per eviction)
    // Apply aggregates for newly ingested spans only (not for evicted — their
    // contribution was already applied when they first arrived).
    const agents = new Map(cur.agents);
    const files = new Map(cur.files);
    const seenIds = new Set(cur.spans.map((s) => s.id));
    for (const s of newSpans) {
      if (seenIds.has(s.id)) continue;
      applyAggregates(s, agents, files);
    }
    set({ spans: next, agents, files, lastTailTickAt: Date.now() });
  },

  pause: () => set({ paused: true }),
  resume: () => {
    const cur = get();
    if (!cur.paused) return;
    const queued = cur.pausedQueue;
    set({ paused: false, pausedQueue: [], pausedDropped: 0 });
    if (queued.length > 0) get().ingest(queued);
  },
  togglePause: () => {
    const cur = get();
    if (cur.paused) get().resume();
    else get().pause();
  },

  reset: () => set({ ...emptyState() }),
  setBytesRead: (n) => set({ bytesRead: n }),
  sweepExited: (now, graceMs) => {
    const cur = get();
    let changed = false;
    const next = new Map(cur.agents);
    for (const [id, a] of cur.agents) {
      if (a.exited && a.exitedAt != null && now - a.exitedAt > graceMs) {
        next.delete(id);
        changed = true;
      }
    }
    if (changed) set({ agents: next });
    return changed;
  },
}));
