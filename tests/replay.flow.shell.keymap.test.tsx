/**
 * Iter-2 keyboard remap regression:
 *   F = Flow, T = Timeline, G = Graph (discrete; no toggle).
 *   1..6 = SPEED_PRESETS[0..5]  (0.25, 0.5, 1, 2, 4, 8).
 *   0 = jump to frame 0 (restart).
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, cleanup } from '@testing-library/react';
import { ReplayShell } from '../src/replay/ReplayShell';
import { useReplayStore } from '../src/replay/store';
import { buildDemoSpans } from '../src/replay/flow/demoLoop';

beforeEach(() => {
  useReplayStore.getState().enterReplay('s', 's', buildDemoSpans(), 0);
  useReplayStore.getState().setView('flow');
});
afterEach(() => {
  cleanup();
  useReplayStore.getState().exitReplay();
});

describe('ReplayShell keyboard remap (iter-2)', () => {
  it('F selects flow view', () => {
    render(<ReplayShell />);
    useReplayStore.getState().setView('graph');
    fireEvent.keyDown(window, { key: 'f' });
    expect(useReplayStore.getState().view).toBe('flow');
  });

  it('T selects timeline view', () => {
    render(<ReplayShell />);
    fireEvent.keyDown(window, { key: 't' });
    expect(useReplayStore.getState().view).toBe('timeline');
  });

  it('G selects graph view', () => {
    render(<ReplayShell />);
    fireEvent.keyDown(window, { key: 'g' });
    expect(useReplayStore.getState().view).toBe('graph');
  });

  it('keys 1..6 set the six SPEED_PRESETS', () => {
    render(<ReplayShell />);
    const expected = [0.25, 0.5, 1, 2, 4, 8] as const;
    for (let i = 0; i < expected.length; i++) {
      fireEvent.keyDown(window, { key: String(i + 1) });
      expect(useReplayStore.getState().speed).toBe(expected[i]);
    }
  });

  it('0 restarts to frame 0', () => {
    useReplayStore.getState().setCurrentFrame(5);
    render(<ReplayShell />);
    fireEvent.keyDown(window, { key: '0' });
    expect(useReplayStore.getState().currentFrame).toBe(0);
  });
});
