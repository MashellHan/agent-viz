import { describe, expect, it } from 'vitest';
import { drawFlowNode, classifyState, NODE_HEIGHT } from '../src/replay/flow/FlowNode';
import type { Span } from '../src/types/agent';

const span: Span = {
  id: 's1',
  sessionId: 'sess',
  timestamp: 0,
  isSidechain: false,
  action: { kind: 'bash', command: 'ls', timedOut: false },
  raw: {},
};

describe('FlowNode pure helpers', () => {
  it('drawFlowNode returns bounds with ctx=null and never throws', () => {
    const b = drawFlowNode(null, { span, laneX: 100, laneWidth: 200, y: 50, accent: '#fff' }, 'active');
    expect(b.x).toBe(100 - b.w / 2);
    expect(b.y).toBe(50);
    expect(b.h).toBe(NODE_HEIGHT);
    expect(b.w).toBeGreaterThan(0);
    expect(b.w).toBeLessThanOrEqual(140);
  });

  it('drawFlowNode clamps width to lane band - 16 (with floor 40)', () => {
    const small = drawFlowNode(null, { span, laneX: 100, laneWidth: 50, y: 0, accent: '#fff' }, 'past');
    expect(small.w).toBe(40);
    const wide = drawFlowNode(null, { span, laneX: 100, laneWidth: 999, y: 0, accent: '#fff' }, 'past');
    expect(wide.w).toBe(140);
  });

  it('classifyState: past/active/future-fading/future window', () => {
    expect(classifyState(2, 5)).toBe('past');
    expect(classifyState(5, 5)).toBe('active');
    expect(classifyState(7, 5, 4)).toBe('future-fading'); // within 4 lead frames
    expect(classifyState(9, 5, 4)).toBe('future-fading');
    expect(classifyState(10, 5, 4)).toBe('future');
  });
});
