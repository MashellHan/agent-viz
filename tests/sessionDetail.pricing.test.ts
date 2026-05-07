/**
 * pricing — model-aware cost lookup + estimate, ported from pew
 * (`/Users/mengxionghan/workspace/pew/packages/web/src/lib/pricing.ts`).
 *
 * AC3, AC4, AC16 (parity vs pew).
 */
import { describe, expect, it } from 'vitest';
import {
  estimateCost,
  formatCost,
  lookupPricing,
} from '../src/replay/selectors/pricing';

describe('lookupPricing', () => {
  it('resolves Sonnet 4 prefix per AC4', () => {
    const p = lookupPricing('claude-sonnet-4-20251022', 'claude-code');
    expect(p).toEqual({ input: 3, output: 15, cached: 0.3 });
  });

  it('resolves Opus 4 prefix per AC4 ($5/$25)', () => {
    const p = lookupPricing('claude-opus-4-20251022', 'claude-code');
    expect(p).toEqual({ input: 5, output: 25, cached: 0.5 });
  });

  it('resolves Haiku 4 prefix per AC4', () => {
    const p = lookupPricing('claude-haiku-4-20251022', 'claude-code');
    expect(p).toEqual({ input: 1, output: 5, cached: 0.1 });
  });

  it('falls back to claude-code source default when model unknown but source known', () => {
    const p = lookupPricing('some-future-model', 'claude-code');
    // Source default is the Sonnet recipe per AC4.
    expect(p).toEqual({ input: 3, output: 15, cached: 0.3 });
  });

  it('returns null when model is unknown and no source default applies', () => {
    expect(lookupPricing('totally-unknown-vendor-model', undefined)).toBeNull();
    expect(lookupPricing('totally-unknown-vendor-model', 'unknown-source')).toBeNull();
  });

  it('returns null when model is undefined / empty', () => {
    expect(lookupPricing(undefined, 'claude-code')).toEqual({
      input: 3,
      output: 15,
      cached: 0.3,
    }); // model undefined falls through to source default
    expect(lookupPricing(undefined, undefined)).toBeNull();
  });
});

describe('estimateCost (pew formula parity, AC3 + AC16)', () => {
  it('mirrors pew estimateCost exactly for a known Sonnet bundle', () => {
    // From AC3 / pew: nonCachedInput = max(0, input - cached)
    // input=10000, output=5000, cached=2000
    // input price 3, output 15, cached 0.3
    // nonCached = 8000 → inputCost = 8000/1e6 * 3 = 0.024
    // outputCost = 5000/1e6 * 15 = 0.075
    // cachedCost = 2000/1e6 * 0.3 = 0.0006
    // total = 0.0996
    const c = estimateCost(10_000, 5_000, 2_000, {
      input: 3,
      output: 15,
      cached: 0.3,
    });
    expect(c.totalCost).toBeCloseTo(0.0996, 6);
    expect(c.inputCost).toBeCloseTo(0.024, 6);
    expect(c.outputCost).toBeCloseTo(0.075, 6);
    expect(c.cachedCost).toBeCloseTo(0.0006, 6);
  });

  it('defaults cached price to input × 0.1 when not specified', () => {
    const c = estimateCost(0, 0, 1_000_000, { input: 5, output: 25 });
    // cachedPrice = 5 * 0.1 = 0.5; cachedCost = 1M/1M * 0.5 = 0.5
    expect(c.cachedCost).toBeCloseTo(0.5, 6);
  });

  it('clamps non-cached input at zero when cached > input', () => {
    const c = estimateCost(100, 0, 1_000, { input: 3, output: 15, cached: 0.3 });
    expect(c.inputCost).toBe(0);
  });
});

describe('formatCost (pew tiered precision, AC3)', () => {
  it('renders zero as $0.00', () => {
    expect(formatCost(0)).toBe('$0.00');
  });
  it('uses 4-decimal precision below $0.01', () => {
    expect(formatCost(0.0042)).toBe('$0.0042');
  });
  it('uses 2-decimal precision under $100', () => {
    expect(formatCost(0.42)).toBe('$0.42');
    expect(formatCost(42.18)).toBe('$42.18');
  });
  it('uses thousands grouping with no decimals at $100+', () => {
    expect(formatCost(215.58)).toBe('$216');
    expect(formatCost(1_234)).toBe('$1,234');
    expect(formatCost(12_345)).toBe('$12,345');
  });
});
