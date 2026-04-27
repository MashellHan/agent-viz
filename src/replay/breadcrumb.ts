/**
 * Cross-session navigation breadcrumb stack. Pure helpers.
 */

export interface Crumb {
  sessionId: string;
  label: string; // human-friendly (agent type or basename)
}

export function pushCrumb(stack: Crumb[], crumb: Crumb): Crumb[] {
  // Reject duplicate of last crumb.
  const last = stack[stack.length - 1];
  if (last && last.sessionId === crumb.sessionId) return stack;
  return [...stack, crumb];
}

export function popCrumb(stack: Crumb[]): Crumb[] {
  if (stack.length === 0) return stack;
  return stack.slice(0, -1);
}

export function popToCrumb(stack: Crumb[], index: number): Crumb[] {
  if (index < 0 || index >= stack.length) return stack;
  return stack.slice(0, index + 1);
}

export function clearCrumbs(): Crumb[] {
  return [];
}

export function activeCrumb(stack: Crumb[]): Crumb | null {
  return stack.length === 0 ? null : stack[stack.length - 1];
}
