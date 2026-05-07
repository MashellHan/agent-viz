import { describe, expect, it } from 'vitest';
import {
  deriveMainAgentCounters,
  formatTokens,
} from '../src/replay/selectors/deriveMainAgentCounters';
import type { Session, Span } from '../src/types/agent';

const sess = (o: Partial<Session> = {}): Session => ({
  id: 's',
  source: 'claude-code',
  cwd: '/x',
  startedAt: 1_000,
  lastActivityAt: 2_000,
  spanCount: 0,
  unparsedCount: 0,
  filePath: '/x.jsonl',
  ...o,
});

const sp = (id: string, action: Span['action'], extra: Partial<Span> = {}): Span => ({
  id,
  sessionId: 's',
  timestamp: 1,
  isSidechain: false,
  action,
  raw: {},
  ...extra,
});

describe('deriveMainAgentCounters', () => {
  it('returns zeros for empty span list', () => {
    const c = deriveMainAgentCounters(sess(), []);
    expect(c).toEqual({ spans: 0, files: 0, tokens: 0, startedAt: 1_000 });
  });

  it('counts spans verbatim', () => {
    const c = deriveMainAgentCounters(sess(), [
      sp('a', { kind: 'assistant_text', text: 'x' }),
      sp('b', { kind: 'assistant_text', text: 'y' }),
    ]);
    expect(c.spans).toBe(2);
  });

  it('dedupes file_edit + file_write paths and ignores file_read', () => {
    const c = deriveMainAgentCounters(sess(), [
      sp('a', { kind: 'file_edit', filePath: '/a.ts', replaceAll: false }),
      sp('b', { kind: 'file_edit', filePath: '/a.ts', replaceAll: false }),
      sp('c', { kind: 'file_write', filePath: '/b.ts' }),
      sp('d', { kind: 'file_read', filePath: '/c.ts' }),
    ]);
    expect(c.files).toBe(2);
  });

  it('sums all four token slots across spans', () => {
    const c = deriveMainAgentCounters(sess(), [
      sp(
        'a',
        { kind: 'assistant_text', text: 'x' },
        { tokenUsage: { input: 100, output: 50, cacheRead: 10, cacheCreate: 5 } },
      ),
      sp(
        'b',
        { kind: 'assistant_text', text: 'y' },
        { tokenUsage: { input: 200, output: 30, cacheRead: 0, cacheCreate: 0 } },
      ),
    ]);
    expect(c.tokens).toBe(395);
  });

  it('returns session.startedAt unchanged', () => {
    const c = deriveMainAgentCounters(sess({ startedAt: 42 }), []);
    expect(c.startedAt).toBe(42);
  });
});

describe('formatTokens', () => {
  it('renders sub-1000 verbatim', () => {
    expect(formatTokens(0)).toBe('0');
    expect(formatTokens(42)).toBe('42');
    expect(formatTokens(999)).toBe('999');
  });
  it('renders <10k with one decimal', () => {
    expect(formatTokens(1_200)).toBe('1.2k');
    expect(formatTokens(9_999)).toBe('10.0k');
  });
  it('renders 10k+ rounded', () => {
    expect(formatTokens(12_400)).toBe('12k');
    expect(formatTokens(124_000)).toBe('124k');
  });
  it('renders millions', () => {
    expect(formatTokens(1_500_000)).toBe('1.5m');
  });
});
