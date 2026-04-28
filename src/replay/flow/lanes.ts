/**
 * Lane mapping for the iter-2 animated Flow view.
 *
 * Four fixed lanes — USER INPUT / MAIN AGENT / REASONING / TOOLING —
 * receive every AgentAction kind by `getLaneForKind`. Lane geometry
 * (centers + widths as fractions of the canvas inner width) is exposed
 * here so FlowCanvas, MiniTimelineStrip, and CurrentStepPanel agree.
 */
import type { AgentActionKind } from '../../types/agent';

export type Lane = 'user' | 'main' | 'reason' | 'tool';
export const LANES: readonly Lane[] = ['user', 'main', 'reason', 'tool'];

export const LANE_LABELS = ['USER INPUT', 'MAIN AGENT', 'REASONING', 'TOOLING'] as const;

/** Lane band widths as fractions of canvas inner width — sum = 1. */
export const LANE_WIDTHS: Record<Lane, number> = {
  user: 0.18,
  main: 0.32,
  reason: 0.18,
  tool: 0.32,
};

/** Lane center x-positions as fractions of canvas inner width. */
export const LANE_X_FRACTIONS: Record<Lane, number> = {
  user: 0.09,
  main: 0.34,
  reason: 0.59,
  tool: 0.84,
};

export function getLaneForKind(k: AgentActionKind): Lane {
  switch (k) {
    case 'user_message':
      return 'user';
    case 'assistant_text':
    case 'subagent_dispatch':
    case 'subagent_return':
      return 'main';
    case 'assistant_thinking':
    case 'todo_update':
    case 'skill_invoke':
      return 'reason';
    case 'file_read':
    case 'file_edit':
    case 'file_write':
    case 'bash':
    case 'grep':
    case 'glob':
    case 'web_fetch':
    case 'web_search':
    case 'mcp_tool_call':
    case 'hook_fired':
    case 'tool_other':
    case 'unknown':
      return 'tool';
  }
}

/**
 * Literal-hex lane band fills for Canvas2D consumers. Mirror of the
 * `--lane-fill-*-dark` CSS tokens in `src/styles/tokens.css`.
 *
 * Updated for flow-layout-redesign (iter-2). Replaces the iter-3
 * near-uniform quartet (#1B2F33 / #182B30 / #1A2D31 / #16282D) with the
 * Designer-locked quartet documented in 02-design.md §4.1, which carries
 * a ≥ 6% perceptual delta between adjacent bands once combined with the
 * 1px lane-edge separator paint pass.
 */
export const LANE_FILL_HEX: Record<Lane, string> = {
  user:   '#0F2A33', // --lane-fill-user-dark
  main:   '#152230', // --lane-fill-main-dark
  reason: '#1F1A2E', // --lane-fill-rsn-dark
  tool:   '#2A2010', // --lane-fill-tool-dark
};

/** 1px hairline painted at lane boundaries (dark theme).
 *  Mirror of `--lane-edge-separator` / `--gray-3` in the dark token map. */
export const LANE_SEPARATOR_HEX = '#26272b';

export function laneLabel(l: Lane): string {
  switch (l) {
    case 'user': return 'USER INPUT';
    case 'main': return 'MAIN AGENT';
    case 'reason': return 'REASONING';
    case 'tool': return 'TOOLING';
  }
}
