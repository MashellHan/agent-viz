/**
 * Inspector resize handle — keyboard, dblclick reset, ARIA.
 */
import { describe, expect, it, beforeEach } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import { Inspector } from '../src/inspector/Inspector';
import { useReplayStore } from '../src/replay/store';
import type { Span } from '../src/types/agent';

const frames: Span[] = [
  { id: 'a', sessionId: 's', timestamp: 0, isSidechain: false, action: { kind: 'user_message', text: 'hi', isMeta: false }, raw: {} },
];

beforeEach(() => {
  useReplayStore.setState({
    activeSessionId: 's',
    sessions: new Map([['s', { sessionId: 's', frames }]]),
    currentFrame: 0,
    selection: null,
    inspectorWidth: 560,
    inspectorCollapsed: false,
    lastUserCollapsedState: false,
    breadcrumb: [{ sessionId: 's', label: 'agent-viz' }],
    autoFollow: false,
  });
});

describe('Inspector resize handle — ARIA & semantics', () => {
  it('handle has role=separator + valuemin/max/now', () => {
    const { getByTestId } = render(<Inspector mode="replay" />);
    const handle = getByTestId('inspector-resize');
    expect(handle.getAttribute('role')).toBe('separator');
    expect(handle.getAttribute('aria-orientation')).toBe('vertical');
    expect(handle.getAttribute('aria-valuemin')).toBe('320');
    expect(handle.getAttribute('aria-valuemax')).toBe('1600');
    expect(handle.getAttribute('aria-valuenow')).toBe('560');
    expect(handle.getAttribute('aria-label')).toBe('Resize inspector');
  });

  it('handle is focusable (tabIndex=0)', () => {
    const { getByTestId } = render(<Inspector mode="replay" />);
    expect(getByTestId('inspector-resize').getAttribute('tabindex')).toBe('0');
  });
});

describe('Inspector resize handle — keyboard', () => {
  it('ArrowLeft widens by 16 px', () => {
    const { getByTestId } = render(<Inspector mode="replay" />);
    fireEvent.keyDown(getByTestId('inspector-resize'), { key: 'ArrowLeft' });
    expect(useReplayStore.getState().inspectorWidth).toBe(576);
  });

  it('ArrowRight narrows by 16 px', () => {
    const { getByTestId } = render(<Inspector mode="replay" />);
    fireEvent.keyDown(getByTestId('inspector-resize'), { key: 'ArrowRight' });
    expect(useReplayStore.getState().inspectorWidth).toBe(544);
  });

  it('Shift+ArrowLeft widens by 64 px', () => {
    const { getByTestId } = render(<Inspector mode="replay" />);
    fireEvent.keyDown(getByTestId('inspector-resize'), { key: 'ArrowLeft', shiftKey: true });
    expect(useReplayStore.getState().inspectorWidth).toBe(624);
  });

  it('Home snaps to min (320)', () => {
    const { getByTestId } = render(<Inspector mode="replay" />);
    fireEvent.keyDown(getByTestId('inspector-resize'), { key: 'Home' });
    expect(useReplayStore.getState().inspectorWidth).toBe(320);
  });

  it('End snaps to max (1600)', () => {
    const { getByTestId } = render(<Inspector mode="replay" />);
    fireEvent.keyDown(getByTestId('inspector-resize'), { key: 'End' });
    expect(useReplayStore.getState().inspectorWidth).toBe(1600);
  });

  it('keys clamp at min when widening past 320 from min', () => {
    useReplayStore.getState().setInspectorWidth(320);
    const { getByTestId } = render(<Inspector mode="replay" />);
    fireEvent.keyDown(getByTestId('inspector-resize'), { key: 'ArrowRight' });
    expect(useReplayStore.getState().inspectorWidth).toBe(320);
  });
});

describe('Inspector resize handle — dblclick reset', () => {
  it('double-click resets to 560 default', () => {
    useReplayStore.getState().setInspectorWidth(820);
    const { getByTestId } = render(<Inspector mode="replay" />);
    fireEvent.doubleClick(getByTestId('inspector-resize'));
    expect(useReplayStore.getState().inspectorWidth).toBe(560);
  });
});

describe('Inspector store — new defaults & clamps', () => {
  it('setInspectorWidth clamps to new max=1600', () => {
    useReplayStore.getState().setInspectorWidth(2000);
    expect(useReplayStore.getState().inspectorWidth).toBe(1600);
  });

  it('setInspectorWidth clamps to min=320', () => {
    useReplayStore.getState().setInspectorWidth(100);
    expect(useReplayStore.getState().inspectorWidth).toBe(320);
  });
});
