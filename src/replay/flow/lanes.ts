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
 * `--lane-*` CSS tokens in `src/styles/tokens.css`. Promoted to a named
 * export in iter-3 so any Canvas2D pass uses the same hex without inlining
 * a switch (was: a `laneFill()` switch buried in FlowCanvas.tsx).
 */
export const LANE_FILL_HEX: Record<Lane, string> = {
  user:   '#1B2F33', // --lane-user
  main:   '#182B30', // --lane-main
  reason: '#1A2D31', // --lane-rsn
  tool:   '#16282D', // --lane-tool
};

export function laneLabel(l: Lane): string {
  switch (l) {
    case 'user': return 'USER INPUT';
    case 'main': return 'MAIN AGENT';
    case 'reason': return 'REASONING';
    case 'tool': return 'TOOLING';
  }
}
