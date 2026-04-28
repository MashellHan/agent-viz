/**
 * Inspector breadcrumb formatter — pure helper (no React).
 * See docs/features/flow-layout-redesign/02-design.md §3.2.
 */

const PER_CRUMB_MAX = 14;
const ELLIPSIS = '…';
export const BREADCRUMB_SEPARATOR = '›';

export interface BreadcrumbFormat {
  /** Crumbs as they should be rendered, in order. May contain '…' for elision. */
  visible: string[];
  /** True if middle crumbs were elided. */
  elided: boolean;
  /** Full chain joined with the separator — for tooltip. */
  fullChain: string;
  /** Separator constant for convenience. */
  separator: string;
}

function truncate(label: string): string {
  if (label.length <= PER_CRUMB_MAX) return label;
  return label.slice(0, PER_CRUMB_MAX) + ELLIPSIS;
}

export function formatBreadcrumb(crumbs: readonly string[]): BreadcrumbFormat {
  const fullChain = crumbs.join(` ${BREADCRUMB_SEPARATOR} `);
  if (crumbs.length === 0) {
    return { visible: [], elided: false, fullChain, separator: BREADCRUMB_SEPARATOR };
  }
  if (crumbs.length <= 3) {
    return {
      visible: crumbs.map(truncate),
      elided: false,
      fullChain,
      separator: BREADCRUMB_SEPARATOR,
    };
  }
  // ≥ 4 → first › … › last₂
  const first = truncate(crumbs[0]);
  const lastTwo = crumbs.slice(-2).map(truncate);
  return {
    visible: [first, ELLIPSIS, ...lastTwo],
    elided: true,
    fullChain,
    separator: BREADCRUMB_SEPARATOR,
  };
}
