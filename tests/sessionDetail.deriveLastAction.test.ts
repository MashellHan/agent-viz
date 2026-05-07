import { describe, expect, it } from 'vitest';
import { deriveLastAction } from '../src/replay/selectors/deriveLastAction';
import type { Span } from '../src/types/agent';

const mk = (id: string, ts: number, action: Span['action'], extra: Partial<Span> = {}): Span => ({
  id,
  sessionId: 's',
  timestamp: ts,
  isSidechain: false,
  action,
  raw: {},
  ...extra,
});

describe('deriveLastAction', () => {
  it('returns null when there are no spans', () => {
    expect(deriveLastAction([])).toBeNull();
  });

  it('returns null when only invisible kinds exist', () => {
    const spans = [
      mk('a', 1, { kind: 'assistant_thinking', text: 'planning' }),
      mk('b', 2, { kind: 'unknown', reason: 'r', rawType: 't' }),
      mk('c', 3, {
        kind: 'tool_other',
        toolName: 'X',
        input: {},
        ok: true,
      }),
    ];
    expect(deriveLastAction(spans)).toBeNull();
  });

  it('skips meta user messages', () => {
    const spans = [
      mk('a', 1, { kind: 'user_message', text: 'real prompt', isMeta: false }),
      mk('b', 2, { kind: 'user_message', text: 'system noise', isMeta: true }),
    ];
    const r = deriveLastAction(spans);
    expect(r?.spanId).toBe('a');
  });

  it('skips sidechain spans', () => {
    const spans = [
      mk('a', 1, { kind: 'bash', command: 'ls', timedOut: false }),
      mk(
        'b',
        2,
        { kind: 'bash', command: 'rm', timedOut: false },
        { isSidechain: true },
      ),
    ];
    expect(deriveLastAction(spans)?.spanId).toBe('a');
  });

  it('picks the highest-timestamp visible span', () => {
    const spans = [
      mk('a', 100, { kind: 'bash', command: 'ls -la', timedOut: false }),
      mk('b', 50, { kind: 'file_edit', filePath: '/x.ts', replaceAll: false }),
      mk('c', 75, { kind: 'assistant_text', text: 'hi' }),
    ];
    const r = deriveLastAction(spans);
    expect(r?.spanId).toBe('a');
    expect(r?.kindLabel).toBe('BASH');
    expect(r?.summary).toBe('ls -la');
  });

  it('summarises bash by stripping leading $ and clipping to 60 chars', () => {
    const long = 'a'.repeat(120);
    const r = deriveLastAction([
      mk('a', 1, { kind: 'bash', command: `$ ${long}`, timedOut: false }),
    ]);
    expect(r?.summary.startsWith('a'.repeat(60))).toBe(true);
    expect(r?.summary.endsWith('…')).toBe(true);
  });

  it('summarises file_edit with left-ellipsised path', () => {
    const r = deriveLastAction([
      mk('a', 1, {
        kind: 'file_edit',
        filePath: '/very/deep/nested/path/to/some/source/file/in/repo.tsx',
        replaceAll: false,
      }),
    ]);
    expect(r?.summary.startsWith('…')).toBe(true);
    expect(r?.summary.endsWith('repo.tsx')).toBe(true);
  });

  it('summarises subagent_dispatch as agentType', () => {
    const r = deriveLastAction([
      mk('a', 1, {
        kind: 'subagent_dispatch',
        agentType: 'research-agent',
        prompt: 'go',
      }),
    ]);
    expect(r?.kind).toBe('subagent_dispatch');
    expect(r?.summary).toBe('research-agent');
  });

  it('summarises subagent_dispatch with empty agentType as "subagent"', () => {
    const r = deriveLastAction([
      mk('a', 1, { kind: 'subagent_dispatch', agentType: '', prompt: 'x' }),
    ]);
    expect(r?.summary).toBe('subagent');
  });

  it('summarises mcp_tool_call as <server>.<tool>', () => {
    const r = deriveLastAction([
      mk('a', 1, {
        kind: 'mcp_tool_call',
        server: 'linear',
        tool: 'create_issue',
        args: {},
        ok: true,
      }),
    ]);
    expect(r?.summary).toBe('linear.create_issue');
  });

  it('summarises web_fetch as host + first segment', () => {
    const r = deriveLastAction([
      mk('a', 1, {
        kind: 'web_fetch',
        url: 'https://docs.example.com/some/deep/path',
        ok: true,
      }),
    ]);
    expect(r?.summary).toBe('docs.example.com/some');
  });

  it('summarises todo_update with item count', () => {
    const r = deriveLastAction([
      mk('a', 1, {
        kind: 'todo_update',
        todos: [
          { content: 't1', status: 'pending' },
          { content: 't2', status: 'pending' },
          { content: 't3', status: 'completed' },
        ],
      }),
    ]);
    expect(r?.summary).toBe('3 items');
  });

  it('handles single-todo grammatical edge', () => {
    const r = deriveLastAction([
      mk('a', 1, {
        kind: 'todo_update',
        todos: [{ content: 't1', status: 'pending' }],
      }),
    ]);
    expect(r?.summary).toBe('1 item');
  });

  it('summarises subagent_return ok / failed', () => {
    const ok = deriveLastAction([
      mk('a', 1, { kind: 'subagent_return', parentSpanId: 'p', ok: true }),
    ]);
    expect(ok?.summary).toBe('ok');
    const bad = deriveLastAction([
      mk('a', 1, { kind: 'subagent_return', parentSpanId: 'p', ok: false }),
    ]);
    expect(bad?.summary).toBe('failed');
  });
});
