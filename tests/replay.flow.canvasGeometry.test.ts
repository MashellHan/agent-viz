/**
 * Pure-helper tests for the Flow canvas visual fixes (AC21, AC23, AC24).
 */
import { describe, expect, it } from 'vitest';
import {
  computeNodeX,
  computeOverflow,
  shouldShowOrdinalRuler,
} from '../src/replay/flow/canvasGeometry';
import { LANE_X_FRACTIONS, LANE_WIDTHS } from '../src/replay/flow/lanes';

describe('computeNodeX (AC21 — no clip at left edge)', () => {
  it('user lane (narrowest) — node fits inside the lane band', () => {
    const width = 800;
    const nodeWidth = 140;
    const x = computeNodeX({ lane: 'user', width, nodeWidth });
    const laneLeft = (LANE_X_FRACTIONS.user - LANE_WIDTHS.user / 2) * width;
    expect(x).toBeGreaterThanOrEqual(laneLeft + 8);
    expect(x + nodeWidth).toBeLessThanOrEqual(width);
  });

  it('user lane wide enough — node never clips at canvas left edge (x ≥ 0)', () => {
    const x = computeNodeX({ lane: 'user', width: 800, nodeWidth: 200 });
    expect(x).toBeGreaterThanOrEqual(0);
  });

  it('main lane (wider) — node centers near the lane center when it fits', () => {
    const width = 1000;
    const nodeWidth = 140;
    const x = computeNodeX({ lane: 'main', width, nodeWidth });
    const laneCenter = LANE_X_FRACTIONS.main * width;
    expect(x + nodeWidth / 2).toBeCloseTo(laneCenter, -1);
  });

  it('node wider than lane → anchored at lane-left + padding (graceful degrade)', () => {
    const width = 600;
    const nodeWidth = 300; // wider than the user lane (~108px)
    const x = computeNodeX({ lane: 'user', width, nodeWidth });
    const laneLeft = (LANE_X_FRACTIONS.user - LANE_WIDTHS.user / 2) * width;
    expect(x).toBe(laneLeft + 8);
  });
});

describe('computeOverflow (AC24)', () => {
  it('returns 0/0 for empty total', () => {
    expect(computeOverflow({ total: 0, startIndex: 0, endIndex: -1 })).toEqual({
      above: 0,
      below: 0,
    });
  });

  it('counts above (startIndex) and below (total - 1 - endIndex)', () => {
    expect(computeOverflow({ total: 1609, startIndex: 30, endIndex: 60 })).toEqual({
      above: 30,
      below: 1548,
    });
  });

  it('zero overflow when window covers everything', () => {
    expect(computeOverflow({ total: 5, startIndex: 0, endIndex: 4 })).toEqual({
      above: 0,
      below: 0,
    });
  });
});

describe('shouldShowOrdinalRuler (AC23)', () => {
  it('false for empty', () => {
    expect(shouldShowOrdinalRuler(0)).toBe(false);
  });
  it('true for 1..5', () => {
    for (const n of [1, 2, 3, 4, 5]) expect(shouldShowOrdinalRuler(n)).toBe(true);
  });
  it('false for 6+', () => {
    for (const n of [6, 12, 200]) expect(shouldShowOrdinalRuler(n)).toBe(false);
  });
});
