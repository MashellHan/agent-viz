/**
 * relTime — shared "X ago" / "just now" helper.
 *
 * Consolidated locally for replay-detail-redesign so the MainAgentStrip
 * counters and the last-action breadcrumb speak the same vocabulary as
 * `SubAgentCard`, `FilesTouchedPanel`, and `SessionList`.
 *
 * Granularity:
 *   < 5 s  → "just now"
 *   < 60 s → "Ns ago"
 *   < 60 m → "Nm ago"
 *   < 24 h → "Nh ago"
 *   else   → "Nd ago"
 *
 * `now` defaults to `Date.now()`; tests pass an explicit value for
 * determinism.
 */
export function relTime(ts: number, now: number = Date.now()): string {
  const diff = Math.max(0, now - ts);
  const s = Math.floor(diff / 1_000);
  if (s < 5) return 'just now';
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}
