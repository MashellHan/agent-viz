/** modelContext lookup tests — AC15, AC16. */
import { describe, expect, it } from 'vitest';
import {
  lookupContextWindow,
  contextUsedPct,
  ctxThreshold,
  CTX_DANGER_PCT,
  CTX_WARN_PCT,
} from '../src/perf/modelContext';

describe('lookupContextWindow', () => {
  it('matches claude-opus-4 family substring', () => {
    expect(lookupContextWindow('claude-opus-4-7')).toBe(200_000);
    expect(lookupContextWindow('claude-opus-4-7-20250101')).toBe(200_000);
  });
  it('matches gpt-4o', () => {
    expect(lookupContextWindow('gpt-4o-2025-08')).toBe(128_000);
  });
  it('matches gemini-1.5-pro', () => {
    expect(lookupContextWindow('gemini-1.5-pro-002')).toBe(1_000_000);
  });
  it('AC16: returns null for unknown model', () => {
    expect(lookupContextWindow('unknown-model-1.0')).toBe(null);
    expect(lookupContextWindow(null)).toBe(null);
    expect(lookupContextWindow(undefined)).toBe(null);
    expect(lookupContextWindow('')).toBe(null);
  });
});

describe('contextUsedPct', () => {
  it('returns null for unknown model', () => {
    expect(contextUsedPct(50_000, 'unknown')).toBe(null);
  });
  it('clamps within 0..100', () => {
    expect(contextUsedPct(0, 'claude-opus-4')).toBe(0);
    expect(contextUsedPct(200_000, 'claude-opus-4')).toBe(100);
    expect(contextUsedPct(400_000, 'claude-opus-4')).toBe(100);
  });
  it('computes percent correctly', () => {
    expect(contextUsedPct(20_000, 'claude-opus-4')).toBeCloseTo(10);
    expect(contextUsedPct(100_000, 'claude-opus-4')).toBeCloseTo(50);
  });
});

describe('ctxThreshold (AC15)', () => {
  it('null → ok', () => {
    expect(ctxThreshold(null)).toBe('ok');
  });
  it('< 70 → ok', () => {
    expect(ctxThreshold(69)).toBe('ok');
    expect(ctxThreshold(0)).toBe('ok');
  });
  it('70..89 → warn', () => {
    expect(ctxThreshold(70)).toBe('warn');
    expect(ctxThreshold(CTX_WARN_PCT)).toBe('warn');
    expect(ctxThreshold(89)).toBe('warn');
  });
  it('≥ 90 → danger', () => {
    expect(ctxThreshold(90)).toBe('danger');
    expect(ctxThreshold(CTX_DANGER_PCT)).toBe('danger');
    expect(ctxThreshold(100)).toBe('danger');
  });
});
