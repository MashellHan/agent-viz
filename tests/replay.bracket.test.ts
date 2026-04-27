import { describe, expect, it } from 'vitest';
import {
  computeBracketInfo,
  bracketOpacityForDepth,
  MAX_RENDERED_DEPTH,
} from '../src/replay/bracket';
import type { AgentAction, Span } from '../src/types/agent';

let counter = 0;
function nextId(): string {
  counter += 1;
  return `s${counter}`;
}

function mkSpan(action: AgentAction, opts: Partial<Span> = {}): Span {
  return {
    id: nextId(),
    parentId: undefined,
    sessionId: 'sess',
    timestamp: counter,
    isSidechain: false,
    action,
    raw: {},
    ...opts,
  };
}

describe('bracket — sub-agent depth math', () => {
  it('flat session has all depth=0 and no glyphs', () => {
    counter = 0;
    const frames = [
      mkSpan({ kind: 'user_message', text: 'hi', isMeta: false }),
      mkSpan({ kind: 'assistant_text', text: 'hello' }),
      mkSpan({ kind: 'bash', command: 'ls', timedOut: false }),
    ];
    const info = computeBracketInfo(frames);
    expect(info).toHaveLength(3);
    expect(info.every((i) => i.depth === 0 && i.glyph === null)).toBe(true);
  });

  it('single dispatch opens depth 1 with start glyph; mid spans have mid; return has end', () => {
    counter = 0;
    const frames = [
      mkSpan({ kind: 'user_message', text: 'hi', isMeta: false }),
      mkSpan({
        kind: 'subagent_dispatch',
        agentType: 'dev',
        prompt: 'work',
      }),
      mkSpan(
        { kind: 'file_read', filePath: '/a' },
        { isSidechain: true, parentId: 's2' },
      ),
      mkSpan(
        { kind: 'bash', command: 'pwd', timedOut: false },
        { isSidechain: true, parentId: 's2' },
      ),
      mkSpan({
        kind: 'subagent_return',
        parentSpanId: 's2',
        ok: true,
      }),
      mkSpan({ kind: 'assistant_text', text: 'done' }),
    ];
    const info = computeBracketInfo(frames);
    expect(info[0].depth).toBe(0);
    expect(info[1]).toMatchObject({ depth: 1, glyph: 'start' });
    expect(info[2]).toMatchObject({ depth: 1, glyph: 'mid' });
    expect(info[3]).toMatchObject({ depth: 1, glyph: 'mid' });
    expect(info[4]).toMatchObject({ depth: 1, glyph: 'end' });
    expect(info[5].depth).toBe(0);
  });

  it('nested dispatches open depth 2 and 3', () => {
    counter = 0;
    const frames = [
      mkSpan({ kind: 'subagent_dispatch', agentType: 'a', prompt: 'p' }),
      mkSpan({ kind: 'subagent_dispatch', agentType: 'b', prompt: 'p' }, { isSidechain: true }),
      mkSpan({ kind: 'subagent_dispatch', agentType: 'c', prompt: 'p' }, { isSidechain: true }),
      mkSpan(
        { kind: 'bash', command: 'x', timedOut: false },
        { isSidechain: true },
      ),
      mkSpan({ kind: 'subagent_return', parentSpanId: 'x', ok: true }, { isSidechain: true }),
      mkSpan({ kind: 'subagent_return', parentSpanId: 'x', ok: true }, { isSidechain: true }),
      mkSpan({ kind: 'subagent_return', parentSpanId: 'x', ok: true }),
    ];
    const info = computeBracketInfo(frames);
    expect(info.map((i) => i.depth)).toEqual([1, 2, 3, 3, 3, 2, 1]);
    expect(info[0].glyph).toBe('start');
    expect(info[1].glyph).toBe('start');
    expect(info[2].glyph).toBe('start');
    expect(info[3].glyph).toBe('mid');
    expect(info[4].glyph).toBe('end');
    expect(info[5].glyph).toBe('end');
    expect(info[6].glyph).toBe('end');
  });

  it('caps rendered depth at 4 with capped flag and rawDepth preserved', () => {
    counter = 0;
    const frames: Span[] = [];
    for (let i = 0; i < 6; i++) {
      frames.push(
        mkSpan(
          { kind: 'subagent_dispatch', agentType: 'x', prompt: 'p' },
          { isSidechain: i > 0 },
        ),
      );
    }
    const info = computeBracketInfo(frames);
    expect(info[3].depth).toBe(MAX_RENDERED_DEPTH);
    expect(info[5].depth).toBe(MAX_RENDERED_DEPTH);
    expect(info[5].rawDepth).toBe(6);
    expect(info[5].capped).toBe(true);
    expect(info[3].capped).toBe(false);
  });

  it('opacity steps 0.70 / 0.55 / 0.40 / 0.25 for depths 1..4', () => {
    expect(bracketOpacityForDepth(1)).toBeCloseTo(0.7, 5);
    expect(bracketOpacityForDepth(2)).toBeCloseTo(0.55, 5);
    expect(bracketOpacityForDepth(3)).toBeCloseTo(0.4, 5);
    expect(bracketOpacityForDepth(4)).toBeCloseTo(0.25, 5);
    expect(bracketOpacityForDepth(0)).toBe(0);
  });
});
