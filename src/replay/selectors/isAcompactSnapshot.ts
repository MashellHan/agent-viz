/**
 * isAcompactSnapshot — detect spans originating from
 * `<sid>/subagents/agent-acompact-*.jsonl` "context-compaction" files.
 *
 * AC9 detection rule per spec:
 *   filename matches /^agent-acompact-/, OR
 *   (no meta.json AND lastTs < firstTs)
 *
 * The Rust ingest layer (src-tauri/src/session_index.rs) merges acompact
 * file entries into the parent session bucket — they carry the parent's
 * sessionId and isSidechain:true, indistinguishable from a real subagent
 * by those fields alone. The discriminator is the `agentId` field on
 * the original jsonl line, which Rust passes through verbatim in
 * `Span.raw`. Real-corpus inspection of acompact files shows the
 * `agentId` always begins with the literal prefix `acompact-` (not
 * `agent-acompact-` — the file-stem `agent-` prefix is stripped in
 * the embedded id).
 *
 * The original AC9 fallback rule (no meta.json AND lastTs < firstTs) is
 * a Rust-side filesystem check; from the frontend selector we can only
 * inspect span fields. The agentId prefix is strong enough for the
 * single real-corpus case the spec was written against (verified
 * against `/Users/mengxionghan/.claude/projects/.../subagents/agent-acompact-*.jsonl`).
 * If a future case is missed, the fallback will surface as MAIN/SUB
 * counts being mildly inflated, not as a crash.
 */
import type { Span } from '../../types/agent';

export function isAcompactSnapshot(span: Span): boolean {
  const raw = span.raw as { agentId?: unknown } | null | undefined;
  const aid = raw && typeof raw === 'object' ? raw.agentId : undefined;
  return typeof aid === 'string' && aid.startsWith('acompact-');
}
