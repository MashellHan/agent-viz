import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { useReplayStore } from '../src/replay/store';

/**
 * Per-session filter reset.
 *
 * History:
 *  - replay-detail-redesign AC9 originally specified reset → null.
 *  - main-agent-panel-clickable B2 (AC15) flipped the reset target
 *    to 'active' (the new triage default).
 *
 * Tests below assert the AC15 behaviour. The companion
 * `tests/store.subAgentStatusFilter.test.ts` covers the same surface
 * with explicit fresh-load semantics.
 */
function reset() {
  useReplayStore.setState({
    selectedSessionId: null,
    subAgentStatusFilter: 'active',
  });
}

describe('store.setSelectedSessionId — main-agent-panel-clickable AC15 reset to active', () => {
  beforeEach(reset);
  afterEach(reset);

  it('resets subAgentStatusFilter to "active" when session changes', () => {
    useReplayStore.getState().setSelectedSessionId('sess-a');
    useReplayStore.getState().setSubAgentStatusFilter('stuck');
    expect(useReplayStore.getState().subAgentStatusFilter).toBe('stuck');

    useReplayStore.getState().setSelectedSessionId('sess-b');
    expect(useReplayStore.getState().selectedSessionId).toBe('sess-b');
    expect(useReplayStore.getState().subAgentStatusFilter).toBe('active');
  });

  it('resets the filter when transitioning from null → some session', () => {
    useReplayStore.getState().setSubAgentStatusFilter('failed');
    useReplayStore.getState().setSelectedSessionId('sess-x');
    expect(useReplayStore.getState().subAgentStatusFilter).toBe('active');
  });

  it('does NOT clobber the filter when the same id is re-set (no-op path)', () => {
    useReplayStore.getState().setSelectedSessionId('sess-a');
    useReplayStore.getState().setSubAgentStatusFilter('done');
    useReplayStore.getState().setSelectedSessionId('sess-a');
    expect(useReplayStore.getState().subAgentStatusFilter).toBe('done');
  });

  it('also resets to "active" when transitioning to null (sidebar deselect)', () => {
    useReplayStore.getState().setSelectedSessionId('sess-a');
    useReplayStore.getState().setSubAgentStatusFilter('done');
    useReplayStore.getState().setSelectedSessionId(null);
    expect(useReplayStore.getState().subAgentStatusFilter).toBe('active');
  });
});

