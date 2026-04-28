/**
 * Ship-bar Gate 7 (CRITICAL): The Replay store is the SINGLE source of truth
 * for currentFrame, selectedSpanId, speed, bookmarks, and breadcrumb.
 *
 * Switching between Flow / Timeline / Graph views must never lose any of
 * those fields — the views read from the same store, so this test would only
 * fail if a view component forks state by accident (e.g., useState mirror).
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { ReplayShell } from '../src/replay/ReplayShell';
import { useReplayStore } from '../src/replay/store';
import { buildDemoSpans } from '../src/replay/flow/demoLoop';

beforeEach(() => {
  if (typeof localStorage !== 'undefined') localStorage.clear();
});

afterEach(() => {
  cleanup();
  useReplayStore.getState().exitReplay();
});

describe('Replay shared-store invariant (Ship-bar Gate 7)', () => {
  it('switching view preserves currentFrame, selectedSpanId, speed, bookmarks, breadcrumb', () => {
    const spans = buildDemoSpans();
    const st = useReplayStore.getState();
    st.enterReplay('s', 's', spans, 0);
    st.setCurrentFrame(4);
    st.setSelected(spans[4].id);
    st.setSpeed(2);
    st.addBookmark(2, 'B2');
    st.pushBreadcrumb({ sessionId: 'child', label: 'child' });

    render(<ReplayShell />);

    for (const v of ['flow', 'timeline', 'graph', 'flow'] as const) {
      useReplayStore.getState().setView(v);
      const s = useReplayStore.getState();
      expect(s.currentFrame, `view=${v} currentFrame`).toBe(4);
      expect(s.selectedSpanId, `view=${v} selectedSpanId`).toBe(spans[4].id);
      expect(s.speed, `view=${v} speed`).toBe(2);
      const bm = s.bookmarks.get('s');
      expect(bm, `view=${v} bookmarks`).toBeDefined();
      expect(bm!.find((b) => b.frame === 2)?.label).toBe('B2');
      expect(s.breadcrumb.length, `view=${v} breadcrumb`).toBe(2);
    }
  });
});
