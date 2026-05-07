/**
 * deriveActiveDuration — sum of inter-span gaps that fall under the
 * "active work" threshold. AC5: ACTIVE_GAP_THRESHOLD_MS = 5 × 60_000.
 *
 * Algorithm (matches the spec's narrative for session 90203e2c…):
 *   active = Σ (ts[i] − ts[i-1]) for all i where the gap is < threshold
 *
 * Spans MUST be sorted by `timestamp` ASC by the caller (the replay
 * pipeline always hands selectors a chronologically ordered list — see
 * session_index.rs ingest order). Defensive sort here would be O(N log N)
 * per render and is unnecessary.
 *
 * For a single-span session active = 0 (no gaps). For an empty list
 * active = 0. Wall-clock is computed by the caller from
 * `session.lastActivityAt − session.startedAt` so the two numbers stay
 * comparable.
 */
import type { Span } from '../../types/agent';

/** AC5: gaps shorter than this count toward active duration; longer gaps
 *  are treated as user-idle / laptop-closed. Single source of truth so
 *  retunes touch one line. */
export const ACTIVE_GAP_THRESHOLD_MS = 5 * 60_000;

export function deriveActiveDuration(spans: Span[]): number {
  if (spans.length < 2) return 0;
  let active = 0;
  for (let i = 1; i < spans.length; i++) {
    const gap = spans[i].timestamp - spans[i - 1].timestamp;
    if (gap > 0 && gap < ACTIVE_GAP_THRESHOLD_MS) active += gap;
  }
  return active;
}

/**
 * Render a duration in `Xh Ym` / `Nm` / `Ns` style — never milliseconds,
 * never decimal hours (per design Edge Cases table). Mirrors relTime's
 * vocabulary so the strip reads consistently.
 */
export function formatActiveDuration(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1_000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const remM = m - h * 60;
  return remM > 0 ? `${h}h ${remM}m` : `${h}h`;
}
