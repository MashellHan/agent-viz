/**
 * inspector-agent-conversation iter-3: AC14 fix port.
 *
 * QA iter-2 caught that the iter-2 fix landed in ReplayShell, but the actual
 * user path (centerMode='replay' + a selected session) mounts <AgentDetail>,
 * not <ReplayShell>. The Esc-clears-agent-selection cascade must also fire
 * from AgentDetail's own keydown handler.
 *
 * Spec: docs/features/inspector-agent-conversation/00-spec.md AC14
 * QA bug: docs/features/inspector-agent-conversation/04-qa-report.md "Iteration 2 Re-verification"
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, cleanup } from '@testing-library/react';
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
    subAgentStatusFilter: null,
    selection: null,
  });
}

describe('AgentDetail — Esc clears agent selection (AC14 iter-3)', () => {
  beforeEach(() => reset());
  afterEach(() => {
    cleanup();
    reset();
  });

  it('clears agent selection when Esc is pressed (cascade falls through filter+selectedId)', () => {
    useReplayStore.getState().setSelectedSessionId('sess-a');
    // main-agent-panel-clickable AC15: setSelectedSessionId resets the
    // filter to 'active'. Force back to null so this test exercises the
    // agent-clear branch (cascade falls through filter → selection).
    useReplayStore.setState({ subAgentStatusFilter: null });
    useReplayStore
      .getState()
      .setSelection({ kind: 'agent', sessionId: 'sess-a', agentId: 'main' });
    render(<AgentDetail sessions={[mk()]} spansBySession={new Map()} />);
    expect(useReplayStore.getState().selection).not.toBeNull();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(useReplayStore.getState().selection).toBeNull();
    // selectedSessionId should remain — agent-clear branch must win over
    // the selectedId-clear branch when a selection is present.
    expect(useReplayStore.getState().selectedSessionId).toBe('sess-a');
  });

  it('does not clear span selection on Esc (only agent kind clears)', () => {
    useReplayStore.getState().setSelectedSessionId('sess-a');
    useReplayStore.setState({ subAgentStatusFilter: null });
    useReplayStore
      .getState()
      .setSelection({ kind: 'span', sessionId: 'sess-a', spanId: 'x' });
    render(<AgentDetail sessions={[mk()]} spansBySession={new Map()} />);
    fireEvent.keyDown(window, { key: 'Escape' });
    // Span selection untouched; the cascade falls through to selectedId clear.
    expect(useReplayStore.getState().selection).not.toBeNull();
    expect(useReplayStore.getState().selectedSessionId).toBeNull();
  });

  it('cascade order: status filter still wins over agent-clear', () => {
    useReplayStore.getState().setSelectedSessionId('sess-a');
    useReplayStore.getState().setSubAgentStatusFilter('active');
    useReplayStore
      .getState()
      .setSelection({ kind: 'agent', sessionId: 'sess-a', agentId: 'main' });
    render(<AgentDetail sessions={[mk()]} spansBySession={new Map()} />);
    fireEvent.keyDown(window, { key: 'Escape' });
    // Filter cleared first; agent selection still present.
    expect(useReplayStore.getState().subAgentStatusFilter).toBeNull();
    expect(useReplayStore.getState().selection).not.toBeNull();
  });
});
