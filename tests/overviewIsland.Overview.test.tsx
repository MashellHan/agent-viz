import { describe, expect, it, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Overview } from '../src/replay/Overview';
import { useReplayStore } from '../src/replay/store';
import type { Session, Span } from '../src/types/agent';

const NOW = 1_700_000_000_000;

function mkSession(o: Partial<Session> = {}): Session {
  return {
    id: 'sess-A',
    source: 'claude-code',
    cwd: '/x/y/proj',
    startedAt: NOW - 100_000,
    lastActivityAt: NOW - 1_000,
    spanCount: 0,
    unparsedCount: 0,
    filePath: '/tmp/p.jsonl',
    ...o,
  };
}

function dispatch(id: string, ts: number, childSessionId?: string): Span {
  return {
    id,
    sessionId: 'sess-A',
    timestamp: ts,
    isSidechain: false,
    action: { kind: 'subagent_dispatch', agentType: 'dev', prompt: 'x', childSessionId },
    raw: {},
  };
}

describe('Overview — page shell', () => {
  beforeEach(() => {
    useReplayStore.setState({ selectedSessionId: null });
  });

  it('renders empty state when no session is selected', () => {
    render(<Overview sessions={[]} spansBySession={new Map()} />);
    expect(screen.getByTestId('overview-empty-state')).toBeInTheDocument();
  });

  it('renders the Pass-A placeholder when a session is selected', () => {
    useReplayStore.setState({ selectedSessionId: 'sess-A' });
    render(
      <Overview sessions={[mkSession()]} spansBySession={new Map([['sess-A', []]])} now={NOW} />,
    );
    expect(screen.getByTestId('agent-island-placeholder')).toBeInTheDocument();
  });

  it('placeholder exposes the derived morph state via data-state', () => {
    useReplayStore.setState({ selectedSessionId: 'sess-A' });
    const spans = [
      dispatch('d1', NOW - 5000, 'c1'),
      dispatch('d2', NOW - 4000, 'c2'),
    ];
    render(
      <Overview
        sessions={[mkSession()]}
        spansBySession={new Map([['sess-A', spans]])}
        now={NOW}
      />,
    );
    const placeholder = screen.getByTestId('agent-island-placeholder');
    expect(placeholder.getAttribute('data-state')).toBe('constellation');
  });

  it('falls back to empty-state when selected session is unknown to the sessions list', () => {
    useReplayStore.setState({ selectedSessionId: 'gone' });
    render(<Overview sessions={[]} spansBySession={new Map()} now={NOW} />);
    expect(screen.getByTestId('overview-empty-state')).toBeInTheDocument();
  });
});
