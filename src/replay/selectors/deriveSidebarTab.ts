/**
 * deriveSidebarTab — pure helper bucketing a Session into the
 * Active / Idle / Ended sidebar tab.
 *
 * Mapping (per 02-design § Sidebar tabs):
 *   - active = derivedState ∈ { live, waiting }
 *   - idle   = derivedState === 'idle'
 *   - ended  = derivedState === 'ended'
 *
 * `Session` doesn't surface waiting explicitly; deriveState() in
 * `types/agent.ts` collapses live+waiting into 'live'. So our mapping is:
 *   live  → active
 *   idle  → idle
 *   ended → ended
 */

import { deriveState, type Session, type SessionState } from '../../types/agent';

export type SidebarTab = 'active' | 'idle' | 'ended';

export interface SidebarBuckets {
  active: Session[];
  idle: Session[];
  ended: Session[];
}

const STATE_TO_TAB: Record<SessionState, SidebarTab> = {
  live: 'active',
  waiting: 'active',
  idle: 'idle',
  ended: 'ended',
};

export function deriveSidebarTab(session: Session, now: number = Date.now()): SidebarTab {
  return STATE_TO_TAB[deriveState(session, now)];
}

export function partitionSessionsByTab(
  sessions: Session[],
  now: number = Date.now(),
): SidebarBuckets {
  const buckets: SidebarBuckets = { active: [], idle: [], ended: [] };
  for (const s of sessions) {
    buckets[deriveSidebarTab(s, now)].push(s);
  }
  return buckets;
}
