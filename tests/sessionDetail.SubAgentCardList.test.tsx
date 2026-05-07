import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SubAgentCardList } from '../src/replay/SubAgentCardList';
import { useReplayStore } from '../src/replay/store';
import type { SubAgentDerived } from '../src/replay/selectors/deriveSubAgents';

const mk = (i: number, status: SubAgentDerived['status'] = 'active'): SubAgentDerived => ({
  id: `d${i}`,
  title: `task ${i}`,
  agentType: 'dev',
  taskDescription: '',
  status,
  lastActivityAt: 0,
  filesTouched: [],
  spans: [],
});

function reset() {
  useReplayStore.setState({ subAgentStatusFilter: null });
}

describe('SubAgentCardList', () => {
  beforeEach(reset);
  afterEach(reset);

  it('renders all cards inline when count ≤ 8', () => {
    const list = Array.from({ length: 5 }, (_, i) => mk(i));
    render(<SubAgentCardList subAgents={list} now={0} />);
    expect(screen.getAllByTestId('sub-agent-card')).toHaveLength(5);
    expect(screen.queryByTestId('sub-agent-card-list-virtualized')).toBeNull();
  });

  it('switches to virtualized mode when count > 8', () => {
    const list = Array.from({ length: 12 }, (_, i) => mk(i));
    render(<SubAgentCardList subAgents={list} now={0} />);
    expect(screen.getByTestId('sub-agent-card-list-virtualized')).toBeInTheDocument();
    // jsdom's 600px viewport renders the visible window — at least one card
    expect(screen.getAllByTestId('sub-agent-card').length).toBeGreaterThan(0);
  });

  it('filters cards by store.subAgentStatusFilter', () => {
    const list: SubAgentDerived[] = [mk(1, 'active'), mk(2, 'stuck'), mk(3, 'active')];
    useReplayStore.getState().setSubAgentStatusFilter('stuck');
    render(<SubAgentCardList subAgents={list} now={0} />);
    const cards = screen.getAllByTestId('sub-agent-card');
    expect(cards).toHaveLength(1);
    expect(cards[0].getAttribute('data-status')).toBe('stuck');
  });

  it('renders empty-state copy when filter eliminates all cards', () => {
    const list = [mk(1, 'active')];
    useReplayStore.getState().setSubAgentStatusFilter('failed');
    render(<SubAgentCardList subAgents={list} now={0} />);
    expect(screen.getByTestId('sub-agent-card-list-empty')).toBeInTheDocument();
  });

  it('"failed" filter includes stuck-status cards (AC22 — Failed tab merges stuck)', () => {
    const list: SubAgentDerived[] = [
      mk(1, 'active'),
      mk(2, 'stuck'),
      mk(3, 'failed'),
      mk(4, 'done'),
    ];
    useReplayStore.getState().setSubAgentStatusFilter('failed');
    render(<SubAgentCardList subAgents={list} now={0} />);
    const cards = screen.getAllByTestId('sub-agent-card');
    expect(cards).toHaveLength(2);
    const statuses = cards.map((c) => c.getAttribute('data-status')).sort();
    expect(statuses).toEqual(['failed', 'stuck']);
  });

  it('per-tab empty-state copy: Active 0 → "No sub-agents are active right now…"', () => {
    const list = [mk(1, 'done')];
    useReplayStore.getState().setSubAgentStatusFilter('active');
    render(<SubAgentCardList subAgents={list} now={0} />);
    expect(screen.getByTestId('sub-agent-card-list-empty').textContent).toMatch(
      /No sub-agents are active right now/i,
    );
  });

  it('per-tab empty-state copy: Failed 0 → "No failures or stuck sub-agents."', () => {
    const list = [mk(1, 'active')];
    useReplayStore.getState().setSubAgentStatusFilter('failed');
    render(<SubAgentCardList subAgents={list} now={0} />);
    expect(screen.getByTestId('sub-agent-card-list-empty').textContent).toMatch(
      /No failures or stuck sub-agents/i,
    );
  });
});
