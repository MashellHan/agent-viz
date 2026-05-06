/**
 * deriveRoleStatus — pure mapping: (roles, subAgents, now) →
 *   Map<role, RoleStatus>.
 *
 * State machine:
 *   - active            : >=1 sub-agent for this role with status === 'active' or 'stuck'
 *                         (stuck is still "live work" semantically — just slow).
 *   - error             : most recent sub-agent for this role has status === 'failed'
 *                         AND no fresher 'active' sub-agent exists.
 *   - recently-finished : most recent return ok=true AND now - returnTs < COOL_DOWN_MS
 *                         AND no fresher 'active' sub-agent exists.
 *   - idle              : everything else.
 *
 * `count` = number of currently-active sub-agents for this role (used for
 * the ×N badge; cap at 9+ at the component layer per design).
 *
 * Mapping subagent → role: case-insensitive exact match on `agentType`
 * against the canonical roster. Subagents whose role can't be inferred
 * are simply omitted (they remain visible in <SubAgentCardList>).
 *
 * Cool-down constant per DESIGN-SYSTEM.md (`--agent-cooldown-hold-ms` 28000
 * + `--agent-cooldown-fade-ms` 2000 = 30000 total). Selector emits
 * `recently-finished` for the entire 30 s window; the 2 s opacity fade is
 * a CSS transition between the `recently-finished` and `idle` states.
 */
import type { SubAgentDerived } from './deriveSubAgents';
import type { AgentActionKind, Span } from '../../types/agent';
import { KIND_META } from '../../components/KindIcon';
import { deriveLastAction } from './deriveLastAction';

export const ROLE_COOL_DOWN_MS = 30_000;
/**
 * Synthetic role key used for the "OTHER" aggregator card
 * (replay-content-density §B2 / Q-DESIGN-2). When sub-agents with
 * `agentType` outside the canonical roster exist, the strip renders a
 * 6th card at the right end whose status aggregates them all.
 */
export const OTHER_ROLE_KEY = '__other__';

export type RoleState = 'idle' | 'active' | 'recently-finished' | 'error';

export interface RoleCurrentAction {
  kind: AgentActionKind;
  kindLabel: string;
  summary: string;
  timestamp: number;
}

export interface RoleStatus {
  state: RoleState;
  /** Number of currently-active sub-agents for this role (0 when not active). */
  count: number;
  /** ms epoch — most recent activity timestamp from any sub-agent of this role,
   *  or null when no sub-agent has ever existed for the role in this session. */
  lastSeenAt: number | null;
  /** One-line summary of the role's current (or most recent) action. */
  currentAction: RoleCurrentAction | null;
  /** Most recent error summary (only set when state === 'error'). */
  errorSummary: string | null;
}

function normalizeRole(name: string): string {
  return name.trim().toLowerCase();
}

function findReturnTs(spans: Span[]): { ts: number; ok: boolean } | null {
  let best: { ts: number; ok: boolean } | null = null;
  for (const sp of spans) {
    if (sp.action.kind !== 'subagent_return') continue;
    if (!best || sp.timestamp > best.ts) {
      best = { ts: sp.timestamp, ok: sp.action.ok };
    }
  }
  return best;
}

function summarizeForCard(spans: Span[]): RoleCurrentAction | null {
  // Iter-2 (replay-content-density B2 fix / QA bug 2): when the sub-agent's
  // span set includes child-session spans (isSidechain=true) AND a parent
  // dispatch span, the dispatch's `subagent_dispatch` kind is "visible" but
  // the child action is not (deriveLastAction filters isSidechain). The
  // dispatch's "SUBAGENT → dev" then wins, defeating the spec's terminal-
  // style summary. Lift the sidechain filter and exclude the dispatch
  // meta-event so the child action surfaces as intended.
  const lifted = spans
    .filter((s) => s.action.kind !== 'subagent_dispatch')
    .map<Span>((s) => (s.isSidechain ? { ...s, isSidechain: false } : s));
  let last = deriveLastAction(lifted);
  if (!last) {
    // Fallback: nothing visible after lifting — fall back to the original
    // span set so we still emit *something* (the dispatch label is better
    // than null, e.g. when child preload hasn't happened yet).
    last = deriveLastAction(spans);
  }
  if (!last) return null;
  return {
    kind: last.kind,
    kindLabel: last.kindLabel,
    summary: last.summary,
    timestamp: last.timestamp,
  };
}

