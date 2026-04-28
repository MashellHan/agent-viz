import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { IslandSubCard } from '../src/replay/overview/IslandSubCard';
import type { OverviewChild } from '../src/replay/selectors/deriveOverviewModel';

const NOW = 1_700_000_000_000;

function mkChild(o: Partial<OverviewChild> = {}): OverviewChild {
  return {
    id: 'sub-1',
    kind: 'subagent_dispatch',
    agentType: 'dev',
    currentTool: undefined,
    currentFile: undefined,
    filesTouchedCount: 0,
    lastActivity: NOW - 12_000,
    status: 'active',
    nestedCount: 0,
    ...o,
  };
}

describe('IslandSubCard — default', () => {
  it('renders with status data attribute and stable testid', () => {
    render(<IslandSubCard child={mkChild()} now={NOW} />);
    const card = screen.getByTestId('island-sub-card');
    expect(card).toBeInTheDocument();
    expect(card.getAttribute('data-status')).toBe('active');
    expect(card.getAttribute('data-compact')).toBeNull();
  });

  it('renders compact mode when compact prop is true', () => {
    render(<IslandSubCard child={mkChild()} now={NOW} compact />);
    const card = screen.getByTestId('island-sub-card');
    expect(card.getAttribute('data-compact')).toBe('true');
  });

  it('renders status chip with text label (not just color) for accessibility', () => {
    render(<IslandSubCard child={mkChild({ status: 'stuck' })} now={NOW} />);
    const status = screen.getByTestId('sub-card-status');
    expect(within(status).getByText('STUCK')).toBeInTheDocument();
  });

  it('renders current-tool line including KindIcon and primaryArg', () => {
    render(
      <IslandSubCard
        child={mkChild({
          currentTool: {
            spanId: 't1',
            kind: 'file_edit',
            primaryArg: 'src/auth/token.ts',
            startedAt: NOW - 1000,
          },
        })}
        now={NOW}
      />,
    );
    const tool = screen.getByTestId('sub-card-tool');
    expect(tool.textContent).toContain('EDIT');
    expect(tool.textContent).toContain('token.ts');
  });

  it('renders thinking… when no current tool', () => {
    render(<IslandSubCard child={mkChild()} now={NOW} />);
    expect(screen.getByTestId('sub-card-tool').textContent).toContain('thinking');
  });

  it('renders files-touched count with correct pluralisation', () => {
    const { rerender } = render(
      <IslandSubCard child={mkChild({ filesTouchedCount: 1 })} now={NOW} />,
    );
    expect(screen.getByTestId('sub-card-files-count').textContent).toBe('1 file');
    rerender(<IslandSubCard child={mkChild({ filesTouchedCount: 4 })} now={NOW} />);
    expect(screen.getByTestId('sub-card-files-count').textContent).toBe('4 files');
  });

  it('renders relative last-activity time', () => {
    render(<IslandSubCard child={mkChild({ lastActivity: NOW - 12_000 })} now={NOW} />);
    expect(screen.getByTestId('sub-card-relage').textContent).toMatch(/12s ago/);
  });

  it('aria-label summarises kind, status, current tool', () => {
    render(
      <IslandSubCard
        child={mkChild({
          status: 'active',
          currentTool: {
            spanId: 't1',
            kind: 'file_edit',
            primaryArg: 'token.ts',
            startedAt: NOW - 500,
          },
        })}
        now={NOW}
      />,
    );
    const card = screen.getByTestId('island-sub-card');
    const label = card.getAttribute('aria-label') ?? '';
    expect(label.toLowerCase()).toContain('dev');
    expect(label.toLowerCase()).toContain('active');
    expect(label.toLowerCase()).toContain('edit');
  });
});
