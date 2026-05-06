/**
 * inspector-agent-conversation iter-2: AC14 fix.
 *
 * Pressing Escape while an agent is selected must clear the selection
 * (revert Inspector to <InspectorEmpty>). The cascade in ReplayShell
 * already handles search → drawer → breadcrumb pop; this adds an
 * agent-selection branch that wins when none of the above apply.
 *
 * Spec: docs/features/inspector-agent-conversation/00-spec.md AC14
 * QA bug: docs/features/inspector-agent-conversation/04-qa-report.md §1
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, cleanup } from '@testing-library/react';
import { ReplayShell } from '../src/replay/ReplayShell';
import { useReplayStore } from '../src/replay/store';
import { buildDemoSpans } from '../src/replay/flow/demoLoop';

beforeEach(() => {
  useReplayStore.getState().enterReplay('s', 's', buildDemoSpans(), 0);
  useReplayStore.getState().setView('flow');
  // Make sure the cascade falls through to the agent-selection branch:
  // no search overlay, no drawer, single-entry breadcrumb.
  useReplayStore.setState({
    searchOpen: false,
    drawerOpen: false,
    breadcrumb: [{ sessionId: 's', label: 'agent-viz' }],
  });
});
afterEach(() => {
  cleanup();
  useReplayStore.getState().exitReplay();
});

describe('ReplayShell — Esc clears agent selection (AC14)', () => {
  it('clears agent selection when Esc is pressed', () => {
    useReplayStore.getState().setSelection({ kind: 'agent', sessionId: 's', agentId: 'main' });
    expect(useReplayStore.getState().selection).not.toBeNull();
    render(<ReplayShell />);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(useReplayStore.getState().selection).toBeNull();
  });

  it('does not clear span selection on Esc (only agent kind clears via this branch)', () => {
    // Span selection is the existing InspectorBody surface; Esc on the page
    // shouldn't ambush span selection (no spec calls for it). Verify the
    // new branch is selection.kind === 'agent' specific.
    useReplayStore.getState().setSelection({ kind: 'span', sessionId: 's', spanId: 'x' });
    render(<ReplayShell />);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(useReplayStore.getState().selection).not.toBeNull();
  });

  it('cascade order: drawer close still wins over agent-clear', () => {
    useReplayStore.setState({ drawerOpen: true });
    useReplayStore.getState().setSelection({ kind: 'agent', sessionId: 's', agentId: 'main' });
    render(<ReplayShell />);
    fireEvent.keyDown(window, { key: 'Escape' });
    // Drawer-close branch ran (setSelected(null) in store clears selectedSpanId,
    // not Inspector `selection`); agent selection still present.
    expect(useReplayStore.getState().selection).not.toBeNull();
  });
});
