/**
 * Inspector store atom (flow-layout-redesign iter-1).
 *
 * Selection survives ⌘1 ↔ ⌘2 ↔ ⌘3 (per AC12). Inspector width / collapse
 * persist to localStorage. Auto-collapse at < 1100px must not mutate
 * `agent-viz.inspector.collapsed` — track `lastUserCollapsedState` separately.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useReplayStore } from '../src/replay/store';

function reset() {
  useReplayStore.setState({
    selection: null,
    inspectorWidth: 380,
    inspectorCollapsed: false,
    lastUserCollapsedState: false,
  });
}

beforeEach(() => {
  reset();
  if (typeof localStorage !== 'undefined') localStorage.clear();
});
afterEach(() => reset());

describe('selection atom', () => {
  it('defaults to null', () => {
    expect(useReplayStore.getState().selection).toBeNull();
  });

  it('setSelection accepts a span selection', () => {
    useReplayStore.getState().setSelection({ kind: 'span', sessionId: 's1', spanId: 'sp1' });
    expect(useReplayStore.getState().selection).toEqual({
      kind: 'span',
      sessionId: 's1',
      spanId: 'sp1',
    });
  });

  it('setSelection accepts a session selection', () => {
    useReplayStore.getState().setSelection({ kind: 'session', sessionId: 's1' });
    expect(useReplayStore.getState().selection?.kind).toBe('session');
  });

  it('clearing sets back to null', () => {
    useReplayStore.getState().setSelection({ kind: 'span', sessionId: 's1', spanId: 'sp1' });
    useReplayStore.getState().setSelection(null);
    expect(useReplayStore.getState().selection).toBeNull();
  });
});

describe('inspector width', () => {
  it('defaults to 380', () => {
    expect(useReplayStore.getState().inspectorWidth).toBe(380);
  });

  it('clamps to [320, 1100]', () => {
    useReplayStore.getState().setInspectorWidth(100);
    expect(useReplayStore.getState().inspectorWidth).toBe(320);
    useReplayStore.getState().setInspectorWidth(1500);
    expect(useReplayStore.getState().inspectorWidth).toBe(1100);
    useReplayStore.getState().setInspectorWidth(400);
    expect(useReplayStore.getState().inspectorWidth).toBe(400);
  });

  it('persists to localStorage', () => {
    useReplayStore.getState().setInspectorWidth(420);
    expect(localStorage.getItem('agent-viz.inspector.width')).toBe('420');
  });
});

describe('inspector collapse', () => {
  it('toggleInspector flips collapsed and tracks lastUserCollapsedState', () => {
    useReplayStore.getState().toggleInspector();
    expect(useReplayStore.getState().inspectorCollapsed).toBe(true);
    expect(useReplayStore.getState().lastUserCollapsedState).toBe(true);
    expect(localStorage.getItem('agent-viz.inspector.collapsed')).toBe('true');
    useReplayStore.getState().toggleInspector();
    expect(useReplayStore.getState().inspectorCollapsed).toBe(false);
    expect(useReplayStore.getState().lastUserCollapsedState).toBe(false);
  });

  it('autoCollapseInspector(true) collapses without mutating lastUserCollapsedState', () => {
    expect(useReplayStore.getState().lastUserCollapsedState).toBe(false);
    useReplayStore.getState().autoCollapseInspector(true);
    expect(useReplayStore.getState().inspectorCollapsed).toBe(true);
    expect(useReplayStore.getState().lastUserCollapsedState).toBe(false);
    // localStorage must not be touched by auto-collapse.
    expect(localStorage.getItem('agent-viz.inspector.collapsed')).toBeNull();
  });

  it('autoCollapseInspector(false) restores lastUserCollapsedState', () => {
    // user explicitly expanded.
    useReplayStore.setState({ lastUserCollapsedState: false });
    useReplayStore.getState().autoCollapseInspector(true);
    expect(useReplayStore.getState().inspectorCollapsed).toBe(true);
    useReplayStore.getState().autoCollapseInspector(false);
    expect(useReplayStore.getState().inspectorCollapsed).toBe(false);
  });
});
