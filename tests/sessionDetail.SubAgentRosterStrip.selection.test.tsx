/**
 * SubAgentRosterStrip — click → setSelection({kind:'agent'}) when exactly
 * one active dispatch exists for the role; no-op for 0 or ≥2 instances.
 */
import { describe, expect, it, beforeEach } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import { SubAgentRosterStrip } from '../src/replay/SubAgentRosterStrip';
import { useReplayStore } from '../src/replay/store';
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
    spans: p.spans ?? [
      { id: p.id, sessionId: 's', timestamp: 0, isSidechain: false, action: { kind: 'user_message', text: 'x', isMeta: false }, raw: {} } as any,
    ],
  };
}

beforeEach(() => {
  useReplayStore.setState({ selection: null });
});

const ROLES = ['pm', 'designer', 'dev', 'qa', 'reviewer'];

describe('SubAgentRosterStrip — click selection wiring', () => {
  it('clicking a role with exactly one active instance sets agent selection', () => {
    const subs = [mk({ id: 'd1', agentType: 'dev', status: 'active' })];
    const { getAllByTestId } = render(
      <SubAgentRosterStrip roles={ROLES} subAgents={subs} now={2_000} />,
    );
    const devCard = getAllByTestId('role-card').find(
      (c) => c.getAttribute('data-role') === 'dev',
    )!;
    fireEvent.click(devCard);
    const sel = useReplayStore.getState().selection;
    expect(sel).toEqual({ kind: 'agent', sessionId: 's', agentId: 'd1' });
  });

  it('clicking a role with zero active instances is a no-op', () => {
    const { getAllByTestId } = render(
      <SubAgentRosterStrip roles={ROLES} subAgents={[]} now={0} />,
    );
    const pm = getAllByTestId('role-card').find((c) => c.getAttribute('data-role') === 'pm')!;
    fireEvent.click(pm);
    expect(useReplayStore.getState().selection).toBeNull();
  });

  it('clicking a role with multiple active instances is a no-op', () => {
    const subs = [
      mk({ id: 'd1', agentType: 'dev', status: 'active' }),
      mk({ id: 'd2', agentType: 'dev', status: 'active' }),
    ];
    const { getAllByTestId } = render(
      <SubAgentRosterStrip roles={ROLES} subAgents={subs} now={2_000} />,
    );
    const devCard = getAllByTestId('role-card').find(
      (c) => c.getAttribute('data-role') === 'dev',
    )!;
    fireEvent.click(devCard);
    expect(useReplayStore.getState().selection).toBeNull();
  });
});
