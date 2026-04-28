import { describe, expect, it } from 'vitest';
import { computeWindowedLayout, MAX_CANVAS_HEIGHT_PX } from '../src/replay/flow/windowedPaint';

describe('computeWindowedLayout', () => {
  it('places the active node at activeY regardless of N', () => {
    const small = computeWindowedLayout({ total: 19, current: 9 });
    const big = computeWindowedLayout({ total: 11475, current: 9 });
    const huge = computeWindowedLayout({ total: 11475, current: 7000 });
    expect(small.yFor(small.current)).toBe(small.activeY);
    expect(big.yFor(big.current)).toBe(big.activeY);
    expect(huge.yFor(huge.current)).toBe(huge.activeY);
  });

  it('clamps the painted slice to [current - before, current + after]', () => {
    const r = computeWindowedLayout({ total: 11475, current: 5000, before: 30, after: 5 });
    expect(r.startIndex).toBe(4970);
    expect(r.endIndex).toBe(5005);
    expect(r.indices.length).toBe(36);
    expect(r.indices[0]).toBe(4970);
    expect(r.indices[r.indices.length - 1]).toBe(5005);
  });

  it('clamps the slice at the start of the session', () => {
    const r = computeWindowedLayout({ total: 11475, current: 0, before: 30, after: 5 });
    expect(r.startIndex).toBe(0);
    expect(r.endIndex).toBe(5);
    expect(r.indices.length).toBe(6);
  });

  it('clamps the slice at the end of the session', () => {
    const r = computeWindowedLayout({ total: 100, current: 99, before: 30, after: 5 });
    expect(r.startIndex).toBe(69);
    expect(r.endIndex).toBe(99);
    expect(r.indices.length).toBe(31);
  });

  it('returns an empty slice for total=0', () => {
    const r = computeWindowedLayout({ total: 0, current: 0 });
    expect(r.indices.length).toBe(0);
    expect(r.startIndex).toBe(0);
    expect(r.endIndex).toBe(-1);
  });

  it('reports a fixed canvas height that never exceeds MAX_CANVAS_HEIGHT_PX', () => {
    const tiny = computeWindowedLayout({ total: 5, current: 0, viewportHeight: 480 });
    const huge = computeWindowedLayout({ total: 11475, current: 5000, viewportHeight: 480 });
    expect(tiny.canvasHeight).toBeLessThanOrEqual(MAX_CANVAS_HEIGHT_PX);
    expect(huge.canvasHeight).toBeLessThanOrEqual(MAX_CANVAS_HEIGHT_PX);
    // Canvas height is independent of N.
    expect(tiny.canvasHeight).toBe(huge.canvasHeight);
  });

  it('yFor for the previous frame is one row above the active y', () => {
    const r = computeWindowedLayout({ total: 11475, current: 100, rowHeight: 64, activeY: 200 });
    expect(r.yFor(99)).toBe(200 - 64);
    expect(r.yFor(101)).toBe(200 + 64);
  });
});
