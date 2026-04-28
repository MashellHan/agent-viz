import { describe, expect, it } from 'vitest';
import {
  sortSpans,
  clampFrame,
  frameToSpan,
  frameToWallClock,
  wallClockToFrame,
  speedToFps,
  speedToTickMs,
  SPEED_PRESETS,
} from '../src/replay/frame';
import type { Span } from '../src/types/agent';

function span(id: string, ts: number, parentId?: string): Span {
  return {
    id,
    parentId,
    sessionId: 's',
    timestamp: ts,
    isSidechain: false,
    action: { kind: 'user_message', text: id, isMeta: false },
    raw: {},
  };
}

describe('frame model', () => {
  it('sortSpans orders by timestamp, then parentless first, then id', () => {
    const a = span('b', 100);
    const b = span('a', 100, 'p');
    const c = span('c', 50);
    const out = sortSpans([a, b, c]);
    expect(out.map((s) => s.id)).toEqual(['c', 'b', 'a']); // c first (older), then 'b' (no parent), then 'a' (has parent)
  });

  it('clampFrame clamps to [0, length-1]', () => {
    const fs = [span('a', 1), span('b', 2)];
    expect(clampFrame(fs, -3)).toBe(0);
    expect(clampFrame(fs, 99)).toBe(1);
    expect(clampFrame(fs, 1)).toBe(1);
    expect(clampFrame([], 5)).toBe(0);
  });

  it('frameToSpan and frameToWallClock', () => {
    const fs = sortSpans([span('a', 100), span('b', 200), span('c', 300)]);
    expect(frameToSpan(fs, 1)?.id).toBe('b');
    expect(frameToWallClock(fs, 2)).toBe(300);
    expect(frameToWallClock(fs, -10)).toBe(100);
  });

  it('wallClockToFrame returns latest frame ≤ ms (binary search)', () => {
    const fs = sortSpans([span('a', 100), span('b', 200), span('c', 300), span('d', 400)]);
    expect(wallClockToFrame(fs, 50)).toBe(0);
    expect(wallClockToFrame(fs, 100)).toBe(0);
    expect(wallClockToFrame(fs, 199)).toBe(0);
    expect(wallClockToFrame(fs, 200)).toBe(1);
    expect(wallClockToFrame(fs, 350)).toBe(2);
    expect(wallClockToFrame(fs, 9999)).toBe(3);
  });

  it('speed → fps and tickMs (1× = 8 fps)', () => {
    expect(speedToFps(1)).toBe(8);
    expect(speedToFps(0.5)).toBe(4);
    expect(speedToFps(8)).toBe(64);
    expect(speedToTickMs(1)).toBe(125);
    expect(speedToTickMs(8)).toBeCloseTo(15.625, 2);
  });

  it('iter-2 speed presets cover 0.25..8 (6 entries) and 0.25× = 2 fps', () => {
    expect(SPEED_PRESETS).toEqual([0.25, 0.5, 1, 2, 4, 8]);
    expect(speedToFps(0.25)).toBe(2);
  });
});
