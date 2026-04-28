import { describe, expect, it } from 'vitest';
import { useReplayStore } from '../src/replay/store';

describe('replay store iter-2 view extension', () => {
  it("default view is 'flow'", () => {
    // Re-create store default by checking initial state shape; the create()
    // factory sets view: 'flow' on construction. Other tests reset state to
    // 'timeline' explicitly, so we sample raw state once on a fresh module
    // boundary by reading getState directly without resetting first.
    // Note: import order in vitest gives us a fresh-ish store per file.
    expect(useReplayStore.getState().view).toBe('flow');
  });

  it("setView('flow') is idempotent and accepts the new union value", () => {
    useReplayStore.getState().setView('flow');
    expect(useReplayStore.getState().view).toBe('flow');
    useReplayStore.getState().setView('timeline');
    expect(useReplayStore.getState().view).toBe('timeline');
    useReplayStore.getState().setView('graph');
    expect(useReplayStore.getState().view).toBe('graph');
    useReplayStore.getState().setView('flow');
    expect(useReplayStore.getState().view).toBe('flow');
  });
});
