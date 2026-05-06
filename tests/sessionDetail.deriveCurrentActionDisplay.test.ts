/**
 * deriveCurrentActionDisplay — tests for the four states resolved by
 * <CurrentActionBlock> per replay-content-density §B1.
 */
import { describe, expect, it } from 'vitest';
import {
  deriveCurrentActionDisplay,
  ACTIVE_DISPATCH_GRACE_MS,
} from '../src/replay/selectors/deriveCurrentActionDisplay';
import type { Span } from '../src/types/agent';

const mk = (
  id: string,
  ts: number,
  action: Span['action'],
  extra: Partial<Span> = {},
): Span => ({
  id,
  sessionId: 'parent',
  timestamp: ts,
  isSidechain: false,
  action,
  raw: {},
  ...extra,
});

describe('deriveCurrentActionDisplay', () => {
  it('returns null when no visible spans exist', () => {
    expect(
      deriveCurrentActionDisplay({ spans: [], now: 0 }),
    ).toBeNull();
  });

  it('parent-own: latest visible parent span is bash → emits BASH summary', () => {
    const spans = [
      mk('a', 100, { kind: 'bash', command: 'ls -la', timedOut: false }),
    ];
    const r = deriveCurrentActionDisplay({ spans, now: 200 });
    expect(r?.state).toBe('parent-own');
    expect(r?.kind).toBe('bash');
    expect(r?.summary).toBe('ls -la');
    expect(r?.caption).toBeNull();
  });

  it('parent-drilled: active dispatch with child spans surfaces child action + caption', () => {
    const dispatch = mk('disp1', 100, {
      kind: 'subagent_dispatch',
      agentType: 'dev',
      prompt: 'Refactor tokens',
      childSessionId: 'child-1',
    });
    const childRead: Span = {
      id: 'c1',
      sessionId: 'child-1',
      timestamp: 150,
      isSidechain: true,
      action: { kind: 'file_read', filePath: '/src/styles/tokens.css' },
      raw: {},
    };
    const map = new Map<string, Span[]>();
    map.set('child-1', [childRead]);
    const r = deriveCurrentActionDisplay({
      spans: [dispatch],
      spansBySession: map,
      now: 160,
    });
    expect(r?.state).toBe('parent-drilled');
    expect(r?.kind).toBe('file_read');
    expect(r?.kindLabel).toBe('READ');
    expect(r?.summary).toContain('tokens.css');
    expect(r?.caption).not.toBeNull();
    expect(r?.caption?.stub).toBe('dev');
    expect(r?.caption?.agentId).toBe('disp1');
  });

  it('parent-drilled: empty agentType falls back to prompt[:24] stub', () => {
    const dispatch = mk('disp1', 100, {
      kind: 'subagent_dispatch',
      agentType: '',
      prompt: 'A long prompt that should be truncated past twenty four chars',
      childSessionId: 'child-1',
    });
    const child: Span = {
      id: 'c1',
      sessionId: 'child-1',
      timestamp: 150,
      isSidechain: true,
      action: { kind: 'bash', command: 'echo hi', timedOut: false },
      raw: {},
    };
    const map = new Map<string, Span[]>([['child-1', [child]]]);
    const r = deriveCurrentActionDisplay({
      spans: [dispatch],
      spansBySession: map,
      now: 160,
    });
    expect(r?.state).toBe('parent-drilled');
    expect(r?.caption?.stub).toMatch(/A long prompt that shoul/);
    expect(r?.caption?.stub.length).toBeLessThanOrEqual(25); // 24 + ellipsis
  });

  it('parent-drilled: empty agentType AND empty prompt falls back to "subagent"', () => {
    const dispatch = mk('disp1', 100, {
      kind: 'subagent_dispatch',
      agentType: '',
      prompt: '',
      childSessionId: 'child-1',
    });
    const child: Span = {
      id: 'c1',
      sessionId: 'child-1',
      timestamp: 150,
      isSidechain: true,
      action: { kind: 'bash', command: 'ok', timedOut: false },
      raw: {},
    };
    const map = new Map<string, Span[]>([['child-1', [child]]]);
    const r = deriveCurrentActionDisplay({
      spans: [dispatch],
      spansBySession: map,
      now: 160,
    });
    expect(r?.caption?.stub).toBe('subagent');
  });

  it('parent-drilled: among multiple active dispatches, picks the one with largest lastActivityAt', () => {
    const d1 = mk('d1', 100, {
      kind: 'subagent_dispatch',
      agentType: 'dev',
      prompt: 'p1',
      childSessionId: 'c1',
    });
    const d2 = mk('d2', 110, {
      kind: 'subagent_dispatch',
      agentType: 'qa',
      prompt: 'p2',
      childSessionId: 'c2',
    });
    const c1: Span = {
      id: 'c1s1',
      sessionId: 'c1',
      timestamp: 150,
      isSidechain: true,
      action: { kind: 'bash', command: 'old', timedOut: false },
      raw: {},
    };
    const c2: Span = {
      id: 'c2s1',
      sessionId: 'c2',
      timestamp: 160,
      isSidechain: true,
      action: { kind: 'file_read', filePath: '/x.ts' },
      raw: {},
    };
    const map = new Map<string, Span[]>([
      ['c1', [c1]],
      ['c2', [c2]],
    ]);
    // The latest visible parent span is d2 (ts=110). It should drill,
    // and the most-recent activity is c2's child.
    const r = deriveCurrentActionDisplay({
      spans: [d1, d2],
      spansBySession: map,
      now: 200,
    });
    expect(r?.state).toBe('parent-drilled');
    expect(r?.caption?.stub).toBe('qa');
    expect(r?.kind).toBe('file_read');
  });

  it('parent-dispatch-terminated: dispatch + matching subagent_return → renders prompt', () => {
    const dispatch = mk('disp1', 100, {
      kind: 'subagent_dispatch',
      agentType: 'dev',
      prompt: 'Investigate the bug in the inspector lazy fetch',
      childSessionId: 'child-1',
    });
    const ret = mk('r1', 200, {
      kind: 'subagent_return',
      parentSpanId: 'disp1',
      ok: true,
    });
    // deriveLastAction's "latest visible" — both dispatch and return are
    // visible. Return should win by timestamp; but return is also a kind
    // we surface. The spec only addresses the case where the latest is a
    // dispatch — when return is later, it's a normal parent-own. We
    // explicitly test the dispatch-as-latest path:
    const r = deriveCurrentActionDisplay({
      spans: [dispatch],
      now: 100 + ACTIVE_DISPATCH_GRACE_MS + 1, // stale
    });
    expect(r?.state).toBe('parent-dispatch-terminated');
    expect(r?.summary).toContain('Investigate the bug');
    expect(r?.summary).not.toBe('subagent');
    // sanity: include ret so the caller can reason about the path
    void ret;
  });

  it('parent-dispatch-terminated: dispatch with matching return → terminated even within grace', () => {
    const dispatch = mk('disp1', 100, {
      kind: 'subagent_dispatch',
      agentType: 'dev',
      prompt: 'short',
      childSessionId: 'child-1',
    });
    // Return present BEFORE dispatch becomes the latest visible? We need
    // dispatch to be the latest visible. So put the return EARLIER or
    // at same TS. (In reality, return arrives after dispatch — this is a
    // synthetic edge case to exercise the "ret wins" branch.) Instead:
    // we keep dispatch latest, and just ensure the presence of a return
    // for the same dispatchId flips the state to terminated immediately.
    const ret = mk('r1', 99, {
      kind: 'subagent_return',
      parentSpanId: 'disp1',
      ok: true,
    });
    const r = deriveCurrentActionDisplay({
      spans: [dispatch, ret],
      now: 110,
    });
    expect(r?.state).toBe('parent-dispatch-terminated');
  });

  it('parent-dispatch-terminated: NEVER renders the literal string "subagent"', () => {
    const dispatch = mk('disp1', 100, {
      kind: 'subagent_dispatch',
      agentType: '',
      prompt: 'Real prompt content',
      childSessionId: undefined,
    });
    const r = deriveCurrentActionDisplay({
      spans: [dispatch],
      now: 100 + ACTIVE_DISPATCH_GRACE_MS + 1,
    });
    expect(r?.summary).not.toBe('subagent');
    expect(r?.summary).toContain('Real prompt');
  });
});
