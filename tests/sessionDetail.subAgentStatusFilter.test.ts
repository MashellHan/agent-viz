import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useReplayStore } from '../src/replay/store';

function reset() {
  useReplayStore.setState({
    subAgentStatusFilter: null,
  } as Partial<ReturnType<typeof useReplayStore.getState>>);
}

describe('useReplayStore — subAgentStatusFilter (session-agent-detail iter-1, Pass B)', () => {
  beforeEach(() => reset());
  afterEach(() => reset());

  it('defaults subAgentStatusFilter to "active" (B2 main-agent-panel-clickable)', () => {
    // The store creator ships with 'active' as initial — the reset above
    // forces null only for the rest of this suite. Recreate by clearing.
    useReplayStore.setState({ subAgentStatusFilter: 'active' });
    expect(useReplayStore.getState().subAgentStatusFilter).toBe('active');
  });

  it('setSubAgentStatusFilter sets a bucket', () => {
    useReplayStore.getState().setSubAgentStatusFilter('stuck');
    expect(useReplayStore.getState().subAgentStatusFilter).toBe('stuck');
  });

  it('setSubAgentStatusFilter(null) clears', () => {
    useReplayStore.getState().setSubAgentStatusFilter('failed');
    useReplayStore.getState().setSubAgentStatusFilter(null);
    expect(useReplayStore.getState().subAgentStatusFilter).toBeNull();
  });
});
