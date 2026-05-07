/**
 * Unit tests for computeInspectorDefault — the proportional first-paint
 * default formula introduced by `window-default-fullscreen` iter-1.
 *
 * Spec (02-design.md, Q-DESIGN-2):
 *   computeInspectorDefault(viewportWidth) = clamp(560, 0.42 * viewportWidth, 1100)
 *
 * Numbers below are taken verbatim from the design doc's verification
 * table at §"Verification at common Mac display sizes".
 */
import { describe, expect, it } from 'vitest';
import { computeInspectorDefault } from '../src/inspector/computeInspectorDefault';

describe('computeInspectorDefault', () => {
  it('returns the floor (560) at MBP 14" maximized — 1440', () => {
    // 0.42 * 1440 = 604.8 → rounds to 605, above 560 floor
    expect(computeInspectorDefault(1440)).toBe(605);
  });

  it('returns the proportional value at standard FHD — 1920', () => {
    // 0.42 * 1920 = 806.4 → rounds to 806
    expect(computeInspectorDefault(1920)).toBe(806);
  });

  it('returns the proportional value at QHD 27" — 2560', () => {
    // 0.42 * 2560 = 1075.2 → rounds to 1075 (just under 1100 ceiling)
    expect(computeInspectorDefault(2560)).toBe(1075);
  });

  it('clamps to ceiling (1100) at Studio Display — 5120', () => {
    expect(computeInspectorDefault(5120)).toBe(1100);
  });

  it('clamps to floor (560) when viewport is too narrow', () => {
    // 0.42 * 1000 = 420 → clamp up to 560
    expect(computeInspectorDefault(1000)).toBe(560);
    expect(computeInspectorDefault(0)).toBe(560);
  });

  it('clamps to ceiling (1100) when viewport is huge', () => {
    expect(computeInspectorDefault(10_000)).toBe(1100);
  });

  it('returns floor when given non-finite or negative viewport', () => {
    // Defensive: window.screen.availWidth could in theory be 0 in tests
    expect(computeInspectorDefault(NaN)).toBe(560);
    expect(computeInspectorDefault(-1)).toBe(560);
    expect(computeInspectorDefault(Infinity)).toBe(1100);
  });
});
