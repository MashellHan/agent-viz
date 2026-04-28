/**
 * deriveOverviewModel — pure selector for the Agent Overview Island (⌘3).
 *
 * Composes existing selectors (`deriveSubAgents`, `deriveSubAgentStatus`,
 * `extractFilesFromSpans`) into the shape the Island UI consumes per
 * `02-design.md` § 16: a `{ mainAgent, children[], state }` triple where
 * `state` derives from `children.length` per the spec's morph thresholds:
 *
 *   - 0 sub-agents  → 'solo'
 *   - 1..4          → 'constellation'
 *   - 5..20         → 'cluster'
 *   - >20           → 'many'
 *
 * Pass A (this dispatch): data only — no UI animation, no edges, no cards.
 * Pass B will subscribe to this selector from `<AgentIsland>`.
 *
 * Q-DEV-2 resolved: this selector lives co-located with the other
 * `src/replay/selectors/` topology helpers (deriveSubAgents,
 * deriveSubAgentStatus, extractFilesFromSpans, deriveTitle); we delegate to
 * those rather than fork the topology derivation. (See 03-tech.md.)
 */

import type { AgentActionKind, Session, Span } from '../../types/agent';
import { deriveSubAgents } from './deriveSubAgents';
import type { SubAgentStatus } from './deriveSubAgentStatus';
import { extractFilesFromSpans } from './extractFilesFromSpans';

/** Morph state per spec § "The Agent Island" (count thresholds). */
export type OverviewState = 'solo' | 'constellation' | 'cluster' | 'many';

/**
 * The currently-active tool span surfaced on a card. We expose the `kind`
 * (e.g., 'file_edit', 'bash') and an optional `primaryArg` for the
 * "Edit · src/auth/token.ts:142" line in the Island. Pass B formats it.
 */
export interface CurrentTool {
  spanId: string;
  kind: AgentActionKind;
  primaryArg?: string;
  startedAt: number;
}

export interface OverviewMainAgent {
  /**
   * Most recent unfinished tool span. "Unfinished" = the most recent tool
   * span lacking `durationMs`. Falls back to the most recent finished tool
   * span when nothing is open. `undefined` when the session has no tool
   * spans at all.
   */
  currentTool?: CurrentTool;
  /** Last user message text (verbatim, not truncated — Pass B truncates). */
  lastUserMsg?: string;
  /** Most recent Edit/Write file path on the main thread. */
  currentFile?: string;
  /**
   * ms since the most recent span (any kind). `undefined` when the session
   * has no spans at all. Used to render the freshness pip ("0.4 s ago").
   */
  freshness?: number;
}

export interface OverviewChild {
  /** Stable id (= dispatch span id). */
  id: string;
  /** Always 'subagent_dispatch' for iter-1; kept on the model for future
   *  kinds (e.g., spawned tools) without re-shaping consumers. */
  kind: AgentActionKind;
  /** May be empty string — upstream `subagent_type` is optional. */
  agentType: string;
  /** Most recent unfinished tool span; same rules as main agent. */
  currentTool?: CurrentTool;
  /** Most recent Edit/Write file path (basename or full — Pass B decides). */
  currentFile?: string;
  /** De-duped count from `extractFilesFromSpans`. */
  filesTouchedCount: number;
  /** ms epoch — most recent span (any kind) attributed to this sub-agent. */
  lastActivity: number;
  /** Reuses `deriveSubAgentStatus` STUCK heuristic verbatim (AC9). */
  status: SubAgentStatus;
  /**
   * Number of *grandchild* dispatches (this sub-agent's own
   * `subagent_dispatch` spans). Powers the `+N nested` pip (Designer § 5).
   * Capped at 9; UI renders "9+" beyond that.
   */
  nestedCount: number;
}

export interface OverviewModel {
  mainAgent: OverviewMainAgent;
  children: OverviewChild[];
  state: OverviewState;
}

const TOOL_KINDS: ReadonlySet<AgentActionKind> = new Set<AgentActionKind>([
  'file_read',
  'file_edit',
  'file_write',
  'bash',
  'grep',
  'glob',
  'web_fetch',
  'web_search',
  'mcp_tool_call',
  'skill_invoke',
  'tool_other',
]);

function isToolSpan(s: Span): boolean {
  return TOOL_KINDS.has(s.action.kind);
}

function isUnfinished(s: Span): boolean {
  // Tool spans without `durationMs` are still in flight (parser convention).
  return s.durationMs === undefined || s.durationMs === null;
}

