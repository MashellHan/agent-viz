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

  describe('time-based aging (no last_span_kind)', () => {
    it('< 30s → live', () => expect(deriveState(s(5_000), NOW)).toBe('live'));
    it('1 min → live (subagent grace window)', () =>
      expect(deriveState(s(60_000), NOW)).toBe('live'));
    it('5 min → idle', () => expect(deriveState(s(5 * 60_000), NOW)).toBe('idle'));
    it('59 min → idle', () => expect(deriveState(s(59 * 60_000), NOW)).toBe('idle'));
    it('2 hours → ended', () =>
      expect(deriveState(s(2 * 60 * 60_000), NOW)).toBe('ended'));
  });

  describe('semantic state (last_span_kind set)', () => {
    it('sidechain span < 5 min → live (subagent running)', () =>
      expect(
        deriveState(s(2 * 60_000, { lastSpanIsSidechain: true, lastSpanKind: 'bash' }), NOW),
      ).toBe('live'));
    it('sidechain span > 5 min, finished kind → idle', () =>
      expect(
        deriveState(
          s(6 * 60_000, { lastSpanIsSidechain: true, lastSpanKind: 'assistant_text' }),
          NOW,
        ),
      ).toBe('idle'));
    it('assistant_text > 10s → idle (turn finished)', () =>
      expect(deriveState(s(15_000, { lastSpanKind: 'assistant_text' }), NOW)).toBe('idle'));
    it('assistant_text < 10s → live (just finished, may continue)', () =>
      expect(deriveState(s(5_000, { lastSpanKind: 'assistant_text' }), NOW)).toBe('live'));
    it('assistant_thinking > 10s → idle', () =>
      expect(deriveState(s(15_000, { lastSpanKind: 'assistant_thinking' }), NOW)).toBe('idle'));
    it('subagent_return > 10s → idle', () =>
      expect(deriveState(s(15_000, { lastSpanKind: 'subagent_return' }), NOW)).toBe('idle'));
    it('hook_fired > 10s → idle (turn boundary)', () =>
      expect(deriveState(s(15_000, { lastSpanKind: 'hook_fired' }), NOW)).toBe('idle'));
    it('bash tool_use → live (work in flight)', () =>
      expect(deriveState(s(60_000, { lastSpanKind: 'bash' }), NOW)).toBe('live'));
    it('file_edit tool_use → live', () =>
      expect(deriveState(s(2 * 60_000, { lastSpanKind: 'file_edit' }), NOW)).toBe('live'));
    it('user_message → time-aging', () =>
      expect(deriveState(s(5 * 60_000, { lastSpanKind: 'user_message' }), NOW)).toBe('idle'));
    it('any kind > 1h → ended', () =>
      expect(
        deriveState(s(2 * 60 * 60_000, { lastSpanKind: 'bash' }), NOW),
      ).toBe('ended'));
  });
});
