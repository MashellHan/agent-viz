/**
 * deriveProjectLabel — pure helper resolving the sidebar "project" label
 * for a session row (sidebar-title-project iter-1).
 *
 * Per 00-spec § 3.2:
 *   - cwd null/empty → "(no project)", source "missing"
 *   - if basename(cwd) ∈ COMMON_LEAF and parent(cwd) ≠ "/" with non-empty
 *     parent basename → return "<parentBase>/<base>", source "parent-disambig"
 *   - otherwise → basename(cwd), source "basename"
 *
 * Intentionally does NOT read package.json / Cargo.toml / .git or resolve
 * symlinks. The basename rule covers the dominant case; disambig rescues
 * monorepo subdirs. Tooltip carries the full untruncated cwd for the
 * row to attach via title=.
 */

export type ProjectLabelSource = 'basename' | 'parent-disambig' | 'missing';

export interface DerivedProjectLabel {
  label: string;
  source: ProjectLabelSource;
  /** Full cwd verbatim (no ellipsize). null when source === 'missing'. */
  tooltip: string | null;
}

const COMMON_LEAF: ReadonlySet<string> = new Set([
  'src',
  'lib',
  'app',
  'packages',
  'apps',
  'crates',
  'test',
  'tests',
  'docs',
  'examples',
  'scripts',
  'tmp',
]);

const MISSING: DerivedProjectLabel = {
  label: '(no project)',
  source: 'missing',
  tooltip: null,
};

function segments(p: string): string[] {
  return p.split('/').filter((s) => s.length > 0);
}

export function deriveProjectLabel(
  cwd: string | null | undefined,
): DerivedProjectLabel {
  if (cwd == null || cwd === '') return MISSING;
  const parts = segments(cwd);
  if (parts.length === 0) return MISSING; // bare "/" or all-slashes

  const base = parts[parts.length - 1];

  if (COMMON_LEAF.has(base) && parts.length >= 2) {
    const parentBase = parts[parts.length - 2];
    if (parentBase) {
      return {
        label: `${parentBase}/${base}`,
        source: 'parent-disambig',
        tooltip: cwd,
      };
    }
  }

  return { label: base, source: 'basename', tooltip: cwd };
}
