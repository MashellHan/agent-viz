/**
 * inspector-row-detail — tests for `formatRowPreview`.
 *
 * One case per kind, plus edge cases (empty fields, unrenderable JSON,
 * cwd stripping, tool_other priority key, value cap).
 *
 * Source of truth for the formatter contract: docs/features/inspector-row-detail/00-spec.md
 * and 02-design.md (Q-DESIGN-2 priority list, 200-char defensive cap).
 */
import { describe, expect, it } from 'vitest';
import type { Span, AgentAction } from '../src/types/agent';
import { formatRowPreview, VALUE_CAP } from '../src/inspector/selectors/formatRowPreview';

function mk(action: AgentAction, extras: Partial<Span> = {}): Span {
  return {
    id: 'sp',
    sessionId: 'sess',
    timestamp: 0,
    isSidechain: false,
    action,
    raw: {},
    ...extras,
  } as Span;
}

describe('formatRowPreview — bash', () => {
  it('AC1: returns full single-line command, mono kind=cmd', () => {
    const sp = mk({
      kind: 'bash',
      command: 'bun run typecheck && bun test',
      timedOut: false,
    });
    const r = formatRowPreview(sp);
    expect(r.text).toBe('bun run typecheck && bun test');
    expect(r.fullText).toBe('bun run typecheck && bun test');
    expect(r.kind).toBe('cmd');
  });

  it('AC2: falls back to description when command empty', () => {
    const sp = mk({
      kind: 'bash',
      command: '',
      description: 'type-check the build',
      timedOut: false,
    });
    expect(formatRowPreview(sp).text).toBe('type-check the build');
  });

  it('strips leading $ and uses first non-empty line', () => {
    const sp = mk({
      kind: 'bash',
      command: '$ ls -la\nsecond line',
      timedOut: false,
    });
    expect(formatRowPreview(sp).text).toBe('ls -la');
  });

  it('shows italic empty marker when command and description are empty', () => {
    const sp = mk({
      kind: 'bash',
      command: '',
      description: '',
      timedOut: false,
    });
    const r = formatRowPreview(sp);
    expect(r.text).toContain('empty bash call');
  });
});

describe('formatRowPreview — file_*', () => {
  it('AC3: file_edit strips cwd prefix', () => {
    const sp = mk({
      kind: 'file_edit',
      filePath: '/Users/x/workspace/agent-viz/src/replay/store.ts',
      replaceAll: false,
    });
    const r = formatRowPreview(sp, '/Users/x/workspace/agent-viz');
    expect(r.text).toBe('src/replay/store.ts');
    expect(r.fullText).toBe('/Users/x/workspace/agent-viz/src/replay/store.ts');
    expect(r.kind).toBe('path');
  });

  it('file_edit appends · replaceAll when set', () => {
    const sp = mk({
      kind: 'file_edit',
      filePath: '/p/x.ts',
      replaceAll: true,
    });
    expect(formatRowPreview(sp, '/p').text).toBe('x.ts · replaceAll');
  });

  it('AC4: file_read appends offset/limit', () => {
    const sp = mk({
      kind: 'file_read',
      filePath: '/Users/x/workspace/agent-viz/src/inspector/AgentConversationBody.tsx',
      offset: 100,
      limit: 50,
    });
    const r = formatRowPreview(sp, '/Users/x/workspace/agent-viz');
    expect(r.text).toBe(
      'src/inspector/AgentConversationBody.tsx · offset 100 · limit 50',
    );
  });

  it('file_write appends · N bytes when bytesWritten set', () => {
    const sp = mk({
      kind: 'file_write',
      filePath: '/p/x.ts',
      bytesWritten: 1234,
    });
    expect(formatRowPreview(sp, '/p').text).toBe('x.ts · 1234 bytes');
  });

  it('file path keeps absolute when outside workspace', () => {
    const sp = mk({
      kind: 'file_read',
      filePath: '/etc/hosts',
    });
    const r = formatRowPreview(sp, '/Users/x/workspace/agent-viz');
    expect(r.text).toBe('/etc/hosts');
  });

  it('long path is left-ellipsised', () => {
    const long =
      '/Users/x/workspace/agent-viz/' +
      'a/b/c/d/e/f/g/h/i/j/k/l/m/n/o/p/q/r/s/t/u/v/w/x/y/z/' +
      'aa/bb/cc/dd/ee/ff/gg/hh/ii/jj/kk/ll/mm/nn/file.ts';
    const sp = mk({ kind: 'file_read', filePath: long });
    const r = formatRowPreview(sp);
    expect(r.text.startsWith('…')).toBe(true);
    expect(r.text.endsWith('file.ts')).toBe(true);
  });

  it('shows (no path) marker when filePath empty', () => {
    const sp = mk({
      kind: 'file_read',
      filePath: '',
      offset: 5,
    });
    const r = formatRowPreview(sp);
    expect(r.text).toContain('no path');
  });
});

