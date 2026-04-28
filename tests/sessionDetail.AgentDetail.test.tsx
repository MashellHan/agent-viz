import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AgentDetail } from '../src/replay/AgentDetail';
import { useReplayStore } from '../src/replay/store';
import type { Session } from '../src/types/agent';

function mk(o: Partial<Session> = {}): Session {
  return {
    id: 'sess-a',
    source: 'claude-code',
    cwd: '/Users/me/code/myapp',
    gitBranch: 'main',
    startedAt: 1,
    lastActivityAt: Date.now() - 5_000,
    spanCount: 0,
    unparsedCount: 0,
    filePath: '/tmp/x.jsonl',
    ...o,
  };
}

function reset() {
  useReplayStore.setState({
    selectedSessionId: null,
    activeSessionId: null,
    sessions: new Map(),
    currentFrame: 0,
    isPlaying: false,
    breadcrumb: [],
  });
}

describe('AgentDetail (session-agent-detail iter-1, Pass A)', () => {
  beforeEach(() => reset());
  afterEach(() => reset());

  it('renders nothing when no session is selected', () => {
    const { container } = render(
      <AgentDetail sessions={[mk()]} spansBySession={new Map()} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders SessionHeader + MainAgentStrip + SubAgentRollup when a session is selected', () => {
    useReplayStore.getState().setSelectedSessionId('sess-a');
    render(<AgentDetail sessions={[mk()]} spansBySession={new Map()} />);
    expect(screen.getByTestId('session-header')).toBeInTheDocument();
    expect(screen.getByTestId('main-agent-strip')).toBeInTheDocument();
    expect(screen.getByTestId('sub-agent-rollup')).toBeInTheDocument();
  });

  it('renders nothing when selectedSessionId points at a session not in the list', () => {
    useReplayStore.getState().setSelectedSessionId('does-not-exist');
    const { container } = render(
      <AgentDetail sessions={[mk()]} spansBySession={new Map()} />,
    );
    expect(container.firstChild).toBeNull();
  });
});
