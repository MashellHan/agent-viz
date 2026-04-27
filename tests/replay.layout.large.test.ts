/**
 * Sanity probe: run layoutGraph on 3000-span synthetic corpus to verify
 * the iter1 GraphView fix handles real-world session sizes.
 */
import { describe, expect, it } from 'vitest';
import { layoutGraph } from '../src/replay/dagreLayout';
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

describe('layout: large-corpus sanity', () => {
  it('3000-span synthetic returns ≥1 node (no silent empty fallback)', () => {
    counter = 0;
    const frames: Span[] = [];
    const kinds: AgentAction[] = [
      { kind: 'user_message', text: 'go', isMeta: false },
      { kind: 'assistant_text', text: 'ok' },
      { kind: 'bash', command: 'ls', timedOut: false },
      { kind: 'file_read', filePath: '/x', offset: 0, limit: 10, bytesReturned: 1 },
      { kind: 'file_edit', filePath: '/x', oldString: 'a', newString: 'b', replaceAll: false },
      { kind: 'hook_fired', hookEvent: 'PreToolUse', payload: {} },
    ];
    for (let i = 0; i < 3000; i++) frames.push(mk(kinds[i % kinds.length]));
    const r = layoutGraph(frames, { budgetMs: 5000 });
    console.log('3000-span layout:', { nodes: r.nodes.length, edges: r.edges.length, singlePass: r.singlePass, ms: r.layoutMs });
    expect(r.nodes.length).toBeGreaterThan(0);
  });
});
