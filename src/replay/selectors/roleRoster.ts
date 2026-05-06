/**
 * roleRoster — canonical role list + ordering helper.
 *
 * The Tauri command `list_agent_roles` returns the on-disk roster (parsed
 * filenames in `.claude/agents/`). This module owns the canonical fallback
 * and the canonicalization-sort. The renderer caches the result in the
 * replay store at app startup; do NOT re-read on every render.
 */
export const CANONICAL_ROLES: readonly string[] = [
  'pm',
  'designer',
  'dev',
  'qa',
  'reviewer',
] as const;

const CANONICAL_INDEX = new Map<string, number>(
  CANONICAL_ROLES.map((r, i) => [r, i]),
);

/**
 * Order an arbitrary roster: canonical entries first (in canonical order),
 * then any extras alphabetically. Empty / whitespace entries are dropped.
 * Empty input returns the hardcoded canonical list.
 */
export function orderRoster(input: readonly string[]): string[] {
  const cleaned = input
    .map((r) => (typeof r === 'string' ? r.trim() : ''))
    .filter((r) => r.length > 0);
  if (cleaned.length === 0) return [...CANONICAL_ROLES];

  const seenCanonical = new Set<number>();
  const extras = new Set<string>();
  for (const r of cleaned) {
    const lc = r.toLowerCase();
    const idx = CANONICAL_INDEX.get(lc);
    if (idx !== undefined) {
      seenCanonical.add(idx);
    } else {
      extras.add(lc);
    }
  }
  const out: string[] = [];
  for (let i = 0; i < CANONICAL_ROLES.length; i++) {
    if (seenCanonical.has(i)) out.push(CANONICAL_ROLES[i]);
  }
  // If no canonical entries were present, fall back to canonical 5
  // PLUS the extras (so the strip never renders fewer than 5).
  if (out.length === 0) {
    for (const r of CANONICAL_ROLES) out.push(r);
  }
  const sortedExtras = [...extras].sort();
  for (const r of sortedExtras) out.push(r);
  return out;
}
