/**
 * modelContext — static model→context-window lookup table for the live
 * cockpit's per-tile context bar.
 *
 * Spec § 4.6 (`docs/features/flow-live-activity/00-spec.md`). Match by
 * substring (case-insensitive) so e.g. `claude-opus-4-7-20250101` resolves
 * to `claude-opus-4`'s 200_000 entry. First-match wins; ordering matters.
 *
 * Unknown models return `null` — UI MUST render `<used> / ?` rather than
 * guess (AC16). Adding a model here is a code change; we deliberately avoid
 * a remote registry (offline-first).
 */

export interface ModelContextEntry {
  /** Substring matched case-insensitively against the span's `model` field. */
  match: string;
  /** Context window in tokens. */
  contextWindow: number;
}

// Order matters: more-specific patterns BEFORE more-general ones.
export const MODEL_CONTEXT_TABLE: ModelContextEntry[] = [
  { match: 'claude-opus-4', contextWindow: 200_000 },
  { match: 'claude-sonnet-4', contextWindow: 200_000 },
  { match: 'claude-haiku-4', contextWindow: 200_000 },
  { match: 'claude-3-5-sonnet', contextWindow: 200_000 },
  { match: 'claude-3-5-haiku', contextWindow: 200_000 },
  { match: 'claude-3-opus', contextWindow: 200_000 },
  { match: 'gpt-4o', contextWindow: 128_000 },
  { match: 'gpt-4-turbo', contextWindow: 128_000 },
  { match: 'gemini-1.5-pro', contextWindow: 1_000_000 },
];

/**
 * Look up the context-window size for a model. Returns null when the model
 * isn't in the static table; callers MUST render `?` for the denominator
 * rather than guessing.
 */
export function lookupContextWindow(model: string | undefined | null): number | null {
  if (!model) return null;
  const m = model.toLowerCase();
  for (const entry of MODEL_CONTEXT_TABLE) {
    if (m.includes(entry.match)) return entry.contextWindow;
  }
  return null;
}

/**
 * Compute consumed-context percentage. Returns null when the window is
 * unknown so the caller can render the hairline / `?` state.
 */
export function contextUsedPct(used: number, model: string | undefined | null): number | null {
  const win = lookupContextWindow(model);
  if (win == null || win <= 0) return null;
  return Math.min(100, Math.max(0, (used / win) * 100));
}

export const CTX_WARN_PCT = 70;
export const CTX_DANGER_PCT = 90;

export type CtxThreshold = 'ok' | 'warn' | 'danger';

export function ctxThreshold(pct: number | null): CtxThreshold {
  if (pct == null) return 'ok';
  if (pct >= CTX_DANGER_PCT) return 'danger';
  if (pct >= CTX_WARN_PCT) return 'warn';
  return 'ok';
}
