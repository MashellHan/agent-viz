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
  const last = deriveLastAction(spans);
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
  for (const sa of subAgents) {
    const key = normalizeRole(sa.agentType);
    if (!canonical.has(key)) continue;
    const arr = byRole.get(key) ?? [];
    arr.push(sa);
    byRole.set(key, arr);
  }

  const out = new Map<string, RoleStatus>();
  for (const role of roles) {
    const key = normalizeRole(role);
    const buckets = byRole.get(key) ?? [];
    if (buckets.length === 0) {
      out.set(role, {
        state: 'idle',
        count: 0,
        lastSeenAt: null,
        currentAction: null,
        errorSummary: null,
      });
      continue;
    }

    // active wins over everything else.
    const actives = buckets.filter(
      (sa) => sa.status === 'active' || sa.status === 'stuck',
    );
    let lastSeenAt = 0;
    for (const sa of buckets) if (sa.lastActivityAt > lastSeenAt) lastSeenAt = sa.lastActivityAt;

    if (actives.length > 0) {
      // Pick the most-recent active for currentAction summary.
      let chosen = actives[0];
      for (const sa of actives) {
        if (sa.lastActivityAt > chosen.lastActivityAt) chosen = sa;
      }
      out.set(role, {
        state: 'active',
        count: actives.length,
        lastSeenAt,
        currentAction: summarizeForCard(chosen.spans),
        errorSummary: null,
      });
      continue;
    }

    // No actives — look at the most-recent terminated bucket.
    let mostRecent = buckets[0];
    for (const sa of buckets) {
      if (sa.lastActivityAt > mostRecent.lastActivityAt) mostRecent = sa;
    }

    if (mostRecent.status === 'failed') {
      out.set(role, {
        state: 'error',
        count: 0,
        lastSeenAt,
        currentAction: summarizeForCard(mostRecent.spans),
        errorSummary: mostRecent.title,
      });
      continue;
    }

    if (mostRecent.status === 'done') {
      const ret = findReturnTs(mostRecent.spans);
      const finishedAt = ret?.ts ?? mostRecent.lastActivityAt;
      if (now - finishedAt < ROLE_COOL_DOWN_MS) {
        out.set(role, {
          state: 'recently-finished',
          count: 0,
          lastSeenAt,
          currentAction: summarizeForCard(mostRecent.spans),
          errorSummary: null,
        });
        continue;
      }
    }

    out.set(role, {
      state: 'idle',
      count: 0,
      lastSeenAt,
      currentAction: summarizeForCard(mostRecent.spans),
      errorSummary: null,
    });
  }

  return out;
}
