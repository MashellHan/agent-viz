import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useReplayStore } from '../src/replay/store';

function reset() {
  useReplayStore.setState({
    activeSessionId: null,
    selectedSessionId: null,
    sessions: new Map(),
    currentFrame: 0,
    isPlaying: false,
    breadcrumb: [],
  });
}

describe('useReplayStore — selectedSessionId (session-agent-detail iter-1)', () => {
  beforeEach(() => reset());
  afterEach(() => reset());

  it('defaults selectedSessionId to null', () => {
    expect(useReplayStore.getState().selectedSessionId).toBeNull();
  });

  it('setSelectedSessionId updates the store', () => {
    useReplayStore.getState().setSelectedSessionId('sess-abc');
    expect(useReplayStore.getState().selectedSessionId).toBe('sess-abc');
  });

  it('setSelectedSessionId(null) clears selection', () => {
    useReplayStore.getState().setSelectedSessionId('sess-abc');
    useReplayStore.getState().setSelectedSessionId(null);
    expect(useReplayStore.getState().selectedSessionId).toBeNull();
  });

  it('setSelectedSessionId is idempotent for the same id', () => {
    useReplayStore.getState().setSelectedSessionId('sess-abc');
    const before = useReplayStore.getState().selectedSessionId;
    useReplayStore.getState().setSelectedSessionId('sess-abc');
    expect(useReplayStore.getState().selectedSessionId).toBe(before);
  });
});
