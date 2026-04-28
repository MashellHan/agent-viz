import { describe, expect, it } from 'vitest';
import { aggregateFilesTouched } from '../src/replay/selectors/aggregateFilesTouched';
import type { Span } from '../src/types/agent';

function span(id: string, ts: number, action: Span['action']): Span {
  return {
    id,
    sessionId: 's',
    timestamp: ts,
    isSidechain: false,
    action,
    raw: {},
  };
}

describe('aggregateFilesTouched (Pass C)', () => {
  it('returns [] for empty input', () => {
    expect(aggregateFilesTouched([])).toEqual([]);
  });

  it('aggregates Edit and Write spans deduped by path', () => {
    const spans: Span[] = [
      span('s1', 100, { kind: 'file_edit', filePath: '/a.ts', replaceAll: false }),
      span('s2', 200, { kind: 'file_write', filePath: '/b.ts' }),
      span('s3', 300, { kind: 'file_edit', filePath: '/a.ts', replaceAll: false }),
    ];
    const out = aggregateFilesTouched(spans);
    expect(out).toHaveLength(2);
    const a = out.find((r) => r.path === '/a.ts')!;
    expect(a.count).toBe(2);
    expect(a.firstAt).toBe(100);
    expect(a.lastAt).toBe(300);
    expect(a.ops).toContain('edit');
  });

  it('sorts results by lastAt descending', () => {
    const spans: Span[] = [
      span('s1', 100, { kind: 'file_write', filePath: '/old.ts' }),
      span('s2', 500, { kind: 'file_write', filePath: '/recent.ts' }),
      span('s3', 300, { kind: 'file_write', filePath: '/middle.ts' }),
    ];
    const out = aggregateFilesTouched(spans);
    expect(out.map((r) => r.path)).toEqual(['/recent.ts', '/middle.ts', '/old.ts']);
  });

  it('extracts paths from bash rm/mv/touch/cp/mkdir spans', () => {
    const spans: Span[] = [
      span('b1', 100, { kind: 'bash', command: 'rm src/foo.ts', timedOut: false }),
      span('b2', 200, { kind: 'bash', command: 'mkdir -p src/auth', timedOut: false }),
      span('b3', 300, { kind: 'bash', command: 'touch new.md', timedOut: false }),
    ];
    const out = aggregateFilesTouched(spans);
    expect(out.map((r) => r.path).sort()).toEqual(
      ['new.md', 'src/auth', 'src/foo.ts'].sort(),
    );
  });

  it('drops bash spans that fail to parse (no error)', () => {
    const spans: Span[] = [
      span('b1', 100, { kind: 'bash', command: 'rm "weird path.ts"', timedOut: false }),
      span('b2', 200, { kind: 'bash', command: 'echo hi', timedOut: false }),
      span('b3', 300, { kind: 'file_write', filePath: '/keep.ts' }),
    ];
    const out = aggregateFilesTouched(spans);
    expect(out).toHaveLength(1);
    expect(out[0].path).toBe('/keep.ts');
  });

  it('emits both src and dest paths for mv', () => {
    const spans: Span[] = [
      span('b1', 100, { kind: 'bash', command: 'mv old.ts new.ts', timedOut: false }),
    ];
    const out = aggregateFilesTouched(spans);
    expect(out.map((r) => r.path).sort()).toEqual(['new.ts', 'old.ts']);
    expect(out[0].ops).toContain('mv');
  });
});
