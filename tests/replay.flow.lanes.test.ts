import { describe, expect, it } from 'vitest';
import { getLaneForKind, LANE_LABELS, LANE_WIDTHS, LANES, laneLabel } from '../src/replay/flow/lanes';
import type { AgentActionKind } from '../src/types/agent';

describe('flow lanes', () => {
  it('LANE_LABELS is exactly the 4 fixed lanes in order', () => {
    expect(LANE_LABELS).toEqual(['USER INPUT', 'MAIN AGENT', 'REASONING', 'TOOLING']);
    expect(LANES).toEqual(['user', 'main', 'reason', 'tool']);
  });

  it('LANE_WIDTHS sum to ~1 (no gaps)', () => {
    const total = Object.values(LANE_WIDTHS).reduce((a, b) => a + b, 0);
    expect(total).toBeCloseTo(1, 5);
  });

  it('maps every AgentAction kind to its spec-defined lane', () => {
    const cases: Array<[AgentActionKind, 'user' | 'main' | 'reason' | 'tool']> = [
      ['user_message', 'user'],
      ['assistant_text', 'main'],
      ['assistant_thinking', 'reason'],
      ['todo_update', 'reason'],
      ['skill_invoke', 'reason'],
      ['file_read', 'tool'],
      ['file_edit', 'tool'],
      ['file_write', 'tool'],
      ['bash', 'tool'],
      ['grep', 'tool'],
      ['glob', 'tool'],
      ['web_fetch', 'tool'],
      ['web_search', 'tool'],
      ['mcp_tool_call', 'tool'],
      ['hook_fired', 'tool'],
      ['tool_other', 'tool'],
      ['subagent_dispatch', 'main'],
      ['subagent_return', 'main'],
      ['unknown', 'tool'],
    ];
    for (const [k, lane] of cases) {
      expect(getLaneForKind(k)).toBe(lane);
    }
    expect(cases).toHaveLength(19); // sanity: full kind coverage
  });

  it('laneLabel matches LANE_LABELS positionally', () => {
    expect(laneLabel('user')).toBe('USER INPUT');
    expect(laneLabel('main')).toBe('MAIN AGENT');
    expect(laneLabel('reason')).toBe('REASONING');
    expect(laneLabel('tool')).toBe('TOOLING');
  });
});
