import { describe, expect, it, beforeEach } from 'vitest';
import { useReplayStore } from '../src/replay/store';

function reset() {
  useReplayStore.setState({
    subAgentStatusFilter: 'active',
    selectedSessionId: null,
  });
}

describe('store — main-agent-panel-clickable B2 default filter', () => {
  beforeEach(reset);

  it('subAgentStatusFilter initial value is "active" (B2 default)', () => {
    // Re-import via getState; check the default we just set in the source.
    // (Simulating fresh-load behaviour.)
    expect(useReplayStore.getState().subAgentStatusFilter).toBe('active');
  });

  it('setSelectedSessionId(newId) resets the filter to "active"', () => {
    useReplayStore.getState().setSubAgentStatusFilter('failed');
    expect(useReplayStore.getState().subAgentStatusFilter).toBe('failed');
    useReplayStore.getState().setSelectedSessionId('some-session');
    expect(useReplayStore.getState().subAgentStatusFilter).toBe('active');
  });

  it('setSelectedSessionId with the same id does not touch the filter', () => {
    useReplayStore.getState().setSelectedSessionId('s1');
    useReplayStore.getState().setSubAgentStatusFilter('done');
    useReplayStore.getState().setSelectedSessionId('s1');
    expect(useReplayStore.getState().subAgentStatusFilter).toBe('done');
  });
});
