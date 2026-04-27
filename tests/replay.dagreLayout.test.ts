import { describe, expect, it } from 'vitest';
import { layoutGraph, nodeSizeForSpan } from '../src/replay/dagreLayout';
import type { AgentAction, Span } from '../src/types/agent';

let counter = 0;
function mk(action: AgentAction, opts: Partial<Span> = {}): Span {
  counter += 1;
  return {
    id: `s${counter}`,
    parentId: undefined,
    sessionId: 'sess',
    timestamp: counter,
    isSidechain: false,
    action,
    raw: {},
    ...opts,
  };
}

describe('dagreLayout', () => {
  it('flat session: every span at top-level, none grouped', () => {
    counter = 0;
    const frames = [
      mk({ kind: 'user_message', text: 'a', isMeta: false }),
      mk({ kind: 'assistant_text', text: 'b' }),
      mk({ kind: 'bash', command: 'pwd', timedOut: false }),
    ];
    const r = layoutGraph(frames);
    expect(r.nodes).toHaveLength(3);
    expect(r.nodes.every((n) => n.parentGroupId === null)).toBe(true);
    expect(r.singlePass).toBe(false);
    // Spine edges between consecutive spans.
    expect(r.edges.filter((e) => e.type === 'spine')).toHaveLength(2);
  });

  it('two-pass groups subagent_dispatch children with parentGroupId', () => {
    counter = 0;
    const dispatch = mk({ kind: 'subagent_dispatch', agentType: 'dev', prompt: 'p' });
    const child1 = mk({ kind: 'file_read', filePath: '/a' }, { isSidechain: true });
    const child2 = mk({ kind: 'bash', command: 'ls', timedOut: false }, { isSidechain: true });
    const ret = mk({ kind: 'subagent_return', parentSpanId: dispatch.id, ok: true });
    const tail = mk({ kind: 'assistant_text', text: 'done' });

    const r = layoutGraph([dispatch, child1, child2, ret, tail]);
    const groupNode = r.nodes.find((n) => n.id === dispatch.id);
    expect(groupNode?.isGroup).toBe(true);
    expect(r.nodes.find((n) => n.id === child1.id)?.parentGroupId).toBe(dispatch.id);
    expect(r.nodes.find((n) => n.id === child2.id)?.parentGroupId).toBe(dispatch.id);
    // Return belongs to the group too.
    expect(r.nodes.find((n) => n.id === ret.id)?.parentGroupId).toBe(dispatch.id);
    // Tail at top level.
    expect(r.nodes.find((n) => n.id === tail.id)?.parentGroupId).toBeNull();
    // Fork & join edges produced.
    expect(r.edges.some((e) => e.type === 'fork')).toBe(true);
  });

  it('forceSinglePass yields singlePass=true and no parentGroupId', () => {
    counter = 0;
    const frames = [
      mk({ kind: 'subagent_dispatch', agentType: 'x', prompt: 'p' }),
      mk({ kind: 'bash', command: 'ls', timedOut: false }, { isSidechain: true }),
      mk({ kind: 'subagent_return', parentSpanId: 'x', ok: true }),
    ];
    const r = layoutGraph(frames, { forceSinglePass: true });
    expect(r.singlePass).toBe(true);
    expect(r.nodes.every((n) => n.parentGroupId === null)).toBe(true);
  });

  it('node sizes match the kind table', () => {
    counter = 0;
    const sk = mk({ kind: 'skill_invoke', skillName: 'x', args: {} });
    const hk = mk({ kind: 'hook_fired', hookEvent: 'x', payload: {} });
    const un = mk({ kind: 'unknown', reason: 'x', rawType: 'y' });
    expect(nodeSizeForSpan(sk)).toEqual({ w: 180, h: 100 });
    expect(nodeSizeForSpan(hk)).toEqual({ w: 140, h: 80 });
    expect(nodeSizeForSpan(un)).toEqual({ w: 100, h: 32 });
  });
});