describe('formatRowPreview — subagent_dispatch', () => {
  it('AC5: empty agentType + prompt → prompt only, NEVER literal "subagent"', () => {
    const sp = mk({
      kind: 'subagent_dispatch',
      agentType: '',
      prompt: 'Refactor the inspector row formatter to be per-kind.',
    });
    const r = formatRowPreview(sp);
    expect(r.text).toBe(
      'Refactor the inspector row formatter to be per-kind.',
    );
    expect(r.text.toLowerCase()).not.toContain('subagent');
    expect(r.kind).toBe('prose');
  });

  it('AC6: agentType + prompt → "<type>: <prompt-clip-60>"', () => {
    const sp = mk({
      kind: 'subagent_dispatch',
      agentType: 'dev',
      prompt: 'Refactor the inspector row formatter to be per-kind.',
    });
    expect(formatRowPreview(sp).text).toBe(
      'dev: Refactor the inspector row formatter to be per-kind.',
    );
  });

  it('clips multi-paragraph prompt to single line', () => {
    const sp = mk({
      kind: 'subagent_dispatch',
      agentType: 'dev',
      prompt: 'line one\n\nline two\n\nline three with more chars to push past 60',
    });
    const r = formatRowPreview(sp);
    expect(r.text).not.toContain('\n');
    expect(r.text.startsWith('dev:')).toBe(true);
  });

  it('falls back to placeholder when both empty, never says "subagent"', () => {
    const sp = mk({
      kind: 'subagent_dispatch',
      agentType: '',
      prompt: '',
    });
    const r = formatRowPreview(sp);
    expect(r.text.toLowerCase()).not.toContain('subagent');
    expect(r.text).toContain('no agentType');
  });
});

describe('formatRowPreview — tool_other', () => {
  it('AC7: empty toolName + input.command → key:value, NEVER literal "tool"', () => {
    const sp = mk({
      kind: 'tool_other',
      toolName: '',
      input: { command: 'ls -la' },
      ok: true,
    });
    const r = formatRowPreview(sp);
    expect(r.kind).toBe('kv');
    expect(r.keyPrefix).toBe('command:');
    expect(r.text).toBe('"ls -la"');
    expect((r.keyPrefix! + r.text).toLowerCase()).not.toContain('tool');
  });

  it('AC8: toolName + input → "<toolName> · <json>"', () => {
    const sp = mk({
      kind: 'tool_other',
      toolName: 'WebSearch',
      input: { query: 'x' },
      ok: true,
    });
    const r = formatRowPreview(sp);
    expect(r.text).toBe('WebSearch · {"query":"x"}');
    expect(r.kind).toBe('cmd');
  });

  it('priority list: pattern wins over later keys', () => {
    const sp = mk({
      kind: 'tool_other',
      toolName: '',
      input: { foo: 'bar', pattern: 'TODO' },
      ok: true,
    });
    const r = formatRowPreview(sp);
    expect(r.keyPrefix).toBe('pattern:');
    expect(r.text).toBe('"TODO"');
  });

  it('skips object values, falls back to JSON.stringify when no priority hits', () => {
    const sp = mk({
      kind: 'tool_other',
      toolName: '',
      input: { params: { nested: true } },
      ok: true,
    });
    const r = formatRowPreview(sp);
    // priority list misses; first-key non-empty scalar misses (params is obj);
    // last resort JSON.stringify of input
    expect(r.text).toContain('"params"');
  });

  it('empty input renders italic placeholder', () => {
    const sp = mk({
      kind: 'tool_other',
      toolName: '',
      input: {},
      ok: true,
    });
    expect(formatRowPreview(sp).text).toContain('no input');
  });

  it('safe-stringifies circular input', () => {
    const cyc: Record<string, unknown> = { a: 1 };
    cyc.self = cyc;
    const sp = mk({
      kind: 'tool_other',
      toolName: 'Cyc',
      input: cyc,
      ok: true,
    });
    const r = formatRowPreview(sp);
    expect(r.text).toContain('Cyc');
    expect(r.text).toContain('<unrenderable>');
  });
});

