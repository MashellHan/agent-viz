/**
 * deriveRoleToActiveDispatch — pure mapping role→ active dispatch span ids.
 *
 * Used by SubAgentRosterStrip's click handler to decide:
 *   - exactly 1 active instance → setSelection({kind:'agent', agentId})
 *   - 0 or ≥2 active instances → no-op (deferred to future picker UI)
 */
import { describe, expect, it } from 'vitest';
import { deriveRoleToActiveDispatch } from '../src/replay/selectors/deriveRoleToActiveDispatch';
import type { SubAgentDerived } from '../src/replay/selectors/deriveSubAgents';

function mk(p: Partial<SubAgentDerived> & { id: string; agentType: string }): SubAgentDerived {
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

describe('deriveRoleToActiveDispatch', () => {
  it('returns empty arrays for unknown roles', () => {
    const m = deriveRoleToActiveDispatch(['pm', 'dev'], []);
    expect(m.get('pm')).toEqual([]);
    expect(m.get('dev')).toEqual([]);
  });

  it('lists single active dispatch under its role', () => {
    const subs = [mk({ id: 'd1', agentType: 'dev', status: 'active' })];
    const m = deriveRoleToActiveDispatch(['dev'], subs);
    expect(m.get('dev')).toEqual(['d1']);
  });

  it('counts stuck instances as live (active)', () => {
    const subs = [mk({ id: 'd1', agentType: 'dev', status: 'stuck' })];
    const m = deriveRoleToActiveDispatch(['dev'], subs);
    expect(m.get('dev')).toEqual(['d1']);
  });

  it('omits done / failed / idle from the active list', () => {
    const subs = [
      mk({ id: 'd1', agentType: 'dev', status: 'done' }),
      mk({ id: 'd2', agentType: 'dev', status: 'failed' }),
      mk({ id: 'd3', agentType: 'dev', status: 'idle' }),
    ];
    const m = deriveRoleToActiveDispatch(['dev'], subs);
    expect(m.get('dev')).toEqual([]);
  });

  it('returns multiple ids when multiple instances are active', () => {
    const subs = [
      mk({ id: 'd1', agentType: 'dev', status: 'active' }),
      mk({ id: 'd2', agentType: 'dev', status: 'active' }),
    ];
    const m = deriveRoleToActiveDispatch(['dev'], subs);
    expect(m.get('dev')!.sort()).toEqual(['d1', 'd2']);
  });

  it('matches role names case-insensitively', () => {
    const subs = [mk({ id: 'q1', agentType: 'QA', status: 'active' })];
    const m = deriveRoleToActiveDispatch(['qa'], subs);
    expect(m.get('qa')).toEqual(['q1']);
  });
});
