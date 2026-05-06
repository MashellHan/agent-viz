/**
 * Inspector — agent-selection routing.
 *
 *  - D1: when selection.kind === 'agent', the Inspector must NOT fall back
 *    to currentFrame (the InspectorBody / span view). It must render the
 *    AgentConversationBody (with no inner badge — the dedicated header
 *    handles identity).
 *  - The dedicated agent header shows MAIN/SUB badge + label + turn-count
 *    chip + collapse button, replacing the generic "Inspector" header.
 *  - Both Flow and Replay modes route to AgentConversationBody when an
 *    agent is selected (legacy liveBodyFor branch retired, per spec B3).
 */
import { describe, expect, it, beforeEach, vi } from 'vitest';
import { render, act } from '@testing-library/react';
import type { Span } from '../src/types/agent';

vi.mock('../src/ipc/sessions', () => ({
  getSessionSpans: vi.fn(async () => []),
  onSessionUpdated: vi.fn(async () => () => {}),
}));

import { Inspector } from '../src/inspector/Inspector';
import { useReplayStore } from '../src/replay/store';

const frames: Span[] = [
  { id: 'a', sessionId: 's', timestamp: 0, isSidechain: false, action: { kind: 'user_message', text: 'hi', isMeta: false }, raw: {} },
  { id: 'b', sessionId: 's', timestamp: 1000, isSidechain: false, action: { kind: 'assistant_text', text: 'ok', isMeta: false }, raw: {} },
];

beforeEach(() => {
  useReplayStore.setState({
    activeSessionId: 's',
    sessions: new Map([['s', { sessionId: 's', frames }]]),
    currentFrame: 1,
    selection: null,
    inspectorWidth: 560,
    inspectorCollapsed: false,
    lastUserCollapsedState: false,
    breadcrumb: [{ sessionId: 's', label: 'agent-viz' }],
    autoFollow: true,
  });
});

async function flush() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
}

describe('Inspector — agent selection bypasses span fallback (D1)', () => {
  it('Replay mode: agent selection renders agent conversation, NOT InspectorBody', async () => {
    useReplayStore.setState({
      selection: { kind: 'agent', sessionId: 's', agentId: 'main' },
    });
    const { queryByTestId } = render(<Inspector mode="replay" />);
    await flush();
    expect(queryByTestId('agent-conversation')).not.toBeNull();
    expect(queryByTestId('step-identity-card')).toBeNull();
  });

  it('Flow mode: agent selection routes to AgentConversationBody (legacy live body retired)', async () => {
    useReplayStore.setState({
      selection: { kind: 'agent', sessionId: 's', agentId: 'main' },
    });
    const { queryByTestId } = render(<Inspector mode="flow" />);
    await flush();
    expect(queryByTestId('agent-conversation')).not.toBeNull();
  });

  it('agent selection persists through autoFollow tick (does not snap to span)', async () => {
    useReplayStore.setState({
      selection: { kind: 'agent', sessionId: 's', agentId: 'main' },
      autoFollow: true,
      currentFrame: 1,
    });
    const { queryByTestId } = render(<Inspector mode="replay" />);
    await flush();
    expect(queryByTestId('agent-conversation')).not.toBeNull();
    expect(queryByTestId('step-identity-card')).toBeNull();
  });
});

describe('Inspector — dedicated agent header', () => {
  it('renders the dedicated agent header in place of the generic "Inspector" title', async () => {
    useReplayStore.setState({
      selection: { kind: 'agent', sessionId: 's', agentId: 'main' },
    });
    const { queryByTestId } = render(<Inspector mode="replay" />);
    await flush();
    expect(queryByTestId('inspector-agent-header')).not.toBeNull();
    // Generic "Inspector" title is hidden when agent header takes over.
    expect(queryByTestId('inspector-title')).toBeNull();
  });

  it('header shows MAIN AGENT badge for agentId="main"', async () => {
    useReplayStore.setState({
      selection: { kind: 'agent', sessionId: 's', agentId: 'main' },
    });
    const { getByTestId } = render(<Inspector mode="replay" />);
    await flush();
    expect(getByTestId('inspector-agent-badge').textContent).toBe('MAIN AGENT');
  });

  it('header shows the turn-count chip', async () => {
    useReplayStore.setState({
      selection: { kind: 'agent', sessionId: 's', agentId: 'main' },
    });
    const { getByTestId } = render(<Inspector mode="replay" />);
    await flush();
    const chip = getByTestId('inspector-agent-count');
    expect(chip.textContent).toMatch(/\d+ turns?/);
  });

  it('header still has the collapse button', async () => {
    useReplayStore.setState({
      selection: { kind: 'agent', sessionId: 's', agentId: 'main' },
    });
    const { getByTestId } = render(<Inspector mode="replay" />);
    await flush();
    expect(getByTestId('inspector-collapse')).toBeDefined();
  });
});

describe('Inspector — span selection still works (regression B4)', () => {
  it('span selection renders InspectorBody with identity card', async () => {
    useReplayStore.setState({
      selection: { kind: 'span', sessionId: 's', spanId: 'b' },
    });
    const { getByTestId, queryByTestId } = render(<Inspector mode="replay" />);
    await flush();
    expect(getByTestId('step-identity-card')).toBeDefined();
    expect(queryByTestId('agent-conversation')).toBeNull();
    expect(queryByTestId('inspector-agent-header')).toBeNull();
  });
});