describe('formatRowPreview — other kinds (AC9 coverage)', () => {
  it('grep with pattern + path', () => {
    const sp = mk({ kind: 'grep', pattern: 'TODO', path: 'src/' });
    expect(formatRowPreview(sp).text).toBe('TODO in src/');
  });

  it('glob with pattern only', () => {
    const sp = mk({ kind: 'glob', pattern: '**/*.ts' });
    expect(formatRowPreview(sp).text).toBe('**/*.ts');
  });

  it('mcp_tool_call with args', () => {
    const sp = mk({
      kind: 'mcp_tool_call',
      server: 'context7',
      tool: 'search',
      args: { q: 'react 19' },
      ok: true,
    });
    const r = formatRowPreview(sp);
    expect(r.text).toBe('context7.search · {"q":"react 19"}');
    expect(r.kind).toBe('cmd');
  });

  it('mcp_tool_call without args renders bare server.tool', () => {
    const sp = mk({
      kind: 'mcp_tool_call',
      server: 's',
      tool: 't',
      args: null,
      ok: true,
    });
    expect(formatRowPreview(sp).text).toBe('s.t');
  });

  it('mcp_tool_call appends · ERR when ok=false', () => {
    const sp = mk({
      kind: 'mcp_tool_call',
      server: 's',
      tool: 't',
      args: { x: 1 },
      ok: false,
    });
    expect(formatRowPreview(sp).text.endsWith('· ERR')).toBe(true);
  });

  it('skill_invoke with args', () => {
    const sp = mk({
      kind: 'skill_invoke',
      skillName: 'plan',
      args: { prompt: 'foo' },
    });
    const r = formatRowPreview(sp);
    expect(r.text).toContain('plan');
    expect(r.text).toContain('args');
  });

  it('web_fetch host + first segment', () => {
    const sp = mk({
      kind: 'web_fetch',
      url: 'https://github.com/foo/bar/baz',
      ok: true,
    });
    expect(formatRowPreview(sp).text).toBe('github.com/foo');
  });

  it('web_fetch malformed URL renders raw', () => {
    const sp = mk({ kind: 'web_fetch', url: 'not a url', ok: true });
    expect(formatRowPreview(sp).text).toBe('not a url');
  });

  it('web_search query, sans', () => {
    const sp = mk({ kind: 'web_search', query: 'react 19 hooks' });
    const r = formatRowPreview(sp);
    expect(r.text).toBe('react 19 hooks');
    expect(r.kind).toBe('prose');
  });

  it('subagent_return ok with resultPreview', () => {
    const sp = mk({
      kind: 'subagent_return',
      parentSpanId: 'p',
      ok: true,
      resultPreview: 'shipped 3 files',
    });
    expect(formatRowPreview(sp).text).toBe('returned ok · "shipped 3 files"');
  });

  it('subagent_return failed', () => {
    const sp = mk({
      kind: 'subagent_return',
      parentSpanId: 'p',
      ok: false,
    });
    expect(formatRowPreview(sp).text).toBe('returned failed');
  });

  it('todo_update with items', () => {
    const sp = mk({
      kind: 'todo_update',
      todos: [
        { content: 'Wire formatter', status: 'completed' },
        { content: 'Add tests', status: 'in_progress' },
        { content: 'Capture screenshots', status: 'pending' },
        { content: 'extra', status: 'pending' },
      ],
    });
    expect(formatRowPreview(sp).text).toBe(
      '4 items: Wire formatter, Add tests, +2 more',
    );
  });

  it('todo_update zero items', () => {
    const sp = mk({ kind: 'todo_update', todos: [] });
    expect(formatRowPreview(sp).text).toBe('0 items');
  });

  it('hook_fired with payload', () => {
    const sp = mk({
      kind: 'hook_fired',
      hookEvent: 'PostToolUse',
      payload: { tool: 'Edit' },
    });
    const r = formatRowPreview(sp);
    expect(r.text).toContain('PostToolUse');
    expect(r.text).toContain('"tool":"Edit"');
  });

  it('unknown rawType', () => {
    const sp = mk({ kind: 'unknown', rawType: 'weird_event', reason: '' });
    expect(formatRowPreview(sp).text).toBe('weird_event (unparsed)');
  });

  it('user_message returns prose preview', () => {
    const sp = mk({ kind: 'user_message', text: 'hi', isMeta: false });
    const r = formatRowPreview(sp);
    // user/assistant/thinking branches are not rendered via tool branch in
    // the Inspector, but the formatter must still produce something safe
    // for non-tool spans (used by dispatch-preview & defensive fallback).
    expect(r.text).toBeDefined();
  });
});

describe('formatRowPreview — value cap (Q-DEV-VALUE-CAP)', () => {
  it('caps text at VALUE_CAP, fullText preserves the un-capped string', () => {
    const long = 'a'.repeat(VALUE_CAP + 50);
    const sp = mk({
      kind: 'web_search',
      query: long,
    });
    const r = formatRowPreview(sp);
    expect(r.text.length).toBe(VALUE_CAP + 1); // VALUE_CAP chars + ellipsis
    expect(r.text.endsWith('…')).toBe(true);
    expect(r.fullText.length).toBeGreaterThan(VALUE_CAP);
  });
});
