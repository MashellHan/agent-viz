/**
 * Dot shape / size lookup — single source of truth for the swimlane SVG dot
 * primitive. Pulled from docs/DESIGN-SYSTEM.md § AgentAction → icon · color ·
 * shape · size mapping. The `KindIcon` table covers icon+color for the right
 * pane; this table covers shape+sizeToken for the swimlane.
 *
 * Shapes:
 *  - circle        — solid <circle>
 *  - hollow-circle — stroke-only <circle>
 *  - square        — <rect>
 *  - diamond       — <polygon> (rotated square)
 *  - triangle      — <polygon> (equilateral, point up)
 *
 * Size tokens (px):
 *  - xs = 4, sm = 5, md = 6, lg = 7, xl = 8
 */

import type { AgentActionKind } from '../types/agent';

export type DotShape = 'circle' | 'hollow-circle' | 'square' | 'diamond' | 'triangle';
export type DotSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export interface DotMeta {
  shape: DotShape;
  size: DotSize;
  /** CSS variable for the fill (or stroke for hollow shapes). */
  colorVar: string;
}

export const DOT_SIZE_PX: Record<DotSize, number> = {
  xs: 4,
  sm: 5,
  md: 6,
  lg: 7,
  xl: 8,
};

export const DOT_META: Record<AgentActionKind, DotMeta> = {
  user_message: { shape: 'square', size: 'md', colorVar: 'var(--text-body)' },
  assistant_text: { shape: 'square', size: 'md', colorVar: 'var(--text-body)' },
  assistant_thinking: { shape: 'hollow-circle', size: 'sm', colorVar: 'var(--text-secondary)' },
  file_read: { shape: 'circle', size: 'sm', colorVar: 'var(--text-body)' },
  file_edit: { shape: 'circle', size: 'lg', colorVar: 'var(--accent)' },
  file_write: { shape: 'circle', size: 'lg', colorVar: 'var(--accent)' },
  bash: { shape: 'circle', size: 'lg', colorVar: 'var(--text-primary)' },
  grep: { shape: 'circle', size: 'sm', colorVar: 'var(--text-secondary)' },
  glob: { shape: 'circle', size: 'sm', colorVar: 'var(--text-secondary)' },
  todo_update: { shape: 'circle', size: 'sm', colorVar: 'var(--text-body)' },
  web_fetch: { shape: 'circle', size: 'md', colorVar: 'var(--text-body)' },
  web_search: { shape: 'circle', size: 'md', colorVar: 'var(--text-body)' },
  mcp_tool_call: { shape: 'circle', size: 'lg', colorVar: 'var(--kind-mcp)' },
  skill_invoke: { shape: 'diamond', size: 'lg', colorVar: 'var(--kind-skill)' },
  subagent_dispatch: { shape: 'circle', size: 'xl', colorVar: 'var(--kind-subagent)' },
  subagent_return: { shape: 'hollow-circle', size: 'xl', colorVar: 'var(--kind-subagent)' },
  hook_fired: { shape: 'triangle', size: 'md', colorVar: 'var(--kind-hook)' },
  tool_other: { shape: 'circle', size: 'sm', colorVar: 'var(--text-secondary)' },
  unknown: { shape: 'hollow-circle', size: 'xs', colorVar: 'var(--text-tertiary)' },
};

/**
 * Inspect an action and return whether it should be rendered with the
 * --state-error failure outline. Centralised so the Dot component and the
 * burst-cluster logic agree.
 */
export function isFailure(action: { kind: AgentActionKind } & Record<string, unknown>): boolean {
  switch (action.kind) {
    case 'bash':
      return typeof action.exitCode === 'number' && action.exitCode !== 0;
    case 'mcp_tool_call':
    case 'web_fetch':
    case 'tool_other':
    case 'subagent_return':
      return action.ok === false;
    default:
      return false;
  }
}
