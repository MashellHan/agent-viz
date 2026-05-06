import { render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SubAgentsTier } from '../src/replay/SubAgentsTier';
import { SubAgentRollup } from '../src/replay/SubAgentRollup';
import { SubAgentRosterStrip } from '../src/replay/SubAgentRosterStrip';
import { SubAgentCardList } from '../src/replay/SubAgentCardList';
import { useReplayStore } from '../src/replay/store';
import type { SubAgentDerived } from '../src/replay/selectors/deriveSubAgents';

const sa = (id: string, status: SubAgentDerived['status']): SubAgentDerived => ({
  id,
  title: id,
  agentType: 'dev',
  ordinal: 1,
  taskDescription: '',
  status,
  lastActivityAt: 0,
  filesTouched: [],
  spans: [],
});

function reset() {
  useReplayStore.setState({ subAgentStatusFilter: null, selectedSessionId: null });
}

const ROLES = ['pm', 'designer', 'dev', 'qa', 'reviewer'];

describe('SubAgentsTier — replay-two-tier-layout', () => {
  beforeEach(reset);
  afterEach(reset);

  it('renders a tier container with data-testid="sub-agents-tier"', () => {
    render(
      <SubAgentsTier>
        <SubAgentRollup subAgents={[]} />
        <SubAgentRosterStrip roles={ROLES} subAgents={[]} now={0} />
        <SubAgentCardList subAgents={[]} now={0} />
      </SubAgentsTier>,
    );
    expect(screen.getByTestId('sub-agents-tier')).toBeInTheDocument();
  });

  it('contains rollup, roster strip, and card list as descendants', () => {
    const subAgents = [sa('a', 'active')];
    render(
      <SubAgentsTier>
        <SubAgentRollup subAgents={subAgents} />
        <SubAgentRosterStrip roles={ROLES} subAgents={subAgents} now={0} />
        <SubAgentCardList subAgents={subAgents} now={0} />
      </SubAgentsTier>,
    );
    const tier = screen.getByTestId('sub-agents-tier');
    expect(within(tier).getByTestId('sub-agent-rollup')).toBeInTheDocument();
    expect(within(tier).getByTestId('sub-agent-roster-strip')).toBeInTheDocument();
    expect(within(tier).getByTestId('sub-agent-card-list')).toBeInTheDocument();
  });

  it('renders a tier header with literal "SUB-AGENTS" text', () => {
    render(
      <SubAgentsTier>
        <SubAgentRollup subAgents={[]} />
        <SubAgentRosterStrip roles={ROLES} subAgents={[]} now={0} />
        <SubAgentCardList subAgents={[]} now={0} />
      </SubAgentsTier>,
    );
    const header = screen.getByTestId('sub-agents-tier-header');
    expect(header).toBeInTheDocument();
    expect(header.textContent).toContain('SUB-AGENTS');
  });

  it('header is the first child of the tier container (AC10)', () => {
    render(
      <SubAgentsTier>
        <SubAgentRollup subAgents={[]} />
        <SubAgentRosterStrip roles={ROLES} subAgents={[]} now={0} />
        <SubAgentCardList subAgents={[]} now={0} />
      </SubAgentsTier>,
    );
    const tier = screen.getByTestId('sub-agents-tier');
    expect(tier.firstElementChild?.getAttribute('data-testid')).toBe(
      'sub-agents-tier-header',
    );
  });

  it('uses <section> with aria-labelledby pointing at the header label id', () => {
    render(
      <SubAgentsTier>
        <SubAgentRollup subAgents={[]} />
        <SubAgentRosterStrip roles={ROLES} subAgents={[]} now={0} />
        <SubAgentCardList subAgents={[]} now={0} />
      </SubAgentsTier>,
    );
    const tier = screen.getByTestId('sub-agents-tier');
    expect(tier.tagName).toBe('SECTION');
    const labelledBy = tier.getAttribute('aria-labelledby');
    expect(labelledBy).toBeTruthy();
    expect(document.getElementById(labelledBy!)?.textContent).toContain(
      'SUB-AGENTS',
    );
  });

  it('carries the .tier and .sub-agents-tier classes for descendant CSS overrides', () => {
    render(
      <SubAgentsTier>
        <SubAgentRollup subAgents={[]} />
        <SubAgentRosterStrip roles={ROLES} subAgents={[]} now={0} />
        <SubAgentCardList subAgents={[]} now={0} />
      </SubAgentsTier>,
    );
    const tier = screen.getByTestId('sub-agents-tier');
    expect(tier.classList.contains('tier')).toBe(true);
    expect(tier.classList.contains('sub-agents-tier')).toBe(true);
  });
});
