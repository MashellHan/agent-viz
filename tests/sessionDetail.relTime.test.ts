import { describe, expect, it } from 'vitest';
import { relTime } from '../src/replay/selectors/relTime';

describe('relTime', () => {
  it('returns "just now" for sub-5s gaps', () => {
    expect(relTime(1_000, 1_000)).toBe('just now');
    expect(relTime(1_000, 4_999)).toBe('just now');
  });
  it('returns Ns ago for sub-minute gaps', () => {
    expect(relTime(0, 12_000)).toBe('12s ago');
    expect(relTime(0, 59_000)).toBe('59s ago');
  });
  it('returns Nm ago for sub-hour gaps', () => {
    expect(relTime(0, 60_000)).toBe('1m ago');
    expect(relTime(0, 4 * 60_000)).toBe('4m ago');
  });
  it('returns Nh ago for sub-day gaps', () => {
    expect(relTime(0, 60 * 60_000)).toBe('1h ago');
  });
  it('returns Nd ago for older', () => {
    expect(relTime(0, 25 * 60 * 60_000)).toBe('1d ago');
  });
  it('clamps negative diffs to "just now"', () => {
    expect(relTime(2_000, 1_000)).toBe('just now');
  });
});
