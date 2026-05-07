/**
 * deriveRoleStatus — pure mapping: (roles, subAgents, now) →
 *   Map<role, { state, lastSeenAt, currentAction?, count }>.
 *
 * State machine (per spec / 02-design):
 *   - active            : >=1 subagent for this role with no return yet (and parent live timing)
 *   - error             : most recent return for this role had ok=false
 *   - recently-finished : most recent return ok=true AND now - returnTs < 30_000
 *   - idle              : everything else
 *
 * Cool-down: a role enters `recently-finished` at t=0 (return ts) and stays
 * there until now - returnTs >= 30_000 (28s hold + 2s fade owned by CSS).
 *
 * Mapping subagent → role: case-insensitive exact match on `agentType`
 * against the canonical roster. Subagents whose role can't be inferred
 * are simply ignored by this selector (they remain visible in
 * <SubAgentCardList>).
 */
import { describe, expect, it } from 'vitest';
import { deriveRoleStatus } from '../src/replay/selectors/deriveRoleStatus';
import type { SubAgentDerived } from '../src/replay/selectors/deriveSubAgents';
import type { Span } from '../src/types/agent';

const ROLES = ['pm', 'designer', 'dev', 'qa', 'reviewer'];

function mkSubAgent(p: Partial<SubAgentDerived> & { id: string; agentType: string }): SubAgentDerived {
  return {
    id: p.id,
    title: p.title ?? `${p.agentType} task`,
    agentType: p.agentType,
    ordinal: p.ordinal ?? 1,
    taskDescription: p.taskDescription ?? '',
    status: p.status ?? 'active',
    lastActivityAt: p.lastActivityAt ?? 1_000,
    filesTouched: p.filesTouched ?? [],
    spans: p.spans ?? [],
  };
}

const bashSpan = (ts: number, command: string, sessionId = 'child'): Span => ({
  id: `b-${ts}`,
  sessionId,
  timestamp: ts,
  isSidechain: false,
  action: { kind: 'bash', command, timedOut: false },
  raw: {},
});

describe('deriveRoleStatus', () => {
  it('returns idle for every role when there are zero sub-agents', () => {
    const m = deriveRoleStatus(ROLES, [], 10_000);
    expect(m.size).toBe(5);
    for (const r of ROLES) {
      expect(m.get(r)?.state).toBe('idle');
      expect(m.get(r)?.count).toBe(0);
    }
  });

  it('marks a role as active when it has an in-flight sub-agent', () => {
    const subs = [
      mkSubAgent({ id: 'sa1', agentType: 'pm', status: 'active', lastActivityAt: 9_500 }),
    ];
    const m = deriveRoleStatus(ROLES, subs, 10_000);
    expect(m.get('pm')?.state).toBe('active');
    expect(m.get('pm')?.count).toBe(1);
    expect(m.get('designer')?.state).toBe('idle');
  });

  it('case-insensitive exact match against the roster', () => {
    const subs = [
      mkSubAgent({ id: 'sa1', agentType: 'PM', status: 'active', lastActivityAt: 9_500 }),
    ];
    const m = deriveRoleStatus(ROLES, subs, 10_000);
    expect(m.get('pm')?.state).toBe('active');
  });

  it('ignores sub-agents whose role does not match the roster', () => {
    const subs = [
      mkSubAgent({ id: 'sa1', agentType: 'ad-hoc-helper', status: 'active', lastActivityAt: 9_500 }),
    ];
    const m = deriveRoleStatus(ROLES, subs, 10_000);
    for (const r of ROLES) {
      expect(m.get(r)?.state).toBe('idle');
    }
  });

  it('marks recently-finished within the 30s cool-down window', () => {
    const returnTs = 9_000;
    const subs = [
      mkSubAgent({
        id: 'sa1',
        agentType: 'designer',
        status: 'done',
        lastActivityAt: returnTs,
        spans: [
          {
            id: 'r',
            sessionId: 'child',
            timestamp: returnTs,
            isSidechain: false,
            action: { kind: 'subagent_return', parentSpanId: 'p', ok: true },
            raw: {},
          },
        ],
      }),
    ];
    // 5s after return — still in cool-down.
    const m = deriveRoleStatus(ROLES, subs, returnTs + 5_000);
    expect(m.get('designer')?.state).toBe('recently-finished');
  });

  it('drops out of recently-finished at exactly 30s', () => {
    const returnTs = 0;
    const subs = [
      mkSubAgent({
        id: 'sa1',
        agentType: 'designer',
        status: 'done',
        lastActivityAt: returnTs,
        spans: [
          {
            id: 'r',
            sessionId: 'child',
            timestamp: returnTs,
            isSidechain: false,
            action: { kind: 'subagent_return', parentSpanId: 'p', ok: true },
            raw: {},
          },
        ],
      }),
    ];
    const m = deriveRoleStatus(ROLES, subs, 30_000);
    expect(m.get('designer')?.state).toBe('idle');
  });

  it('marks role as error when most recent return was failed', () => {
    const returnTs = 1_000;
    const subs = [
      mkSubAgent({
        id: 'sa1',
        agentType: 'qa',
        status: 'failed',
        lastActivityAt: returnTs,
        spans: [
          {
            id: 'r',
            sessionId: 'child',
            timestamp: returnTs,
            isSidechain: false,
            action: { kind: 'subagent_return', parentSpanId: 'p', ok: false },
            raw: {},
          },
        ],
      }),
    ];
    const m = deriveRoleStatus(ROLES, subs, 5_000);
    expect(m.get('qa')?.state).toBe('error');
  });

  it('counts multiple concurrent active sub-agents for a role', () => {
    const subs = [
      mkSubAgent({ id: 'd1', agentType: 'dev', status: 'active', lastActivityAt: 9_000 }),
      mkSubAgent({ id: 'd2', agentType: 'dev', status: 'active', lastActivityAt: 9_500 }),
      mkSubAgent({ id: 'd3', agentType: 'dev', status: 'active', lastActivityAt: 9_800 }),
    ];
    const m = deriveRoleStatus(ROLES, subs, 10_000);
    expect(m.get('dev')?.state).toBe('active');
    expect(m.get('dev')?.count).toBe(3);
  });

  it('exposes a currentAction summary for active roles from the most-recent visible span', () => {
    const subs = [
      mkSubAgent({
        id: 'sa1',
        agentType: 'dev',
        status: 'active',
        lastActivityAt: 5_000,
        spans: [bashSpan(4_500, 'bun run typecheck'), bashSpan(5_000, 'bun test')],
      }),
    ];
    const m = deriveRoleStatus(ROLES, subs, 10_000);
    const dev = m.get('dev');
    expect(dev?.state).toBe('active');
    expect(dev?.currentAction?.kind).toBe('bash');
    expect(dev?.currentAction?.summary).toContain('bun test');
  });

  it('active wins over recently-finished if a fresh dispatch overlaps a recent return', () => {
    const subs = [
      mkSubAgent({
        id: 'old',
        agentType: 'pm',
        status: 'done',
        lastActivityAt: 1_000,
        spans: [
          {
            id: 'r',
            sessionId: 'child',
            timestamp: 1_000,
            isSidechain: false,
            action: { kind: 'subagent_return', parentSpanId: 'p', ok: true },
            raw: {},
          },
        ],
      }),
      mkSubAgent({ id: 'new', agentType: 'pm', status: 'active', lastActivityAt: 5_000 }),
    ];
    const m = deriveRoleStatus(ROLES, subs, 5_500);
    expect(m.get('pm')?.state).toBe('active');
  });
});
