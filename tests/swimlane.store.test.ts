/** Swimlane Zustand store — append/dedup, scrub freeze, filter toggles. */
import { describe, it, expect, beforeEach } from 'vitest';
import { useSwimlaneStore } from '../src/swimlane/store';
import type { Span } from '../src/types/agent';

function span(id: string, ts: number): Span {
  return {
    id,
    sessionId: 'sess',
    timestamp: ts,
    isSidechain: false,
    action: { kind: 'bash', command: 'x', timedOut: false },
    raw: {},
  };
}

beforeEach(() => {
  // reset
  useSwimlaneStore.setState({
    lanes: new Map(),
    scrubAt: 'live',
    liveEdgeMs: 1000,
    view: 'swimlane',
    density: 'default',
    focusedSessionId: null,
    selectedSpanId: null,
  });
});

describe('useSwimlaneStore', () => {
  it('setLaneSpans stores a sorted lane', () => {
    useSwimlaneStore.getState().setLaneSpans('a', [span('s2', 200), span('s1', 100)]);
    const lane = useSwimlaneStore.getState().lanes.get('a');
    expect(lane?.spans.map((s) => s.id)).toEqual(['s1', 's2']);
    expect(lane?.lastSeenTs).toBe(200);
  });

  it('appendLaneSpans dedups by id', () => {
    const s = useSwimlaneStore.getState();
    s.setLaneSpans('a', [span('s1', 100)]);
    s.appendLaneSpans('a', [span('s1', 100), span('s2', 200)]);
    expect(useSwimlaneStore.getState().lanes.get('a')?.spans.length).toBe(2);
  });

  it('tick advances liveEdgeMs only when sticky-live', () => {
    const s = useSwimlaneStore.getState();
    s.tick(5000);
    expect(useSwimlaneStore.getState().liveEdgeMs).toBe(5000);
    s.setScrubAt(2000);
    s.tick(9000); // should NOT advance — frozen at scrubAt
    expect(useSwimlaneStore.getState().liveEdgeMs).not.toBe(9000);
  });

  it('toggleFilterState flips set membership', () => {
    const s = useSwimlaneStore.getState();
    expect(useSwimlaneStore.getState().filter.states.has('live')).toBe(true);
    s.toggleFilterState('live');
    expect(useSwimlaneStore.getState().filter.states.has('live')).toBe(false);
    s.toggleFilterState('live');
    expect(useSwimlaneStore.getState().filter.states.has('live')).toBe(true);
  });

  it('setView swaps swimlane <-> list', () => {
    const s = useSwimlaneStore.getState();
    s.setView('list');
    expect(useSwimlaneStore.getState().view).toBe('list');
    s.setView('swimlane');
    expect(useSwimlaneStore.getState().view).toBe('swimlane');
  });
});
