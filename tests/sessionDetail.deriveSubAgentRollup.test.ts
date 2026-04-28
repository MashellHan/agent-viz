import { describe, expect, it } from 'vitest';
import {
  deriveSubAgentRollup,
  type SubAgentDerived,
} from '../src/replay/selectors/deriveSubAgents';

const sa = (id: string, status: SubAgentDerived['status']): SubAgentDerived => ({
  id,
  title: id,
  agentType: 'dev',
  taskDescription: '',
  status,
  lastActivityAt: 0,
  filesTouched: [],
  spans: [],
});

describe('deriveSubAgentRollup', () => {
  it('returns all-zero buckets on empty input', () => {
    expect(deriveSubAgentRollup([])).toEqual({
      active: 0,
      done: 0,
      failed: 0,
      stuck: 0,
      idle: 0,
    });
  });

  it('counts each bucket independently', () => {
    expect(
      deriveSubAgentRollup([
        sa('a', 'active'),
        sa('b', 'active'),
        sa('c', 'done'),
        sa('d', 'failed'),
        sa('e', 'stuck'),
        sa('f', 'idle'),
      ]),
    ).toEqual({ active: 2, done: 1, failed: 1, stuck: 1, idle: 1 });
  });

  it('sum equals input length', () => {
    const list = [sa('a', 'active'), sa('b', 'stuck'), sa('c', 'done')];
    const r = deriveSubAgentRollup(list);
    expect(r.active + r.done + r.failed + r.stuck + r.idle).toBe(list.length);
  });

  it('handles all-active', () => {
    const list = Array.from({ length: 5 }, (_, i) => sa(`a${i}`, 'active'));
    expect(deriveSubAgentRollup(list).active).toBe(5);
  });

  it('handles all-failed', () => {
    const list = Array.from({ length: 3 }, (_, i) => sa(`f${i}`, 'failed'));
    expect(deriveSubAgentRollup(list).failed).toBe(3);
  });

  it('counts done & stuck together', () => {
    const r = deriveSubAgentRollup([
      sa('a', 'done'),
      sa('b', 'done'),
      sa('c', 'stuck'),
    ]);
    expect(r.done).toBe(2);
    expect(r.stuck).toBe(1);
  });
});
