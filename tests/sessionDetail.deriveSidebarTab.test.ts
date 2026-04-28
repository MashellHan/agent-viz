import { describe, expect, it } from 'vitest';
import { deriveSidebarTab, partitionSessionsByTab } from '../src/replay/selectors/deriveSidebarTab';
import type { Session } from '../src/types/agent';

function mk(o: Partial<Session> = {}): Session {
  return {
    id: 's1',
    source: 'claude-code',
    cwd: '/x',
    startedAt: 1,
    lastActivityAt: Date.now(),
    spanCount: 0,
    unparsedCount: 0,
    filePath: '/tmp/s.jsonl',
    ...o,
  };
}

describe('deriveSidebarTab', () => {
  const NOW = 1_700_000_000_000;

  it('returns active for live (recent activity)', () => {
    expect(deriveSidebarTab(mk({ lastActivityAt: NOW - 5_000 }), NOW)).toBe('active');
  });

  it('returns active for waiting (also < 30s)', () => {
    // The spec maps live + waiting → active. We approximate "waiting" via the
    // same recent-activity gate; explicit waiting state is not surfaced in
    // Session so any age <30s falls into active.
    expect(deriveSidebarTab(mk({ lastActivityAt: NOW - 1_000 }), NOW)).toBe('active');
  });

  it('returns idle when 30s < age < 1h', () => {
    expect(deriveSidebarTab(mk({ lastActivityAt: NOW - 5 * 60_000 }), NOW)).toBe('idle');
  });

  it('returns ended when age >= 1h', () => {
    expect(deriveSidebarTab(mk({ lastActivityAt: NOW - 2 * 60 * 60_000 }), NOW)).toBe('ended');
  });

  it('partitions sessions into the three buckets', () => {
    const sessions = [
      mk({ id: 'a', lastActivityAt: NOW - 1_000 }),
      mk({ id: 'b', lastActivityAt: NOW - 5_000 }),
      mk({ id: 'c', lastActivityAt: NOW - 10 * 60_000 }),
      mk({ id: 'd', lastActivityAt: NOW - 5 * 60 * 60_000 }),
    ];
    const buckets = partitionSessionsByTab(sessions, NOW);
    expect(buckets.active.map((s) => s.id)).toEqual(['a', 'b']);
    expect(buckets.idle.map((s) => s.id)).toEqual(['c']);
    expect(buckets.ended.map((s) => s.id)).toEqual(['d']);
  });

  it('partition counts match the expected totals', () => {
    const sessions = [
      mk({ id: 'a', lastActivityAt: NOW - 1_000 }),
      mk({ id: 'b', lastActivityAt: NOW - 10 * 60_000 }),
      mk({ id: 'c', lastActivityAt: NOW - 5 * 60 * 60_000 }),
    ];
    const b = partitionSessionsByTab(sessions, NOW);
    expect(b.active).toHaveLength(1);
    expect(b.idle).toHaveLength(1);
    expect(b.ended).toHaveLength(1);
  });
});
