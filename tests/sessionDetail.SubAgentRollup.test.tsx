import { render, screen, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SubAgentRollup } from '../src/replay/SubAgentRollup';
import { useReplayStore } from '../src/replay/store';
import type { SubAgentDerived } from '../src/replay/selectors/deriveSubAgents';

const sa = (id: string, status: SubAgentDerived['status']): SubAgentDerived => ({
  id,
  title: id,
  agentType: 'dev',
  ordinal: 1,
  taskDescription: '',
  status,
  lastActivityAt: 0,
  filesTouched: [],
  spans: [],
});

function reset() {
  useReplayStore.setState({ subAgentStatusFilter: 'active', selectedSessionId: null });
}

describe('SubAgentRollup — main-agent-panel-clickable B2 tablist', () => {
  beforeEach(reset);
  afterEach(reset);

  it('renders a role="tablist" with exactly 4 role="tab" buttons in order Active, All, Done, Failed', () => {
    render(<SubAgentRollup subAgents={[sa('a', 'active')]} />);
    const list = screen.getByRole('tablist');
    expect(list).toBeInTheDocument();
    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(4);
    expect(tabs[0]).toHaveAttribute('data-bucket', 'active');
    expect(tabs[1]).toHaveAttribute('data-bucket', 'all');
    expect(tabs[2]).toHaveAttribute('data-bucket', 'done');
    expect(tabs[3]).toHaveAttribute('data-bucket', 'failed');
  });

  it('Active tab is selected by default (filter=active)', () => {
    render(<SubAgentRollup subAgents={[sa('a', 'active'), sa('b', 'done')]} />);
    const active = screen.getByTestId('sub-agent-tab-active');
    expect(active).toHaveAttribute('aria-selected', 'true');
    expect(active.tabIndex).toBe(0);
    const done = screen.getByTestId('sub-agent-tab-done');
    expect(done).toHaveAttribute('aria-selected', 'false');
    expect(done.tabIndex).toBe(-1);
  });

  it('renders inline counts on each tab (label + space + number)', () => {
    render(
      <SubAgentRollup
        subAgents={[
          sa('a', 'active'),
          sa('b', 'active'),
          sa('c', 'done'),
          sa('d', 'failed'),
          sa('e', 'stuck'),
          sa('f', 'idle'),
        ]}
      />,
    );
    expect(screen.getByTestId('sub-agent-tab-active').textContent).toMatch(/Active.*2/);
    // All counts every sub-agent
    expect(screen.getByTestId('sub-agent-tab-all').textContent).toMatch(/All.*6/);
    expect(screen.getByTestId('sub-agent-tab-done').textContent).toMatch(/Done.*1/);
    // Failed = raw failed (1) + stuck (1) = 2
    expect(screen.getByTestId('sub-agent-tab-failed').textContent).toMatch(/Failed.*2/);
  });

  it('clicking the All tab sets the store filter to "all" (i.e. no status filter)', () => {
    render(<SubAgentRollup subAgents={[sa('a', 'active'), sa('b', 'done')]} />);
    fireEvent.click(screen.getByTestId('sub-agent-tab-all'));
    // 'all' is represented internally by the special bucket; in the store
    // we use null to mean "show all".
    expect(useReplayStore.getState().subAgentStatusFilter).toBeNull();
    expect(screen.getByTestId('sub-agent-tab-all')).toHaveAttribute('aria-selected', 'true');
  });

  it('clicking Failed sets filter to "failed" (which the card list filter must include stuck)', () => {
    render(<SubAgentRollup subAgents={[sa('a', 'stuck')]} />);
    fireEvent.click(screen.getByTestId('sub-agent-tab-failed'));
    expect(useReplayStore.getState().subAgentStatusFilter).toBe('failed');
  });

  it('disabled tab (count=0, not selected) gets aria-disabled and skips activation', () => {
    render(<SubAgentRollup subAgents={[sa('a', 'active')]} />);
    const done = screen.getByTestId('sub-agent-tab-done');
    expect(done).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(done);
    // Filter unchanged (still 'active')
    expect(useReplayStore.getState().subAgentStatusFilter).toBe('active');
  });

  it('Active tab is NEVER auto-disabled even when its count is 0', () => {
    render(<SubAgentRollup subAgents={[sa('a', 'done')]} />);
    const active = screen.getByTestId('sub-agent-tab-active');
    expect(active).toHaveAttribute('aria-disabled', 'false');
    expect(active).toHaveAttribute('aria-selected', 'true');
  });

  it('arrow-right moves roving focus to the next enabled tab without activating it', () => {
    render(
      <SubAgentRollup
        subAgents={[sa('a', 'active'), sa('b', 'done'), sa('c', 'failed')]}
      />,
    );
    const active = screen.getByTestId('sub-agent-tab-active');
    active.focus();
    fireEvent.keyDown(active, { key: 'ArrowRight' });
    // Selection should NOT change yet (manual activation).
    expect(useReplayStore.getState().subAgentStatusFilter).toBe('active');
    // The All tab should now own focus.
    expect(document.activeElement).toBe(screen.getByTestId('sub-agent-tab-all'));
  });

  it('Enter on a focused tab activates it', () => {
    render(<SubAgentRollup subAgents={[sa('a', 'failed')]} />);
    const failed = screen.getByTestId('sub-agent-tab-failed');
    failed.focus();
    fireEvent.keyDown(failed, { key: 'Enter' });
    expect(useReplayStore.getState().subAgentStatusFilter).toBe('failed');
  });

  it('does NOT render the legacy <RollupRecoveryNotice>', () => {
    useReplayStore.setState({ subAgentStatusFilter: 'done' });
    render(<SubAgentRollup subAgents={[sa('a', 'stuck')]} />);
    expect(screen.queryByTestId('rollup-empty-recovery')).toBeNull();
  });

  it('rollup-total still renders the unfiltered total on the right', () => {
    render(<SubAgentRollup subAgents={[sa('a', 'active'), sa('b', 'done')]} />);
    expect(screen.getByTestId('rollup-total').textContent).toMatch(/2/);
  });
});
