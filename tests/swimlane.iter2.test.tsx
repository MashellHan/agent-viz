/** SublaneRow + BurstPopover smoke tests. */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import { SublaneRow } from '../src/swimlane/SublaneRow';
import { BurstPopover } from '../src/swimlane/BurstPopover';
import { useSwimlaneStore } from '../src/swimlane/store';
import type { Session, Span, AgentAction } from '../src/types/agent';

function span(id: string, ts: number, action: AgentAction, isSidechain = false): Span {
  return { id, sessionId: 'sess', timestamp: ts, isSidechain, action, raw: {} };
}

const sess: Session = {
  id: 'sess', source: 'claude-code', cwd: '/x/y/proj', startedAt: 0,
  lastActivityAt: 1000, spanCount: 3, unparsedCount: 0, filePath: '/x.jsonl',
};
const dispatch: AgentAction = { kind: 'subagent_dispatch', agentType: 'general', prompt: 'go' };
const bash: AgentAction = { kind: 'bash', command: 'ls', timedOut: false };

beforeEach(() => {
  useSwimlaneStore.setState({
    lanes: new Map(),
    scrubAt: 'live',
    liveEdgeMs: 5000,
    selectedBurst: null,
    selectedSpanId: null,
  });
});
afterEach(() => cleanup());

describe('SublaneRow', () => {
  it('renders nothing when no dispatch', () => {
    useSwimlaneStore.getState().setLaneSpans('sess', [span('1', 100, bash)]);
    const { container } = render(
      <SublaneRow session={sess} plotWidthPx={400} rightEdgeMs={5000} />,
    );
    expect(container.querySelector('[data-testid="sublane"]')).toBeNull();
  });

  it('renders the row when dispatch is open with sidechain spans', () => {
    useSwimlaneStore.getState().setLaneSpans('sess', [
      span('d', 1000, dispatch),
      span('s1', 1500, bash, true),
      span('s2', 2000, bash, true),
    ]);
    const { getByTestId } = render(
      <SublaneRow session={sess} plotWidthPx={400} rightEdgeMs={3000} />,
    );
    const row = getByTestId('sublane');
    expect(row.getAttribute('data-parent-session-id')).toBe('sess');
    expect(row.textContent).toMatch(/2 spans/);
  });
});

describe('BurstPopover', () => {
  it('shows nothing when no burst selected', () => {
    const { container } = render(<BurstPopover spansById={new Map()} />);
    expect(container.querySelector('[data-testid="burst-popover"]')).toBeNull();
  });

  it('shows kind rows when burst selected', () => {
    const map = new Map<string, Span>();
    map.set('a', span('a', 0, bash));
    map.set('b', span('b', 1, bash));
    useSwimlaneStore.setState({
      selectedBurst: { sessionId: 'sess', spanIds: ['a', 'b'], anchorX: 100, anchorY: 50 },
    });
    const { getByTestId } = render(<BurstPopover spansById={map} />);
    const pop = getByTestId('burst-popover');
    expect(pop.textContent).toMatch(/burst · 2 spans/);
    expect(pop.textContent).toMatch(/bash/);
  });

  it('clicking a row closes popover and selects span', () => {
    const map = new Map<string, Span>();
    map.set('a', span('a', 0, bash));
    useSwimlaneStore.setState({
      selectedBurst: { sessionId: 'sess', spanIds: ['a'], anchorX: 0, anchorY: 0 },
    });
    const { container } = render(<BurstPopover spansById={map} />);
    const row = container.querySelector('.burst-popover-row') as HTMLButtonElement;
    fireEvent.click(row);
    expect(useSwimlaneStore.getState().selectedBurst).toBeNull();
    expect(useSwimlaneStore.getState().selectedSpanId).toBe('a');
  });
});
