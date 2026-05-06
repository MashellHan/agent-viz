/**
 * deriveCurrentActionDisplay — selector for <CurrentActionBlock>.
 *
 * Resolves the four states defined in
 * docs/features/replay-content-density/02-design.md §1:
 *
 *   - parent-empty                  : no visible spans on parent timeline
 *   - parent-own                    : latest visible span is parent's own work
 *   - parent-drilled                : latest visible span is an ACTIVE
 *                                     subagent_dispatch — surface the child's
 *                                     most-recent visible action with a
 *                                     "via <stub> →" caption
 *   - parent-dispatch-terminated    : latest visible span is a TERMINATED
 *                                     subagent_dispatch (return present OR
 *                                     stale > 5 min) — surface the dispatch's
 *                                     own prompt (NEVER the literal
 *                                     "subagent")
 *
 * Pure: depends only on parent spans + an optional `spansBySession` map
 * (Q-DEV-3 option C — derived selector reaches child sessions through the
 * in-store sessions map; no IPC widening). Time-dependent — accepts `now`
 * for deterministic tests.
 *
 * Active vs. terminated dispatch:
 *   - terminated when any span on the parent timeline is a `subagent_return`
 *     whose `parentSpanId` matches the dispatch span id, OR when
 *     `now - dispatch.timestamp > ACTIVE_DISPATCH_GRACE_MS`.
 */
import type { AgentActionKind, Span } from '../../types/agent';
import { deriveLastAction, type LastAction } from './deriveLastAction';
import { KIND_META } from '../../components/KindIcon';

export const ACTIVE_DISPATCH_GRACE_MS = 5 * 60_000;
export const PROMPT_STUB_MAX = 24;
export const TERMINATED_PROMPT_MAX = 60;

export type CurrentActionDisplayState =
  | 'parent-empty'
  | 'parent-own'
  | 'parent-drilled'
  | 'parent-dispatch-terminated';

export interface CurrentActionDisplay {
  state: CurrentActionDisplayState;
  /** Kind of the action being rendered (parent's or child's depending on state). */
  kind: AgentActionKind;
  kindLabel: string;
  /** Body summary (terminal-style action line content). */
  summary: string;
  /** Timestamp used for relTime label. */
  timestamp: number;
  /** Span id (for tooltip / deep-link). */
  spanId: string;
  /**
   * Drill caption — present only in `parent-drilled` state. Form:
   *   { stub: 'dev', agentId: '<dispatch-span-id>' }
   * `agentId` lets the consumer pipe a click into setSelection({kind:'agent'}).
   */
  caption: { stub: string; agentId: string } | null;
}

interface BuildOpts {
  spans: Span[];
  spansBySession?: Map<string, Span[]>;
  now: number;
}

function isReturnFor(span: Span, dispatchId: string): boolean {
  return (
    span.action.kind === 'subagent_return' &&
    span.action.parentSpanId === dispatchId
  );
}

function findReturn(allSpans: Span[], dispatchId: string): Span | null {
  for (const sp of allSpans) {
    if (isReturnFor(sp, dispatchId)) return sp;
  }
  return null;
}

function clipPrompt(text: string, max: number): string {
  const t = text.replace(/\s+/g, ' ').trim();
  if (!t) return '';
  if (t.length <= max) return t;
  return t.slice(0, max) + '…';
}

function makeStub(agentType: string, prompt: string): string {
  const at = agentType.trim().toLowerCase();
  if (at) return at;
  const stub = clipPrompt(prompt, PROMPT_STUB_MAX);
  if (stub) return stub;
  return 'subagent';
}

/**
 * From the parent's spans, find any active subagent_dispatch spans that
 * have a child session (childSessionId set) AND no matching return AND
 * are within the active grace window. Returns them sorted by lastActivityAt
 * descending (most-recent first).
 */
interface ActiveDrillCandidate {
  dispatch: Span;
  childSessionId: string;
  childSpans: Span[];
  childLast: LastAction;
  /** Max timestamp across child spans + dispatch ts (for ranking). */
  lastActivityAt: number;
}

