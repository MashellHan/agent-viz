import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SpanRow } from '../src/components/SpanRow';
import type { AgentAction, Span } from '../src/types/agent';

function mkSpan(action: AgentAction, extra: Partial<Span> = {}): Span {
  return {
    id: 'span-1',
    sessionId: 's1',
    timestamp: 1745316000000,
    isSidechain: false,
    action,
    raw: {},
    ...extra,
  };
}

describe('SpanRow renders one row per AgentAction kind', () => {
  it('user_message — shows USER label and text', () => {
    render(<SpanRow span={mkSpan({ kind: 'user_message', text: 'hello world', isMeta: false })} />);
    expect(screen.getByText('USER')).toBeInTheDocument();
    expect(screen.getByText(/hello world/)).toBeInTheDocument();
  });

  it('user_message with isMeta — shows [meta] prefix', () => {
    render(<SpanRow span={mkSpan({ kind: 'user_message', text: 'x', isMeta: true })} />);
    expect(screen.getByText(/\[meta\]/)).toBeInTheDocument();
  });

  it('assistant_text — shows ASSISTANT label', () => {
    render(<SpanRow span={mkSpan({ kind: 'assistant_text', text: 'hi' })} />);
    expect(screen.getByText('ASSISTANT')).toBeInTheDocument();
  });

  it('assistant_thinking — shows THINKING and char count, NOT raw text by default', () => {
    render(
      <SpanRow span={mkSpan({ kind: 'assistant_thinking', text: 'a'.repeat(1240) })} />,
    );
    expect(screen.getByText('THINKING')).toBeInTheDocument();
    expect(screen.getByText(/Thinking… \(1,240 chars\)/)).toBeInTheDocument();
    expect(screen.queryByText('aaaaaaaaaa')).not.toBeInTheDocument();
  });

  it('file_read — shows path with offset/limit range', () => {
    render(
      <SpanRow
        span={mkSpan({ kind: 'file_read', filePath: '/a/b/file.rs', offset: 1, limit: 400 })}
      />,
    );
    expect(screen.getByText('READ')).toBeInTheDocument();
    expect(screen.getByText(/file\.rs/)).toBeInTheDocument();
    expect(screen.getByText(/1–401/)).toBeInTheDocument();
  });

  it('file_edit — shows EDIT and replace-all flag', () => {
    render(
      <SpanRow
        span={mkSpan({
          kind: 'file_edit',
          filePath: '/a/b.rs',
          oldString: 'foo',
          newString: 'bar',
          replaceAll: true,
        })}
      />,
    );
    expect(screen.getByText('EDIT')).toBeInTheDocument();
    expect(screen.getByText(/replace-all/)).toBeInTheDocument();
  });

  it('file_write — shows WRITE and byte count', () => {
    render(<SpanRow span={mkSpan({ kind: 'file_write', filePath: '/x', bytesWritten: 42 })} />);
    expect(screen.getByText('WRITE')).toBeInTheDocument();
    expect(screen.getByText(/42 B/)).toBeInTheDocument();
  });

  it('bash — shows BASH label and command', () => {
    render(
      <SpanRow span={mkSpan({ kind: 'bash', command: 'cargo test', timedOut: false })} />,
    );
    expect(screen.getByText('BASH')).toBeInTheDocument();
    expect(screen.getByText('cargo test')).toBeInTheDocument();
  });

  it('grep — shows pattern, path, match count', () => {
    render(
      <SpanRow
        span={mkSpan({ kind: 'grep', pattern: 'foo', path: '/src', matchCount: 47 })}
      />,
    );
    expect(screen.getByText('GREP')).toBeInTheDocument();
    expect(screen.getByText(/47 matches/)).toBeInTheDocument();
  });

  it('glob — shows pattern + count', () => {
    render(<SpanRow span={mkSpan({ kind: 'glob', pattern: '**/*.rs', matchCount: 238 })} />);
    expect(screen.getByText('GLOB')).toBeInTheDocument();
    expect(screen.getByText(/238 matches/)).toBeInTheDocument();
  });

  it('todo_update — shows count tally', () => {
    render(
      <SpanRow
        span={mkSpan({
          kind: 'todo_update',
          todos: [
            { content: 'a', status: 'completed' },
            { content: 'b', status: 'in_progress' },
            { content: 'c', status: 'pending' },
          ],
        })}
      />,
    );
    expect(screen.getByText('TODO')).toBeInTheDocument();
    expect(screen.getByText(/3 items/)).toBeInTheDocument();
  });

  it('web_fetch — shows URL and ✔', () => {
    render(<SpanRow span={mkSpan({ kind: 'web_fetch', url: 'https://x.test/y', ok: true })} />);
    expect(screen.getByText('FETCH')).toBeInTheDocument();
    expect(screen.getByText(/https:\/\/x\.test/)).toBeInTheDocument();
  });

  it('web_search — shows query and result count', () => {
    render(
      <SpanRow span={mkSpan({ kind: 'web_search', query: 'foo bar', resultCount: 10 })} />,
    );
    expect(screen.getByText('SEARCH')).toBeInTheDocument();
    expect(screen.getByText(/foo bar/)).toBeInTheDocument();
    expect(screen.getByText(/10 results/)).toBeInTheDocument();
  });

  it('mcp_tool_call — first-class MCP label, server·tool format', () => {
    render(
      <SpanRow
        span={mkSpan({
          kind: 'mcp_tool_call',
          server: 'linear',
          tool: 'createIssue',
          args: { x: 1 },
          ok: true,
        })}
      />,
    );
    expect(screen.getByText('MCP')).toBeInTheDocument();
    expect(screen.getByText(/linear · createIssue/)).toBeInTheDocument();
  });

  it('skill_invoke — first-class SKILL label and skill name', () => {
    render(
      <SpanRow
        span={mkSpan({ kind: 'skill_invoke', skillName: 'superpowers:tdd', args: {} })}
      />,
    );
    expect(screen.getByText('SKILL')).toBeInTheDocument();
    expect(screen.getByText('superpowers:tdd')).toBeInTheDocument();
  });

  it('subagent_dispatch — first-class SUBAGENT label, agentType + prompt preview', () => {
    render(
      <SpanRow
        span={mkSpan({ kind: 'subagent_dispatch', agentType: 'dev', prompt: 'do the thing' })}
      />,
    );
    expect(screen.getByText('SUBAGENT')).toBeInTheDocument();
    expect(screen.getByText(/dev/)).toBeInTheDocument();
    expect(screen.getByText(/do the thing/)).toBeInTheDocument();
  });

  it('subagent_return — RETURN label with ✔', () => {
    render(
      <SpanRow
        span={mkSpan({
          kind: 'subagent_return',
          parentSpanId: 'p',
          ok: true,
          resultPreview: 'done',
        })}
      />,
    );
    expect(screen.getByText('RETURN')).toBeInTheDocument();
    expect(screen.getByText(/done/)).toBeInTheDocument();
  });

  it('hook_fired — pink HOOK label and event name', () => {
    render(
      <SpanRow
        span={mkSpan({ kind: 'hook_fired', hookEvent: 'PostToolUse', payload: {} })}
      />,
    );
    expect(screen.getByText('HOOK')).toBeInTheDocument();
    expect(screen.getByText('PostToolUse')).toBeInTheDocument();
  });

  it('tool_other — gray TOOL catch-all label', () => {
    render(
      <SpanRow
        span={mkSpan({ kind: 'tool_other', toolName: 'CustomLinter', input: {}, ok: true })}
      />,
    );
    expect(screen.getByText('TOOL')).toBeInTheDocument();
    expect(screen.getByText(/CustomLinter/)).toBeInTheDocument();
  });

  it('unknown — UNKNOWN label and reason verbatim', () => {
    render(
      <SpanRow
        span={mkSpan({ kind: 'unknown', reason: 'unrecognized type "v3-msg"', rawType: 'v3-msg' })}
      />,
    );
    expect(screen.getByText('UNKNOWN')).toBeInTheDocument();
    expect(screen.getByText(/unrecognized type "v3-msg"/)).toBeInTheDocument();
  });

  it('sidechain spans get the orange left rule (sidechain class)', () => {
    const { container } = render(
      <SpanRow
        span={mkSpan(
          { kind: 'assistant_text', text: 'sub' },
          { isSidechain: true },
        )}
      />,
    );
    expect(container.querySelector('.span-row.sidechain')).not.toBeNull();
  });
});
