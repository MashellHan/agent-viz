import { describe, expect, it } from 'vitest';
import { deriveSubAgents } from '../src/replay/selectors/deriveSubAgents';
import type { Session, Span } from '../src/types/agent';

function mkSession(o: Partial<Session> = {}): Session {
  return {
    id: 'parent',
    source: 'claude-code',
    cwd: '/x/y/proj',
    startedAt: 0,
    lastActivityAt: Date.now() - 1_000,
    spanCount: 0,
    unparsedCount: 0,
    filePath: '/tmp/p.jsonl',
    ...o,
  };
}

function dispatch(
  id: string,
  ts: number,
  agentType: string,
  prompt: string,
  childSessionId?: string,
): Span {
  return {
    id,
    sessionId: 'parent',
    timestamp: ts,
    isSidechain: false,
    action: { kind: 'subagent_dispatch', agentType, prompt, childSessionId },
    raw: {},
  };
}

function ret(id: string, ts: number, parentSpanId: string, ok = true, preview?: string): Span {
  return {
    id,
    sessionId: 'child',
    timestamp: ts,
    isSidechain: true,
    action: { kind: 'subagent_return', parentSpanId, ok, resultPreview: preview },
    raw: {},
  };
}

function userMsg(id: string, sid: string, ts: number, text: string, isSide = true): Span {
  return {
    id,
    sessionId: sid,
    timestamp: ts,
    isSidechain: isSide,
    action: { kind: 'user_message', text, isMeta: false },
    raw: {},
  };
}

function fileEdit(id: string, sid: string, ts: number, path: string, isSide = true): Span {
  return {
    id,
    sessionId: sid,
    timestamp: ts,
    isSidechain: isSide,
    action: { kind: 'file_edit', filePath: path, replaceAll: false },
    raw: {},
  };
}

function fileWrite(id: string, sid: string, ts: number, path: string, isSide = true): Span {
  return {
    id,
    sessionId: sid,
    timestamp: ts,
    isSidechain: isSide,
    action: { kind: 'file_write', filePath: path },
    raw: {},
  };
}

