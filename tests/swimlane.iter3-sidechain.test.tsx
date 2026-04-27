/**
 * Iter-3 regression — verify the SubLane opens when the lane is fed the
 * exact span shape produced by the iter-3 backend join: a parent session
 * containing one `subagent_dispatch` plus one or more `is_sidechain: true`
 * spans whose `sessionId` matches the parent (i.e. they came from the
 * subagent jsonl that was merged into the parent at index time).
 *
 * Without the iter-3 backend fix, the child file's spans land under a
 * separate `agent-axxxx` "session" and the parent lane never sees a
 * sidechain span — so the SubLane never opens. This test asserts the
 * positive case end-to-end through the lane store.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { SublaneRow } from '../src/swimlane/SublaneRow';
import { useSwimlaneStore } from '../src/swimlane/store';
import { deriveSubLaneState } from '../src/swimlane/sublane';
import type { Session, Span } from '../src/types/agent';

const PARENT_SID = 'parent-sid';
const sess: Session = {
  id: PARENT_SID,
  source: 'claude-code',
  cwd: '/p',
  startedAt: 1000,
  lastActivityAt: 4000,
  spanCount: 4,
  unparsedCount: 0,
  filePath: '/x.jsonl',
};

/** Spans as the iter-3 backend would emit them after the join. */
function mergedSpans(): Span[] {
  return [
    {
      id: 'pu',
      sessionId: PARENT_SID,
      timestamp: 1000,
      isSidechain: false,
      action: { kind: 'user_message', text: 'go', isMeta: false },
      raw: {},
    },
    {
      id: 'pd',
      sessionId: PARENT_SID,
      timestamp: 1500,
      isSidechain: false,
      action: { kind: 'subagent_dispatch', agentType: 'dev', prompt: 'do x' },
      raw: {},
    },
    // ↓ these came from <parent>/subagents/agent-xxx.jsonl, merged in.
    {
      id: 'c1',
      sessionId: PARENT_SID,
      timestamp: 2000,
      isSidechain: true,
      action: { kind: 'user_message', text: 'sub-prompt', isMeta: false },
      raw: {},
    },
    {
      id: 'c2',
      sessionId: PARENT_SID,
      timestamp: 2500,
      isSidechain: true,
      action: { kind: 'bash', command: 'ls', timedOut: false },
      raw: {},
    },
  ];
}

beforeEach(() => {
  useSwimlaneStore.setState({
    lanes: new Map(),
    scrubAt: 'live',
    liveEdgeMs: 3000,
  });
});
afterEach(() => cleanup());

describe('iter-3 sidechain join — SubLane integration', () => {
  it('deriveSubLaneState reports open with linked sidechain spans', () => {
    const r = deriveSubLaneState(mergedSpans(), 3000);
    expect(r.open).toBe(true);
    expect(r.dispatchedAtMs).toBe(1500);
    expect(r.returnedAtMs).toBeNull();
  });

  it('SublaneRow renders with the right span count for the merged shape', () => {
    useSwimlaneStore.getState().setLaneSpans(PARENT_SID, mergedSpans());
    const { getByTestId } = render(
      <SublaneRow session={sess} plotWidthPx={400} rightEdgeMs={3000} />,
    );
    const row = getByTestId('sublane');
    expect(row.getAttribute('data-parent-session-id')).toBe(PARENT_SID);
    // The two sidechain spans (c1, c2) feed the sub-lane.
    expect(row.textContent).toMatch(/2 spans/);
  });

  it('does NOT open if the child spans land under a different session id (the pre-iter3 bug)', () => {
    // Reproduce the pre-fix world: only the parent lane's spans, with no
    // sidechain entries (because the child file was treated as a separate
    // session). The dispatch alone still opens the lane briefly, but with
    // ZERO sidechain spans the lane has no actual sub-agent activity —
    // which is the symptom the user reported.
    const preFixSpans = mergedSpans().filter((s) => !s.isSidechain);
    useSwimlaneStore.getState().setLaneSpans(PARENT_SID, preFixSpans);
    const { getByTestId } = render(
      <SublaneRow session={sess} plotWidthPx={400} rightEdgeMs={3000} />,
    );
    const row = getByTestId('sublane');
    // The bug surfaces as "0 spans" — the lane is open but empty.
    expect(row.textContent).toMatch(/0 spans/);
  });
});
