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

  it('defaults subAgentStatusFilter to null', () => {
    expect(useReplayStore.getState().subAgentStatusFilter).toBeNull();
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