describe('deriveSubAgents', () => {
  const NOW = 1_700_000_000_000;

  it('returns empty when no dispatch spans', () => {
    const out = deriveSubAgents(mkSession(), [], NOW);
    expect(out).toEqual([]);
  });

  it('creates one entry per subagent_dispatch span', () => {
    const spans = [
      dispatch('d1', NOW - 10_000, 'dev', 'Implement OAuth', 'child-1'),
      dispatch('d2', NOW - 5_000, 'qa', 'Run e2e suite', 'child-2'),
    ];
    const out = deriveSubAgents(mkSession(), spans, NOW);
    expect(out).toHaveLength(2);
    expect(out[0].id).toBe('d1');
    expect(out[1].id).toBe('d2');
  });

  it('uses subagent first user message (≤80 chars) as title', () => {
    const spans = [
      dispatch('d1', NOW - 10_000, 'dev', 'whatever', 'child-1'),
      userMsg('m1', 'child-1', NOW - 9_000, 'Implement token refresh path'),
    ];
    const out = deriveSubAgents(mkSession(), spans, NOW);
    expect(out[0].title).toBe('Implement token refresh path');
  });

  it('truncates long titles at 80 chars with ellipsis', () => {
    const long = 'x'.repeat(120);
    const spans = [
      dispatch('d1', NOW - 10_000, 'dev', 'whatever', 'child-1'),
      userMsg('m1', 'child-1', NOW - 9_000, long),
    ];
    const out = deriveSubAgents(mkSession(), spans, NOW);
    expect(out[0].title.length).toBeLessThanOrEqual(81);
    expect(out[0].title.endsWith('…')).toBe(true);
  });

  it('falls back to "<agentType> #N" when no first user message', () => {
    const spans = [
      dispatch('d1', NOW - 10_000, 'dev', '', 'child-1'),
      dispatch('d2', NOW - 5_000, 'dev', '', 'child-2'),
    ];
    const out = deriveSubAgents(mkSession(), spans, NOW);
    expect(out[0].title).toBe('dev #1');
    expect(out[1].title).toBe('dev #2');
  });

  it('falls back to dispatch prompt when subagent has no user_message yet', () => {
    const spans = [dispatch('d1', NOW - 1_000, 'dev', 'Refactor parser', 'child-1')];
    const out = deriveSubAgents(mkSession(), spans, NOW);
    expect(out[0].title).toBe('Refactor parser');
  });

  it('marks STUCK when parent live, no return, last activity > 60s ago', () => {
    const spans = [
      dispatch('d1', NOW - 200_000, 'dev', 'stuck task', 'child-1'),
      userMsg('m1', 'child-1', NOW - 150_000, 'doing the thing'),
    ];
    const out = deriveSubAgents(mkSession({ lastActivityAt: NOW - 5_000 }), spans, NOW);
    expect(out[0].status).toBe('stuck');
  });

  it('marks ACTIVE when parent live and span within last 60s', () => {
    const spans = [
      dispatch('d1', NOW - 200_000, 'dev', 'active task', 'child-1'),
      userMsg('m1', 'child-1', NOW - 30_000, 'still going'),
    ];
    const out = deriveSubAgents(mkSession({ lastActivityAt: NOW - 5_000 }), spans, NOW);
    expect(out[0].status).toBe('active');
  });

  it('marks DONE when subagent_return with ok=true exists', () => {
    const spans = [
      dispatch('d1', NOW - 200_000, 'dev', 'done task', 'child-1'),
      userMsg('m1', 'child-1', NOW - 150_000, 'work'),
      ret('r1', NOW - 100_000, 'd1', true, 'all good'),
    ];
    const out = deriveSubAgents(mkSession({ lastActivityAt: NOW - 5_000 }), spans, NOW);
    expect(out[0].status).toBe('done');
  });

  it('marks FAILED when subagent_return ok=false', () => {
    const spans = [
      dispatch('d1', NOW - 200_000, 'dev', 'failed task', 'child-1'),
      ret('r1', NOW - 100_000, 'd1', false, 'something broke'),
    ];
    const out = deriveSubAgents(mkSession({ lastActivityAt: NOW - 5_000 }), spans, NOW);
    expect(out[0].status).toBe('failed');
  });

  it('marks IDLE when parent ended and no return', () => {
    const spans = [
      dispatch('d1', NOW - 10_000_000, 'dev', 'idle task', 'child-1'),
    ];
    // parent activity > 1h ago = ended
    const out = deriveSubAgents(
      mkSession({ lastActivityAt: NOW - 8 * 60 * 60_000 }),
      spans,
      NOW,
    );
    expect(out[0].status).toBe('idle');
  });

  it('extracts top files touched (Edit/Write) for each sub-agent by childSessionId', () => {
    const spans = [
      dispatch('d1', NOW - 10_000, 'dev', 't', 'child-1'),
      fileWrite('w1', 'child-1', NOW - 8_000, '/x/src/a.ts'),
      fileEdit('e1', 'child-1', NOW - 7_000, '/x/src/b.ts'),
      fileEdit('e2', 'child-1', NOW - 6_000, '/x/src/a.ts'),
    ];
    const out = deriveSubAgents(mkSession({ lastActivityAt: NOW - 1_000 }), spans, NOW);
    expect(out[0].filesTouched).toContain('/x/src/a.ts');
    expect(out[0].filesTouched).toContain('/x/src/b.ts');
  });

  it('memoization is correctness-irrelevant: deterministic on identical input', () => {
    const spans = [
      dispatch('d1', NOW - 10_000, 'dev', 'task', 'child-1'),
      userMsg('m1', 'child-1', NOW - 5_000, 'going'),
    ];
    const a = deriveSubAgents(mkSession({ lastActivityAt: NOW - 1_000 }), spans, NOW);
    const b = deriveSubAgents(mkSession({ lastActivityAt: NOW - 1_000 }), spans, NOW);
    expect(a).toEqual(b);
  });
});
