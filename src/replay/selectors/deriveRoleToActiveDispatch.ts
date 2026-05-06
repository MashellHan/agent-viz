/**
 * deriveRoleToActiveDispatch — pure mapping role → list of dispatch span ids
 * whose status is currently "live" (active or stuck).
 *
 * Used by `<SubAgentRosterStrip>`'s click handler:
 *   - exactly 1 entry → click selects that sub-agent in the Inspector.
 *   - 0 or ≥2 entries → no-op (multi-instance picker is a follow-up
 *     feature: `inspector-conversation-superpowers`).
 *
 * Roles map to canonical names case-insensitively (matches deriveRoleStatus).
 */
import type { SubAgentDerived } from './deriveSubAgents';
import { OTHER_ROLE_KEY } from './deriveRoleStatus';

function normalizeRole(name: string): string {
  return name.trim().toLowerCase();
}

export function deriveRoleToActiveDispatch(
  roles: string[],
  subAgents: SubAgentDerived[],
): Map<string, string[]> {
  const out = new Map<string, string[]>();
  // Initialize empty arrays so callers can safely .get(role) for any role.
  for (const r of roles) out.set(r, []);
  out.set(OTHER_ROLE_KEY, []);

  // Build a lookup: lower-cased role → original casing (first wins).
  const canonical = new Map<string, string>();
  for (const r of roles) {
    const k = normalizeRole(r);
    if (!canonical.has(k)) canonical.set(k, r);
  }

  for (const sa of subAgents) {
    if (sa.status !== 'active' && sa.status !== 'stuck') continue;
    const key = normalizeRole(sa.agentType);
    const role = canonical.get(key);
    if (role) {
      out.get(role)!.push(sa.id);
    } else {
      out.get(OTHER_ROLE_KEY)!.push(sa.id);
    }
  }

  return out;
}
