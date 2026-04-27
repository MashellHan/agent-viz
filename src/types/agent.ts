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
}

/**
 * Derive a session's UI state from its metadata.
 * Per spec § Derivation rules.
 */
export type SessionState = 'live' | 'idle' | 'waiting' | 'ended';
export function deriveState(s: Session, now: number = Date.now()): SessionState {
  const age = now - s.lastActivityAt;
  if (age < 30_000) return 'live';
  if (age < 60 * 60_000) return 'idle';
  return 'ended';
}
