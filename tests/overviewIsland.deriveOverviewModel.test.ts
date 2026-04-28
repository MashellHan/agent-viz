import { describe, expect, it } from 'vitest';
import { deriveOverviewModel } from '../src/replay/selectors/deriveOverviewModel';
import type { Session, Span } from '../src/types/agent';

const NOW = 1_700_000_000_000;

function mkSession(o: Partial<Session> = {}): Session {
  return {
    id: 'parent',
    source: 'claude-code',
    cwd: '/x/y/proj',
    startedAt: NOW - 100_000,
    lastActivityAt: NOW - 1_000,
    spanCount: 0,
    unparsedCount: 0,
    filePath: '/tmp/p.jsonl',
    ...o,
  };
}

function userMsg(id: string, sid: string, ts: number, text: string, isSide = false): Span {
  return {
    id,
    sessionId: sid,
    timestamp: ts,
    isSidechain: isSide,
    action: { kind: 'user_message', text, isMeta: false },
    raw: {},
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

function fileEdit(id: string, sid: string, ts: number, path: string, isSide = false): Span {
  return {
    id,
    sessionId: sid,
    timestamp: ts,
    isSidechain: isSide,
    action: { kind: 'file_edit', filePath: path, replaceAll: false },
    raw: {},
  };
}

function bash(id: string, sid: string, ts: number, cmd: string, durationMs?: number): Span {
  return {
    id,
    sessionId: sid,
    timestamp: ts,
    durationMs,
    isSidechain: false,
    action: { kind: 'bash', command: cmd, timedOut: false },
    raw: {},
  };
}

describe('deriveOverviewModel — state thresholds', () => {
  it('returns state="solo" when there are no sub-agents', () => {
    const m = deriveOverviewModel(mkSession(), [], NOW);
    expect(m.state).toBe('solo');
    expect(m.children).toHaveLength(0);
  });

  it('returns state="constellation" for 1..4 sub-agents', () => {
    const spans = [
      dispatch('d1', NOW - 5000, 'dev', 'do x', 'c1'),
      dispatch('d2', NOW - 4000, 'qa', 'check y', 'c2'),
    ];
    const m = deriveOverviewModel(mkSession(), spans, NOW);
    expect(m.state).toBe('constellation');
    expect(m.children).toHaveLength(2);
  });

  it('returns state="cluster" for 5..20 sub-agents', () => {
    const spans = Array.from({ length: 8 }, (_, i) =>
      dispatch(`d${i}`, NOW - (10 - i) * 1000, 'dev', '', `c${i}`),
    );
    const m = deriveOverviewModel(mkSession(), spans, NOW);
    expect(m.state).toBe('cluster');
    expect(m.children).toHaveLength(8);
  });

  it('returns state="many" for >20 sub-agents', () => {
    const spans = Array.from({ length: 25 }, (_, i) =>
      dispatch(`d${i}`, NOW - (30 - i) * 1000, 'dev', '', `c${i}`),
    );
    const m = deriveOverviewModel(mkSession(), spans, NOW);
    expect(m.state).toBe('many');
    expect(m.children).toHaveLength(25);
  });
});

describe('deriveOverviewModel — main agent', () => {
  it('exposes the most recent unfinished tool span as currentTool', () => {
    const spans = [
      // Old finished bash (has durationMs).
      bash('b1', 'parent', NOW - 30_000, 'echo old', 100),
      // Recent unfinished edit (no durationMs).
      fileEdit('e1', 'parent', NOW - 1_000, 'src/auth/token.ts'),
    ];
    const m = deriveOverviewModel(mkSession(), spans, NOW);
    expect(m.mainAgent.currentTool).toBeDefined();
    expect(m.mainAgent.currentTool?.kind).toBe('file_edit');
    expect(m.mainAgent.currentFile).toBe('src/auth/token.ts');
  });

  it('exposes the last user message verbatim', () => {
    const spans = [
      userMsg('u1', 'parent', NOW - 5000, 'first ask'),
      userMsg('u2', 'parent', NOW - 1000, 'second ask, more recent'),
    ];
    const m = deriveOverviewModel(mkSession(), spans, NOW);
    expect(m.mainAgent.lastUserMsg).toBe('second ask, more recent');
  });

  it('computes freshness in ms since the last span (any kind)', () => {
    const spans = [userMsg('u1', 'parent', NOW - 400, 'hi')];
    const m = deriveOverviewModel(mkSession(), spans, NOW);
    expect(m.mainAgent.freshness).toBe(400);
  });

  it('handles empty session: mainAgent has no currentTool, no msg, freshness undefined', () => {
    const m = deriveOverviewModel(mkSession(), [], NOW);
    expect(m.mainAgent.currentTool).toBeUndefined();
    expect(m.mainAgent.lastUserMsg).toBeUndefined();
    expect(m.mainAgent.freshness).toBeUndefined();
  });
});

describe('deriveOverviewModel — children', () => {
  it('each child carries kind/agentType/status/lastActivity/filesTouchedCount', () => {
    const spans = [
      dispatch('d1', NOW - 5000, 'dev', 'task1', 'c1'),
      fileEdit('ce1', 'c1', NOW - 2000, 'a.ts', true),
      fileEdit('ce2', 'c1', NOW - 1000, 'b.ts', true),
    ];
    const m = deriveOverviewModel(mkSession(), spans, NOW);
    const child = m.children[0];
    expect(child.agentType).toBe('dev');
    expect(child.kind).toBe('subagent_dispatch');
    expect(child.status).toBeDefined();
    expect(child.lastActivity).toBeGreaterThan(0);
    expect(child.filesTouchedCount).toBe(2);
    expect(child.currentFile).toBe('b.ts');
  });

  it('nestedCount is 0 when sub-agent has no own dispatches', () => {
    const spans = [dispatch('d1', NOW - 5000, 'dev', 'task1', 'c1')];
    const m = deriveOverviewModel(mkSession(), spans, NOW);
    expect(m.children[0].nestedCount).toBe(0);
  });
});