void KIND_META; // silence: imported to keep KIND label / color usage explicit

export function deriveRoleStatus(
  roles: string[],
  subAgents: SubAgentDerived[],
  now: number = Date.now(),
): Map<string, RoleStatus> {
  const canonical = new Map<string, string>();
  for (const r of roles) canonical.set(normalizeRole(r), r);

  // Bucket sub-agents by canonical role.
  const byRole = new Map<string, SubAgentDerived[]>();
  const otherBucket: SubAgentDerived[] = [];
  for (const sa of subAgents) {
    const key = normalizeRole(sa.agentType);
    if (!key || !canonical.has(key)) {
      otherBucket.push(sa);
      continue;
    }
    const arr = byRole.get(key) ?? [];
    arr.push(sa);
    byRole.set(key, arr);
  }

  const out = new Map<string, RoleStatus>();
  for (const role of roles) {
    const key = normalizeRole(role);
    const buckets = byRole.get(key) ?? [];
    out.set(role, computeBucketStatus(buckets, now));
  }

  // Synthetic OTHER bucket — only emitted when non-canonical sub-agents
  // exist. Consumer (<SubAgentRosterStrip>) renders this as a 6th card at
  // the right end. Hidden when bucket is empty so the strip never carries
  // a permanent "—" placeholder.
  if (otherBucket.length > 0) {
    out.set(OTHER_ROLE_KEY, computeBucketStatus(otherBucket, now));
  }

  return out;
}

function computeBucketStatus(
  buckets: SubAgentDerived[],
  now: number,
): RoleStatus {
  if (buckets.length === 0) {
    return {
      state: 'idle',
      count: 0,
      lastSeenAt: null,
      currentAction: null,
      errorSummary: null,
    };
  }
  const actives = buckets.filter(
    (sa) => sa.status === 'active' || sa.status === 'stuck',
  );
  let lastSeenAt = 0;
  for (const sa of buckets) if (sa.lastActivityAt > lastSeenAt) lastSeenAt = sa.lastActivityAt;

  if (actives.length > 0) {
    let chosen = actives[0];
    for (const sa of actives) {
      if (sa.lastActivityAt > chosen.lastActivityAt) chosen = sa;
    }
    return {
      state: 'active',
      count: actives.length,
      lastSeenAt,
      currentAction: summarizeForCard(chosen.spans),
      errorSummary: null,
    };
  }

  let mostRecent = buckets[0];
  for (const sa of buckets) {
    if (sa.lastActivityAt > mostRecent.lastActivityAt) mostRecent = sa;
  }

  if (mostRecent.status === 'failed') {
    return {
      state: 'error',
      count: 0,
      lastSeenAt,
      currentAction: summarizeForCard(mostRecent.spans),
      errorSummary: mostRecent.title,
    };
  }

  if (mostRecent.status === 'done') {
    const ret = findReturnTs(mostRecent.spans);
    const finishedAt = ret?.ts ?? mostRecent.lastActivityAt;
    if (now - finishedAt < ROLE_COOL_DOWN_MS) {
      return {
        state: 'recently-finished',
        count: 0,
        lastSeenAt,
        currentAction: summarizeForCard(mostRecent.spans),
        errorSummary: null,
      };
    }
  }

  return {
    state: 'idle',
    count: 0,
    lastSeenAt,
    currentAction: summarizeForCard(mostRecent.spans),
    errorSummary: null,
  };
}
