import { describe, expect, it } from 'vitest';
import {
  REDUCED_MOTION_TWEEN,
  SPRING_CARD_EXPAND,
  SPRING_CHILD_ENTER,
  SPRING_CHILD_EXIT,
  SPRING_TOPOLOGY_SWAP,
} from '../src/replay/overview/springs';

/**
 * Designer 02-design.md § 3 fixes the four spring presets; this test pins
 * them so a future drive-by tweak that breaks the design contract fails
 * loudly. If Designer changes the table, update both 02-design § 3 and
 * this test together.
 */
describe('overview springs', () => {
  it('child-enter spring matches Designer § 3 (s=320, d=28, m=1)', () => {
    expect(SPRING_CHILD_ENTER).toEqual({ stiffness: 320, damping: 28, mass: 1 });
  });

  it('child-exit spring matches Designer § 3 (s=380, d=32, m=1)', () => {
    expect(SPRING_CHILD_EXIT).toEqual({ stiffness: 380, damping: 32, mass: 1 });
  });

  it('card-expand spring matches Designer § 3 (s=260, d=26, m=1)', () => {
    expect(SPRING_CARD_EXPAND).toEqual({ stiffness: 260, damping: 26, mass: 1 });
  });

  it('topology-swap spring matches Designer § 3 (s=180, d=24, m=1.1)', () => {
    expect(SPRING_TOPOLOGY_SWAP).toEqual({ stiffness: 180, damping: 24, mass: 1.1 });
  });

  it('all springs sit in the 0.7–0.9 damping-ratio band (Apple "natural" zone)', () => {
    const ratio = (s: { stiffness: number; damping: number; mass: number }) =>
      s.damping / (2 * Math.sqrt(s.stiffness * s.mass));
    for (const s of [
      SPRING_CHILD_ENTER,
      SPRING_CHILD_EXIT,
      SPRING_CARD_EXPAND,
      SPRING_TOPOLOGY_SWAP,
    ]) {
      const r = ratio(s);
      expect(r).toBeGreaterThan(0.7);
      expect(r).toBeLessThan(0.9);
    }
  });

  it('reduced-motion tween is opacity-only-friendly: 120ms tween with cubic-bezier easing', () => {
    expect(REDUCED_MOTION_TWEEN.type).toBe('tween');
    expect(REDUCED_MOTION_TWEEN.duration).toBe(0.12);
    expect(REDUCED_MOTION_TWEEN.ease).toEqual([0.2, 0, 0, 1]);
  });
});
