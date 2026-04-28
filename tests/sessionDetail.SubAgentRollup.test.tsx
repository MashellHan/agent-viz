import { render, screen, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SubAgentRollup } from '../src/replay/SubAgentRollup';
import { useReplayStore } from '../src/replay/store';
import type { SubAgentDerived } from '../src/replay/selectors/deriveSubAgents';

const sa = (id: string, status: SubAgentDerived['status']): SubAgentDerived => ({
  id,
  title: id,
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

describe('SubAgentRollup', () => {
  beforeEach(reset);
  afterEach(reset);

  it('renders four bucket pills with counts', () => {
    render(
      <SubAgentRollup
        subAgents={[
          sa('a', 'active'),
          sa('b', 'active'),
          sa('c', 'done'),
          sa('d', 'failed'),
          sa('e', 'stuck'),
        ]}
      />,
    );
    expect(screen.getByTestId('rollup-active').textContent).toMatch(/2/);
    expect(screen.getByTestId('rollup-done').textContent).toMatch(/1/);
    expect(screen.getByTestId('rollup-failed').textContent).toMatch(/1/);
    expect(screen.getByTestId('rollup-stuck').textContent).toMatch(/1/);
  });

  it('clicking a pill sets the store filter', () => {
    render(<SubAgentRollup subAgents={[sa('a', 'stuck')]} />);
    fireEvent.click(screen.getByTestId('rollup-stuck'));
    expect(useReplayStore.getState().subAgentStatusFilter).toBe('stuck');
  });

  it('clicking the active pill toggles filter off', () => {
    useReplayStore.getState().setSubAgentStatusFilter('done');
    render(<SubAgentRollup subAgents={[sa('a', 'done')]} />);
    fireEvent.click(screen.getByTestId('rollup-done'));
    expect(useReplayStore.getState().subAgentStatusFilter).toBeNull();
  });

  it('shows total count on the right', () => {
    render(
      <SubAgentRollup subAgents={[sa('a', 'active'), sa('b', 'done'), sa('c', 'idle')]} />,
    );
    expect(screen.getByTestId('rollup-total').textContent).toMatch(/3/);
  });

  it('surfaces idle overflow chip when idle > 0', () => {
    render(<SubAgentRollup subAgents={[sa('a', 'idle')]} />);
    expect(screen.getByTestId('rollup-idle')).toBeInTheDocument();
  });

  it('hides idle overflow chip when idle is 0', () => {
    render(<SubAgentRollup subAgents={[sa('a', 'active')]} />);
    expect(screen.queryByTestId('rollup-idle')).toBeNull();
  });

  it('marks active pill with data-active when filter matches', () => {
    useReplayStore.getState().setSubAgentStatusFilter('failed');
    render(<SubAgentRollup subAgents={[sa('a', 'failed')]} />);
    expect(screen.getByTestId('rollup-failed').getAttribute('data-active')).toBe('true');
  });
});
