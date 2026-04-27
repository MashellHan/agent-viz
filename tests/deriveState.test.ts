import { describe, expect, it } from 'vitest';
import { deriveState, type Session } from '../src/types/agent';

function s(lastActivityAgoMs: number, o: Partial<Session> = {}): Session {
  const now = 1_700_000_000_000;
  return {
    id: 'x',
    source: 'claude-code',
    cwd: '/x',
    startedAt: now - lastActivityAgoMs - 1000,
    lastActivityAt: now - lastActivityAgoMs,
    spanCount: 1,
    unparsedCount: 0,
    filePath: '/tmp/x',
    ...o,
  };
}

describe('deriveState', () => {
  const NOW = 1_700_000_000_000;
  it('< 30s → live', () => expect(deriveState(s(5_000), NOW)).toBe('live'));
  it('1 min → idle', () => expect(deriveState(s(60_000), NOW)).toBe('idle'));
  it('59 min → idle', () => expect(deriveState(s(59 * 60_000), NOW)).toBe('idle'));
  it('2 hours → ended', () => expect(deriveState(s(2 * 60 * 60_000), NOW)).toBe('ended'));
});