function gatherActiveCandidates(
  parentSpans: Span[],
  spansBySession: Map<string, Span[]> | undefined,
  now: number,
): ActiveDrillCandidate[] {
  if (!spansBySession) return [];
  const out: ActiveDrillCandidate[] = [];
  for (const sp of parentSpans) {
    if (sp.action.kind !== 'subagent_dispatch') continue;
    const childId = sp.action.childSessionId;
    if (!childId) continue;
    if (findReturn(parentSpans, sp.id)) continue;
    if (now - sp.timestamp > ACTIVE_DISPATCH_GRACE_MS) continue;
    const childSpans = spansBySession.get(childId) ?? [];
    const childLast = deriveLastActionAllowSidechain(childSpans);
    if (!childLast) continue;
    let lastActivityAt = sp.timestamp;
    for (const c of childSpans) {
      if (c.timestamp > lastActivityAt) lastActivityAt = c.timestamp;
    }
    out.push({
      dispatch: sp,
      childSessionId: childId,
      childSpans,
      childLast,
      lastActivityAt,
    });
  }
  out.sort((a, b) => b.lastActivityAt - a.lastActivityAt);
  return out;
}

/**
 * Variant of deriveLastAction that does NOT exclude sidechain spans.
 * Within a child session, the spans are typically all sidechain (relative
 * to their parent timeline) and excluding them would always return null.
 *
 * We re-export by walking the same hidden-kinds + meta filter as the parent
 * selector, just without the isSidechain gate.
 */
function deriveLastActionAllowSidechain(spans: Span[]): LastAction | null {
  // Make a non-sidechain copy so deriveLastAction's filter passes through.
  const lifted = spans.map<Span>((s) =>
    s.isSidechain ? { ...s, isSidechain: false } : s,
  );
  return deriveLastAction(lifted);
}

export function deriveCurrentActionDisplay({
  spans,
  spansBySession,
  now,
}: BuildOpts): CurrentActionDisplay | null {
  const last = deriveLastAction(spans);
  if (!last) {
    return null;
  }

  const lastSpan = spans.find((s) => s.id === last.spanId);
  // If the latest visible span is a subagent_dispatch, decide drill vs.
  // terminated. Otherwise it's parent-own.
  if (lastSpan && lastSpan.action.kind === 'subagent_dispatch') {
    const ret = findReturn(spans, lastSpan.id);
    const stale = now - lastSpan.timestamp > ACTIVE_DISPATCH_GRACE_MS;

    // Terminated dispatch — render the dispatch's own prompt.
    if (ret || stale) {
      const prompt = clipPrompt(lastSpan.action.prompt ?? '', TERMINATED_PROMPT_MAX);
      const meta = KIND_META.subagent_dispatch;
      return {
        state: 'parent-dispatch-terminated',
        kind: 'subagent_dispatch',
        kindLabel: meta.label,
        summary: prompt || makeStub(lastSpan.action.agentType ?? '', lastSpan.action.prompt ?? ''),
        timestamp: lastSpan.timestamp,
        spanId: lastSpan.id,
        caption: null,
      };
    }

    // Active — try to drill into the most-recent active dispatch's child.
    // (Spec AC5: when multiple concurrent active dispatches exist, drill
    // into the one with the largest lastActivityAt.)
    const candidates = gatherActiveCandidates(spans, spansBySession, now);
    if (candidates.length > 0) {
      const top = candidates[0];
      const stub = makeStub(
        top.dispatch.action.kind === 'subagent_dispatch'
          ? top.dispatch.action.agentType ?? ''
          : '',
        top.dispatch.action.kind === 'subagent_dispatch'
          ? top.dispatch.action.prompt ?? ''
          : '',
      );
      return {
        state: 'parent-drilled',
        kind: top.childLast.kind,
        kindLabel: top.childLast.kindLabel,
        summary: top.childLast.summary,
        timestamp: top.childLast.timestamp,
        spanId: top.childLast.spanId,
        caption: { stub, agentId: top.dispatch.id },
      };
    }

    // Active dispatch but no child spans available yet — render the prompt
    // (still better than the literal "subagent").
    const prompt = clipPrompt(lastSpan.action.prompt ?? '', TERMINATED_PROMPT_MAX);
    const meta = KIND_META.subagent_dispatch;
    return {
      state: 'parent-dispatch-terminated',
      kind: 'subagent_dispatch',
      kindLabel: meta.label,
      summary: prompt || makeStub(lastSpan.action.agentType ?? '', lastSpan.action.prompt ?? ''),
      timestamp: lastSpan.timestamp,
      spanId: lastSpan.id,
      caption: null,
    };
  }

  // Parent doing its own work — byte-identical to today (AC3).
  return {
    state: 'parent-own',
    kind: last.kind,
    kindLabel: last.kindLabel,
    summary: last.summary,
    timestamp: last.timestamp,
    spanId: last.spanId,
    caption: null,
  };
}
