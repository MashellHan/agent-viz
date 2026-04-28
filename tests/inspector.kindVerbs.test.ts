/**
 * Per-kind verbs (AC16): actions row must never be empty for any of the 19
 * AgentAction kinds.
 */
import { describe, expect, it } from 'vitest';
import { kindVerbs } from '../src/inspector/kindVerbs';
import type { AgentAction, AgentActionKind } from '../src/types/agent';

const samples: Record<AgentActionKind, AgentAction> = {
  user_message: { kind: 'user_message', text: 'hi', isMeta: false },
  assistant_text: { kind: 'assistant_text', text: 'hi' },
  assistant_thinking: { kind: 'assistant_thinking', text: 'hmm' },
  file_read: { kind: 'file_read', filePath: '/x' },
  file_edit: { kind: 'file_edit', filePath: '/x', replaceAll: false },
  file_write: { kind: 'file_write', filePath: '/x' },
  bash: { kind: 'bash', command: 'ls', timedOut: false },
  grep: { kind: 'grep', pattern: 'foo' },
  glob: { kind: 'glob', pattern: '*.ts' },
  todo_update: { kind: 'todo_update', todos: [] },
  web_fetch: { kind: 'web_fetch', url: 'https://x', ok: true },
  web_search: { kind: 'web_search', query: 'q' },
  mcp_tool_call: { kind: 'mcp_tool_call', server: 's', tool: 't', args: {}, ok: true },
  skill_invoke: { kind: 'skill_invoke', skillName: 'sk', args: {} },
  subagent_dispatch: { kind: 'subagent_dispatch', agentType: 'pm', prompt: 'do' },
  subagent_return: { kind: 'subagent_return', parentSpanId: 'p', ok: true },
  hook_fired: { kind: 'hook_fired', hookEvent: 'PreToolUse', payload: {} },
  tool_other: { kind: 'tool_other', toolName: 'x', input: {}, ok: true },
  unknown: { kind: 'unknown', reason: 'mystery', rawType: 'foo' },
};

describe('kindVerbs', () => {
  it('returns at least one verb for every kind (AC16)', () => {
    for (const k of Object.keys(samples) as AgentActionKind[]) {
      const verbs = kindVerbs(samples[k]);
      expect(verbs.length, `kind ${k} must yield ≥1 verb`).toBeGreaterThanOrEqual(1);
    }
  });

  it('unknown kind ships Copy raw JSON', () => {
    const verbs = kindVerbs(samples.unknown);
    expect(verbs.some((v) => v.id === 'copy-raw')).toBe(true);
  });

  it('subagent_dispatch with no childSessionId disables open-child', () => {
    const verbs = kindVerbs(samples.subagent_dispatch);
    const open = verbs.find((v) => v.id === 'open-child');
    expect(open?.disabled).toBe(true);
  });
});
