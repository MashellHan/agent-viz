import { describe, expect, it } from 'vitest';
import { buildSearchIndex, searchFrames, searchableTextForAction } from '../src/replay/searchIndex';
import type { AgentAction, Span } from '../src/types/agent';

let counter = 0;
function mk(action: AgentAction): Span {
  counter += 1;
  return {
    id: `s${counter}`,
    sessionId: 'sess',
    timestamp: counter,
    isSidechain: false,
    action,
    raw: {},
  };
}

describe('search index', () => {
  it('builds a lowercase haystack per frame', () => {
    counter = 0;
    const frames = [
      mk({ kind: 'user_message', text: 'Hello UseEffect', isMeta: false }),
      mk({ kind: 'bash', command: 'bun test --grep "useEffect"', timedOut: false }),
    ];
    const idx = buildSearchIndex(frames);
    expect(idx.texts[0]).toBe('hello useeffect');
    expect(idx.texts[1]).toContain('useeffect');
  });

  it('case-insensitive substring search returns frame indices', () => {
    counter = 0;
    const frames = [
      mk({ kind: 'user_message', text: 'apple', isMeta: false }),
      mk({ kind: 'assistant_text', text: 'banana' }),
      mk({ kind: 'bash', command: 'cat APPLE.md', timedOut: false }),
    ];
    const idx = buildSearchIndex(frames);
    const hits = searchFrames(idx, frames, 'apple');
    expect(hits).toEqual([0, 2]);
  });

  it('regex mode honors flags', () => {
    counter = 0;
    const frames = [
      mk({ kind: 'user_message', text: 'foo123', isMeta: false }),
      mk({ kind: 'user_message', text: 'bar', isMeta: false }),
    ];
    const idx = buildSearchIndex(frames);
    expect(searchFrames(idx, frames, '\\d+', { regex: true })).toEqual([0]);
    expect(searchFrames(idx, frames, 'BAD[', { regex: true })).toEqual([]);
  });

  it('mcp_tool_call is searchable across server, tool, args, result', () => {
    const txt = searchableTextForAction({
      kind: 'mcp_tool_call',
      server: 'linear',
      tool: 'get_issue',
      args: { id: 'ENG-1' },
      result: { title: 'Fix swimlane' },
      ok: true,
    });
    expect(txt).toContain('linear');
    expect(txt).toContain('get_issue');
    expect(txt).toContain('ENG-1');
    expect(txt).toContain('Fix swimlane');
  });

  it('empty query returns no results', () => {
    counter = 0;
    const frames = [mk({ kind: 'user_message', text: 'a', isMeta: false })];
    const idx = buildSearchIndex(frames);
    expect(searchFrames(idx, frames, '')).toEqual([]);
  });
});
