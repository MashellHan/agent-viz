import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AgentIsland } from '../src/replay/overview/AgentIsland';
import type { OverviewChild, OverviewModel } from '../src/replay/selectors/deriveOverviewModel';

const NOW = 1_700_000_000_000;

function mkChild(id: string, o: Partial<OverviewChild> = {}): OverviewChild {
  return {
    id,
    kind: 'subagent_dispatch',
    agentType: 'dev',
    filesTouchedCount: 0,
    lastActivity: NOW - 5_000,
    status: 'active',
    nestedCount: 0,
    ...o,
  };
}

function mkModel(state: OverviewModel['state'], children: OverviewChild[] = []): OverviewModel {
  return {
    mainAgent: {},
    children,
    state,
  };
}

describe('AgentIsland — chrome + container', () => {
  it('renders with stable testid + role=region + data-state', () => {
    render(<AgentIsland model={mkModel('solo')} now={NOW} />);
    const island = screen.getByTestId('agent-island');
    expect(island).toBeInTheDocument();
    expect(island.getAttribute('role')).toBe('region');
    expect(island.getAttribute('data-state')).toBe('solo');
  });

  it('always renders the main card even with zero children (AC7)', () => {
    render(<AgentIsland model={mkModel('solo')} now={NOW} />);
    expect(screen.getByTestId('island-main-card')).toBeInTheDocument();
    expect(screen.queryByTestId('agent-island-children')).toBeNull();
  });

  it('renders one IslandSubCard per child in Constellation', () => {
    const model = mkModel('constellation', [
      mkChild('a'),
      mkChild('b'),
      mkChild('c'),
    ]);
    render(<AgentIsland model={model} now={NOW} />);
    const children = screen.getByTestId('agent-island-children');
    expect(children.getAttribute('data-count')).toBe('3');
    expect(screen.getAllByTestId('island-sub-card')).toHaveLength(3);
  });

  it('applies kind-tinted background via --island-tint when main has a current tool', () => {
    const model: OverviewModel = {
      ...mkModel('solo'),
      mainAgent: {
        currentTool: {
          spanId: 't1',
          kind: 'mcp_tool_call',
          startedAt: NOW - 100,
        },
      },
    };
    render(<AgentIsland model={model} now={NOW} />);
    const island = screen.getByTestId('agent-island');
    const tint = island.style.getPropertyValue('--island-tint');
    expect(tint).toMatch(/^rgba\(/);
    // mcp_tool_call hex 64D2FF — assert at least the R component.
    expect(tint).toContain('100');
  });

  it('renders all sub-cards in Cluster state (Pass C — dendrogram grid)', () => {
    const model = mkModel(
      'cluster',
      Array.from({ length: 6 }, (_, i) => mkChild(`s${i}`)),
    );
    render(<AgentIsland model={model} now={NOW} />);
    // Pass C replaces the placeholder with real cluster cards.
    expect(screen.queryByTestId('agent-island-cluster-placeholder')).toBeNull();
    expect(screen.getAllByTestId('island-sub-card')).toHaveLength(6);
    const children = screen.getByTestId('agent-island-children');
    expect(children.className).toContain('agent-island__children-cluster');
  });

  it('Many state caps visible cards at 8 and renders an overflow pill (Pass C)', () => {
    const model = mkModel(
      'many',
      Array.from({ length: 22 }, (_, i) =>
        mkChild(`m${i}`, { lastActivity: NOW - i * 1000 }),
      ),
    );
    render(<AgentIsland model={model} now={NOW} />);
    expect(screen.getAllByTestId('island-sub-card')).toHaveLength(8);
    const pill = screen.getByTestId('island-overflow-pill');
    expect(pill.textContent).toContain('14');
  });

  it('keeps stable layoutId across topology swap so existing children are not dismounted', () => {
    // Re-rendering with the same child id should reuse the same DOM node
    // (the framer-motion `layoutId` is set to the child id internally).
    const before = mkModel('constellation', [mkChild('a'), mkChild('b')]);
    const { rerender } = render(<AgentIsland model={before} now={NOW} />);
    const beforeIds = screen
      .getAllByTestId('island-sub-card')
      .map((n) => n.getAttribute('aria-label'));
    const after = mkModel('constellation', [mkChild('a'), mkChild('b'), mkChild('c')]);
    rerender(<AgentIsland model={after} now={NOW} />);
    const afterIds = screen
      .getAllByTestId('island-sub-card')
      .map((n) => n.getAttribute('aria-label'));
    // Both pre-existing children survive (their aria-labels still appear).
    for (const lbl of beforeIds) {
      expect(afterIds).toContain(lbl);
    }
    expect(afterIds).toHaveLength(3);
  });

  it('main card always carries layoutId="main" (so topology swap does NOT dismount it — AC28)', () => {
    // This is enforced via Framer Motion's layoutId; we proxy-test by
    // confirming that a re-render with a *new* main-agent state still
    // surfaces the same singleton main card test-id (no second copy).
    const before: OverviewModel = { ...mkModel('solo'), mainAgent: {} };
    const { rerender } = render(<AgentIsland model={before} now={NOW} />);
    expect(screen.getAllByTestId('island-main-card')).toHaveLength(1);
    const after: OverviewModel = {
      ...mkModel('constellation', [mkChild('x')]),
      mainAgent: {
        currentTool: { spanId: 't', kind: 'bash', startedAt: NOW },
      },
    };
    rerender(<AgentIsland model={after} now={NOW} />);
    expect(screen.getAllByTestId('island-main-card')).toHaveLength(1);
  });
});