function primaryArgOf(s: Span): string | undefined {
  const a = s.action;
  switch (a.kind) {
    case 'file_read':
    case 'file_edit':
    case 'file_write':
      return a.filePath;
    case 'bash':
      return a.command;
    case 'grep':
    case 'glob':
      return a.pattern;
    case 'web_fetch':
      return a.url;
    case 'web_search':
      return a.query;
    case 'mcp_tool_call':
      return `${a.server}.${a.tool}`;
    case 'skill_invoke':
      return a.skillName;
    case 'tool_other':
      return a.toolName;
    default:
      return undefined;
  }
}

/**
 * Pick the "current tool" for a set of spans. Strategy:
 *   1. If any tool span is unfinished, take the most recent unfinished one.
 *   2. Otherwise, take the most recent finished tool span (lets Pass B
 *      render a transient ✓ checkmark per Designer § 8).
 *   3. Otherwise, undefined.
 */
function pickCurrentTool(spans: readonly Span[]): CurrentTool | undefined {
  let bestUnfinished: Span | undefined;
  let bestFinished: Span | undefined;
  for (const s of spans) {
    if (!isToolSpan(s)) continue;
    if (isUnfinished(s)) {
      if (!bestUnfinished || s.timestamp > bestUnfinished.timestamp) {
        bestUnfinished = s;
      }
    } else if (!bestFinished || s.timestamp > bestFinished.timestamp) {
      bestFinished = s;
    }
  }
  const pick = bestUnfinished ?? bestFinished;
  if (!pick) return undefined;
  return {
    spanId: pick.id,
    kind: pick.action.kind,
    primaryArg: primaryArgOf(pick),
    startedAt: pick.timestamp,
  };
}

/** Most recent file path from Edit/Write spans (chronological). */
function pickCurrentFile(spans: readonly Span[]): string | undefined {
  let bestTs = -1;
  let bestPath: string | undefined;
  for (const s of spans) {
    let path: string | undefined;
    if (s.action.kind === 'file_edit') path = s.action.filePath;
    else if (s.action.kind === 'file_write') path = s.action.filePath;
    if (!path) continue;
    if (s.timestamp > bestTs) {
      bestTs = s.timestamp;
      bestPath = path;
    }
  }
  return bestPath;
}

function classifyState(n: number): OverviewState {
  if (n === 0) return 'solo';
  if (n <= 4) return 'constellation';
  if (n <= 20) return 'cluster';
  return 'many';
}

export function deriveOverviewModel(
  session: Session,
  allSpans: readonly Span[],
  now: number = Date.now(),
): OverviewModel {
  // Main-agent slice: non-sidechain spans. (Sidechain spans belong to
  // sub-agents per session-foundation's parser convention.)
  const mainSpans: Span[] = [];
  for (const s of allSpans) {
    if (!s.isSidechain) mainSpans.push(s);
  }

  // Last user message on the main thread.
  let lastUserMsg: string | undefined;
  let lastUserMsgTs = -1;
  for (const s of mainSpans) {
    if (s.action.kind !== 'user_message') continue;
    if (s.action.isMeta) continue;
    if (s.timestamp > lastUserMsgTs) {
      lastUserMsgTs = s.timestamp;
      lastUserMsg = s.action.text;
    }
  }

  // Freshness over ALL spans — sidechain activity counts as session activity.
  let lastSpanTs = -1;
  for (const s of allSpans) {
    if (s.timestamp > lastSpanTs) lastSpanTs = s.timestamp;
  }
  const freshness = lastSpanTs > 0 ? Math.max(0, now - lastSpanTs) : undefined;

  const mainAgent: OverviewMainAgent = {
    currentTool: pickCurrentTool(mainSpans),
    lastUserMsg,
    currentFile: pickCurrentFile(mainSpans),
    freshness,
  };

  // Children — delegate topology + status to deriveSubAgents (Q-DEV-2: do
  // not fork the topology derivation). Then enrich with currentTool /
  // currentFile / nestedCount the Island needs but AgentDetail does not.
  const subs = deriveSubAgents(session, [...allSpans], now);
  const children: OverviewChild[] = subs.map((sa) => {
    const nested = sa.spans.filter(
      (s) => s.action.kind === 'subagent_dispatch' && s.id !== sa.id,
    ).length;
    return {
      id: sa.id,
      kind: 'subagent_dispatch',
      agentType: sa.agentType,
      currentTool: pickCurrentTool(sa.spans),
      currentFile: pickCurrentFile(sa.spans),
      filesTouchedCount: extractFilesFromSpans(sa.spans).length,
      lastActivity: sa.lastActivityAt,
      status: sa.status,
      nestedCount: Math.min(nested, 9),
    };
  });

  return {
    mainAgent,
    children,
    state: classifyState(children.length),
  };
}
