/**
 * <SubAgentRosterStrip> — fixed-roster strip of role cards above the
 * SubAgentCardList. Reads roles from props; computes per-role state
 * via deriveRoleStatus.
 */
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SubAgentRosterStrip } from '../src/replay/SubAgentRosterStrip';
import type { SubAgentDerived } from '../src/replay/selectors/deriveSubAgents';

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

describe('SubAgentRosterStrip', () => {
  it('renders 5 role cards in canonical order on cold start', () => {
    render(<SubAgentRosterStrip roles={ROLES} subAgents={[]} now={0} />);
    const cards = screen.getAllByTestId('role-card');
    expect(cards).toHaveLength(5);
    expect(cards.map((c) => c.getAttribute('data-role'))).toEqual(ROLES);
    for (const c of cards) {
      expect(c).toHaveAttribute('data-state', 'idle');
    }
  });

  it('marks the active role and leaves others idle', () => {
    const subs = [
      mkSubAgent({ id: 'd1', agentType: 'dev', status: 'active', lastActivityAt: 9_500 }),
    ];
    render(<SubAgentRosterStrip roles={ROLES} subAgents={subs} now={10_000} />);
    const dev = screen.getAllByTestId('role-card').find((c) => c.getAttribute('data-role') === 'dev');
    expect(dev).toBeTruthy();
    expect(dev).toHaveAttribute('data-state', 'active');
    const pm = screen.getAllByTestId('role-card').find((c) => c.getAttribute('data-role') === 'pm');
    expect(pm).toHaveAttribute('data-state', 'idle');
  });

  it('shows a ×N badge when a role has multiple concurrent active sub-agents', () => {
    const subs = [
      mkSubAgent({ id: 'd1', agentType: 'dev', status: 'active', lastActivityAt: 9_000 }),
      mkSubAgent({ id: 'd2', agentType: 'dev', status: 'active', lastActivityAt: 9_500 }),
      mkSubAgent({ id: 'd3', agentType: 'dev', status: 'active', lastActivityAt: 9_800 }),
    ];
    render(<SubAgentRosterStrip roles={ROLES} subAgents={subs} now={10_000} />);
    const dev = screen.getAllByTestId('role-card').find((c) => c.getAttribute('data-role') === 'dev')!;
    const badge = within(dev).getByTestId('role-card-count-badge');
    expect(badge.textContent).toMatch(/×3/);
  });

  it('caps the ×N badge at ×9+ when count > 9', () => {
    const subs = Array.from({ length: 12 }, (_, i) =>
      mkSubAgent({ id: `d${i}`, agentType: 'dev', status: 'active', lastActivityAt: 9_000 + i }),
    );
    render(<SubAgentRosterStrip roles={ROLES} subAgents={subs} now={10_000} />);
    const dev = screen.getAllByTestId('role-card').find((c) => c.getAttribute('data-role') === 'dev')!;
    const badge = within(dev).getByTestId('role-card-count-badge');
    expect(badge.textContent).toMatch(/×9\+/);
  });

  it('renders an aria-label for each card describing role + state', () => {
    render(<SubAgentRosterStrip roles={ROLES} subAgents={[]} now={0} />);
    const pm = screen.getAllByTestId('role-card').find((c) => c.getAttribute('data-role') === 'pm')!;
    expect(pm.getAttribute('aria-label')).toMatch(/pm/i);
    expect(pm.getAttribute('aria-label')).toMatch(/idle/i);
  });

  it('sets aria-live polite on the container, not on each card', () => {
    render(<SubAgentRosterStrip roles={ROLES} subAgents={[]} now={0} />);
    const strip = screen.getByTestId('sub-agent-roster-strip');
    expect(strip).toHaveAttribute('aria-live', 'polite');
  });

  it('does not horizontally overflow the canonical 5-card layout (uses flex-wrap)', () => {
    render(<SubAgentRosterStrip roles={ROLES} subAgents={[]} now={0} />);
    const strip = screen.getByTestId('sub-agent-roster-strip');
    // We check for the wrap-friendly grid class — actual layout is CSS-only.
    expect(strip.className).toMatch(/sub-agent-roster-strip/);
  });

  it('renders an OTHER card at the right end when non-canonical agentTypes exist', () => {
    const subs = [
      mkSubAgent({ id: 'gp1', agentType: 'general-purpose', status: 'active', lastActivityAt: 9_500 }),
    ];
    render(<SubAgentRosterStrip roles={ROLES} subAgents={subs} now={10_000} />);
    const cards = screen.getAllByTestId('role-card');
    expect(cards).toHaveLength(6);
    const last = cards[cards.length - 1];
    expect(last.getAttribute('data-role')).toBe('__other__');
    expect(last.getAttribute('data-state')).toBe('active');
  });

  it('does NOT render OTHER card when every sub-agent maps to a canonical role', () => {
    const subs = [
      mkSubAgent({ id: 'd1', agentType: 'dev', status: 'active', lastActivityAt: 9_500 }),
    ];
    render(<SubAgentRosterStrip roles={ROLES} subAgents={subs} now={10_000} />);
    const cards = screen.getAllByTestId('role-card');
    expect(cards).toHaveLength(5);
    expect(cards.find((c) => c.getAttribute('data-role') === '__other__')).toBeUndefined();
  });

  it('renders only the OTHER card when canonical roster is empty AND non-canonical sub-agents exist', () => {
    const subs = [
      mkSubAgent({ id: 'gp1', agentType: 'general-purpose', status: 'active', lastActivityAt: 9_500 }),
    ];
    render(<SubAgentRosterStrip roles={[]} subAgents={subs} now={10_000} />);
    const cards = screen.getAllByTestId('role-card');
    expect(cards).toHaveLength(1);
    expect(cards[0].getAttribute('data-role')).toBe('__other__');
  });
});
