/**
 * Canonical TypeScript types for Session / Span / AgentAction.
 *
 * **MUST stay byte-compatible** with `src-tauri/src/model.rs`. The Rust
 * `serde(rename_all = "camelCase")` + `serde(tag = "kind", rename_all =
 * "snake_case")` choices on the discriminated union give us this shape on
 * the wire.
 *
 * Schema source of truth: `docs/features/session-foundation/00-spec.md`.
 */

import { z } from 'zod';

export const TokenUsageSchema = z.object({
  input: z.number(),
  output: z.number(),
  cacheRead: z.number(),
  cacheCreate: z.number(),
});
export type TokenUsage = z.infer<typeof TokenUsageSchema>;

export const TodoItemSchema = z.object({
  content: z.string(),
  status: z.enum(['pending', 'in_progress', 'completed']),
  activeForm: z.string().nullable().optional(),
});
export type TodoItem = z.infer<typeof TodoItemSchema>;

// Build the discriminated union as a simple TypeScript union; we don't run
// Zod parse on every span (perf), but we keep the schemas for fixture tests.
export type AgentAction =
  | { kind: 'user_message'; text: string; isMeta: boolean }
  | { kind: 'assistant_text'; text: string }
  | { kind: 'assistant_thinking'; text: string }
  | {
      kind: 'file_read';
      filePath: string;
      offset?: number;
      limit?: number;
      bytesReturned?: number;
    }
  | {
      kind: 'file_edit';
      filePath: string;
      oldString?: string;
      newString?: string;
      diff?: string;
      replaceAll: boolean;
    }
  | { kind: 'file_write'; filePath: string; bytesWritten?: number }
  | {
      kind: 'bash';
      command: string;
      description?: string;
      exitCode?: number;
      stdout?: string;
      stderr?: string;
      timedOut: boolean;
    }
  | { kind: 'grep'; pattern: string; path?: string; matchCount?: number }
  | { kind: 'glob'; pattern: string; path?: string; matchCount?: number }
  | { kind: 'todo_update'; todos: TodoItem[] }
  | { kind: 'web_fetch'; url: string; ok: boolean }
  | { kind: 'web_search'; query: string; resultCount?: number }
  | {
      kind: 'mcp_tool_call';
      server: string;
      tool: string;
      args: unknown;
      result?: unknown;
      ok: boolean;
    }
  | { kind: 'skill_invoke'; skillName: string; args: unknown }
  | {
      kind: 'subagent_dispatch';
      childSessionId?: string;
      agentType: string;
      prompt: string;
      /** Anthropic API tool_use id (`toolu_…`) — captured by the parser so the
       *  session-level joiner can pair the dispatch with its `tool_result`
       *  (Layer 1) and with hook-driven `dispatches.jsonl` records (Layer 2). */
      toolUseId?: string;
    }
  | {
      kind: 'subagent_return';
      parentSpanId: string;
      ok: boolean;
      resultPreview?: string;
    }
  | { kind: 'hook_fired'; hookEvent: string; payload: unknown }
  | {
      kind: 'tool_other';
      toolName: string;
      input: unknown;
      output?: unknown;
      ok: boolean;
    }
  | { kind: 'unknown'; reason: string; rawType: string };

export type AgentActionKind = AgentAction['kind'];

export interface Span {
  id: string;
  parentId?: string;
  sessionId: string;
  timestamp: number;
  durationMs?: number;
  isSidechain: boolean;
  tokenUsage?: TokenUsage;
  model?: string;
  action: AgentAction;
  raw: unknown;
}

/**
 * Session provenance. v0.2 only emits 'claude-code'; the union exists now
 * so downstream consumers (filters, badges, future adapters) compile against
 * the multi-source pledge without retrofitting. See AC 11.
 */
export type SessionSource = 'claude-code' | 'codex-cli' | 'cursor-agent' | 'custom';

export interface Session {
  id: string;
  source: SessionSource;
  cwd: string;
  gitBranch?: string;
  startedAt: number;
  lastActivityAt: number;
  endedAt?: number;
  spanCount: number;
  unparsedCount: number;
  filePath: string;
  jsonlVersion?: string;
  /** Snake-case `kind` of the most recently ingested span — feeds
   *  semantic state derivation in deriveState(). */
  lastSpanKind?: string;
  /** True iff the most recent span was on a sidechain (subagent).
   *  Lets the session stay 'live' while a dispatched Task is running. */
  lastSpanIsSidechain?: boolean;
}

/**
 * Derive a session's UI state from its metadata.
 * Per spec § Derivation rules.
 */
export type SessionState = 'live' | 'idle' | 'waiting' | 'ended';
export function deriveState(s: Session, now: number = Date.now()): SessionState {
  const age = now - s.lastActivityAt;

  // 0) Hard ceiling — anything quiet for >1h is ended.
  if (age > 60 * 60_000) return 'ended';

  // 1) Subagent (sidechain) is currently producing spans → session is
  //    actively working even though the main thread looks quiet.
  //    5 min grace covers a long subagent turn; longer than that and we
  //    fall through to time-based aging.
  if (s.lastSpanIsSidechain && age < 5 * 60_000) return 'live';

  // 2) The agent finished its turn (last span is plain assistant text /
  //    thinking / hook_fired / subagent_return — none of these have
  //    follow-up work). 10 s after that, classify idle — the model isn't
  //    going to spontaneously resume on its own.
  const k = s.lastSpanKind;
  const FINISHED_KINDS = new Set([
    'assistant_text',
    'assistant_thinking',
    'subagent_return',
    'hook_fired', // Stop / post-edit hooks fire at turn boundaries
  ]);
  if (k && FINISHED_KINDS.has(k) && age > 10_000) return 'idle';

  // 3) A tool_use / file_edit / bash / etc. is the latest span and we
  //    haven't seen its result yet — work in flight.
  const ACTIVE_KINDS = new Set([
    'bash', 'file_read', 'file_edit', 'file_write', 'grep', 'glob',
    'web_fetch', 'web_search', 'mcp_tool_call', 'skill_invoke',
    'subagent_dispatch', 'tool_other',
  ]);
  if (k && ACTIVE_KINDS.has(k) && age < 10 * 60_000) return 'live';

  // 4) Default time-based aging (covers user_message, hook_fired,
  //    legacy sessions ingested before lastSpanKind existed).
  if (age < 3 * 60_000) return 'live';
  return 'idle';
}
