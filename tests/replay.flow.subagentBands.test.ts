import { describe, expect, it } from 'vitest';
import {
  hueShiftForBand,
  MAX_VISIBLE_DEPTH,
  computeDeeperChip,
} from '../src/replay/flow/subagentBands';

describe('subagent bands', () => {
  it('caps visible depth at 3', () => {
    expect(MAX_VISIBLE_DEPTH).toBe(3);
  });

  it('hue shift formula: +24° per depth, +12° per sibling, mod 360', () => {
    expect(hueShiftForBand(0, 0)).toBe(0);
    expect(hueShiftForBand(0, 1)).toBe(12);
    expect(hueShiftForBand(0, 2)).toBe(24);
    expect(hueShiftForBand(1, 0)).toBe(24);
    expect(hueShiftForBand(2, 0)).toBe(48);
    expect(hueShiftForBand(1, 2)).toBe(48);
    expect(hueShiftForBand(15, 0)).toBe(0); // 360 wrap
    expect(hueShiftForBand(16, 0)).toBe(24);
  });

  it('computeDeeperChip returns null for depth ≤ MAX_VISIBLE_DEPTH', () => {
    expect(computeDeeperChip(0)).toBeNull();
    expect(computeDeeperChip(2)).toBeNull();
    expect(computeDeeperChip(3)).toBeNull();
  });

  it('computeDeeperChip emits ↳ +N deeper for depth > MAX_VISIBLE_DEPTH', () => {
    expect(computeDeeperChip(4)).toEqual({ deeperBy: 1, label: '↳ +1 deeper' });
    expect(computeDeeperChip(7)).toEqual({ deeperBy: 4, label: '↳ +4 deeper' });
  });
});
