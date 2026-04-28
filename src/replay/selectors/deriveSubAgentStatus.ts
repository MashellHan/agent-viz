/**
 * deriveSubAgentStatus — pure mapping from a sub-agent's span set + parent
 * liveness flag to the 5-bucket status taxonomy (00-spec § Status taxonomy).
 *
 * Order of evaluation (most authoritative first):
 *   1. failed  — any subagent_return with ok=false (or non-zero exit metadata).
 *   2. done    — any subagent_return with ok=true.
 *   3. stuck   — parent live + no return + max span ts > 60_000ms ago.
 *   4. idle    — parent NOT live + no return.
 *   5. active  — fallback (parent live, no return, span within last 60s).
 */

import type { Span } from '../../types/agent';

export type SubAgentStatus = 'active' | 'done' | 'failed' | 'stuck' | 'idle';

const STUCK_THRESHOLD_MS = 60_000;

export function deriveSubAgentStatus(
  spans: Span[],
  parentLive: boolean,
  now: number = Date.now(),
): SubAgentStatus {
  let returnOk: boolean | null = null;
  let lastTs = 0;
  for (const sp of spans) {
    if (sp.timestamp > lastTs) lastTs = sp.timestamp;
    if (sp.action.kind === 'subagent_return') {
      // Last-write-wins on multiple returns (shouldn't happen in practice).
      returnOk = sp.action.ok;
    }
  }

  if (returnOk === false) return 'failed';
  if (returnOk === true) return 'done';

  if (!parentLive) return 'idle';

  const inactive = now - lastTs;
  if (inactive > STUCK_THRESHOLD_MS) return 'stuck';
  return 'active';
}
