/**
 * deriveSubAgents — pure helper that walks a parent session's spans and
 * builds a per-sub-agent record. One record per `subagent_dispatch` span.
 *
 * Scope (Pass B):
 *  - Title: subagent's first non-meta user_message ≤80 chars; else dispatch
 *    prompt; else `<agentType> #N` ordinal (`#N` = 1-based dispatch order).
 *  - Status: 'active' | 'done' | 'failed' | 'stuck' | 'idle' (per spec § STUCK).
 *  - filesTouched: deduped list of Edit/Write filePaths from this sub-agent's
 *    spans. (Bash argv parsing deferred to Pass C.)
 *  - lastActivityAt: max(timestamp) over the sub-agent's spans (incl. dispatch).
 *
 * Sub-agent spans are detected by sessionId === dispatch.childSessionId.
 * If childSessionId is missing, the record still exists (status + title from
 * dispatch row alone), filesTouched = [].
 */

import type { Session, Span } from '../../types/agent';
import { deriveState } from '../../types/agent';
import { deriveSubAgentStatus, type SubAgentStatus } from './deriveSubAgentStatus';
import { extractFilesFromSpans } from './extractFilesFromSpans';

export interface SubAgentDerived {
  /** Dispatch span id; stable identity across re-derivations. */
  id: string;
  title: string;
  /** May be empty string when upstream omitted `subagent_type`. */
  agentType: string;
  /**
   * 1-based dispatch ordinal across this parent session. Used by SubAgentCard
   * to render "subagent #N" when `agentType` is empty (B3 hotpatch — AC27).
   * Stable across re-derivations because dispatches are sorted by timestamp.
   */
  ordinal: number;
  /** Original Task argv prompt (verbatim, not truncated). */
  taskDescription: string;
  status: SubAgentStatus;
  /** ms epoch — max span ts incl. dispatch. */
  lastActivityAt: number;
  /** De-duped Edit/Write file paths attributed to this sub-agent. */
  filesTouched: string[];
  /** Sub-agent's spans in chronological order. */
  spans: Span[];
}

const TITLE_MAX = 80;

function clean(text: string): string {
  let t = text.replace(/\s+/g, ' ').trim();
  while (t.startsWith('> ')) t = t.slice(2).trimStart();
  return t;
}

function truncate(t: string, max = TITLE_MAX): string {
  if (t.length <= max) return t;
  return t.slice(0, max) + '…';
}

export function deriveSubAgents(
  parent: Session,
  allSpans: Span[],
  now: number = Date.now(),
): SubAgentDerived[] {
  const dispatches: Span[] = [];
  for (const sp of allSpans) {
    if (sp.action.kind === 'subagent_dispatch') dispatches.push(sp);
  }
  if (dispatches.length === 0) return [];

  // Sort dispatches by timestamp for stable ordinal numbering.
  dispatches.sort((a, b) => a.timestamp - b.timestamp);

  // Per-agentType ordinal counter (so `dev #1`, `dev #2`, `qa #1`).
  const ordinal: Record<string, number> = {};
  // Build childSessionId → spans map for fast lookup.
  const byChildSession = new Map<string, Span[]>();
  for (const sp of allSpans) {
    const arr = byChildSession.get(sp.sessionId);
    if (arr) arr.push(sp);
    else byChildSession.set(sp.sessionId, [sp]);
  }
  // Build dispatch.id → return-span map (from sidechain or parent).
  const returnByParentSpan = new Map<string, Span>();
  for (const sp of allSpans) {
    if (sp.action.kind === 'subagent_return') {
      returnByParentSpan.set(sp.action.parentSpanId, sp);
    }
  }

  const parentLive = deriveState(parent, now) === 'live';

  const out: SubAgentDerived[] = [];
  let ordinalCounter = 0;
  for (const d of dispatches) {
    if (d.action.kind !== 'subagent_dispatch') continue;
    ordinalCounter += 1;
    const dispatchOrdinal = ordinalCounter;
    const agentType = d.action.agentType ?? '';
    const promptArg = d.action.prompt ?? '';
    const childId = d.action.childSessionId;

    // Gather this sub-agent's spans: dispatch span itself + child-session spans
    // + return span if any.
    const childSpans = childId ? byChildSession.get(childId) ?? [] : [];
    const retSpan = returnByParentSpan.get(d.id);
    const own: Span[] = [d, ...childSpans];
    if (retSpan && !own.includes(retSpan)) own.push(retSpan);
    own.sort((a, b) => a.timestamp - b.timestamp);

    // Title resolution
    let title = '';
    let firstMsg: { ts: number; text: string } | null = null;
    for (const sp of own) {
      if (sp.action.kind !== 'user_message') continue;
      if (sp.action.isMeta) continue;
      const c = clean(sp.action.text);
      if (!c) continue;
      if (!firstMsg || sp.timestamp < firstMsg.ts) {
        firstMsg = { ts: sp.timestamp, text: c };
      }
    }
    if (firstMsg) {
      title = truncate(firstMsg.text);
    } else {
      const promptClean = clean(promptArg);
      if (promptClean) {
        title = truncate(promptClean);
      } else {
        const key = agentType || 'subagent';
        ordinal[key] = (ordinal[key] ?? 0) + 1;
        title = `${key} #${ordinal[key]}`;
      }
    }

    // Status
    const status = deriveSubAgentStatus(own, parentLive, now);

    // lastActivityAt
    let lastActivityAt = d.timestamp;
    for (const sp of own) {
      if (sp.timestamp > lastActivityAt) lastActivityAt = sp.timestamp;
    }

    out.push({
      id: d.id,
      title,
      agentType,
      ordinal: dispatchOrdinal,
      taskDescription: promptArg,
      status,
      lastActivityAt,
      filesTouched: extractFilesFromSpans(own),
      spans: own,
    });
  }

  return out;
}

export interface SubAgentRollupCounts {
  active: number;
  done: number;
  failed: number;
  stuck: number;
  idle: number;
}

export function deriveSubAgentRollup(subAgents: SubAgentDerived[]): SubAgentRollupCounts {
  const out: SubAgentRollupCounts = { active: 0, done: 0, failed: 0, stuck: 0, idle: 0 };
  for (const sa of subAgents) out[sa.status] += 1;
  return out;
}
