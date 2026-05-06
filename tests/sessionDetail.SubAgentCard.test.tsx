import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SubAgentCard } from '../src/replay/SubAgentCard';
import type { SubAgentDerived } from '../src/replay/selectors/deriveSubAgents';

const NOW = 1_700_000_000_000;

const base: SubAgentDerived = {
  id: 'd1',
  title: 'Implement OAuth refresh',
  agentType: 'dev',
  taskDescription: 'Implement OAuth refresh path with backoff',
  status: 'active',
  lastActivityAt: NOW - 5_000,
  filesTouched: ['/x/src/auth/token.ts', '/x/src/auth/oauth.ts'],
  spans: [],
};

describe('SubAgentCard', () => {
  it('renders title, agentType, status badge, and task description', () => {
    render(<SubAgentCard subAgent={base} now={NOW} />);
    expect(screen.getByTestId('sub-agent-card')).toBeInTheDocument();
    expect(screen.getByTestId('card-title').textContent).toBe('Implement OAuth refresh');
    expect(screen.getByTestId('card-agent-type').textContent).toMatch(/dev/);
    expect(screen.getByTestId('card-status').getAttribute('data-status')).toBe('active');
  });

  it('renders top-3 file rows with left-ellipsis class', () => {
    const sa = {
      ...base,
      filesTouched: ['/a/b/c/one.ts', '/a/b/c/two.ts', '/a/b/c/three.ts', '/a/b/c/four.ts'],
    };
    render(<SubAgentCard subAgent={sa} now={NOW} />);
    const rows = screen.getAllByTestId('card-file-row');
    expect(rows).toHaveLength(3);
    expect(rows[0].className).toMatch(/file-left-ellipsis/);
    expect(screen.getByTestId('card-file-more').textContent).toMatch(/\+ ?1 more/);
  });

  it('does not render +N more chip when ≤3 files', () => {
    render(<SubAgentCard subAgent={{ ...base, filesTouched: ['/x/a.ts'] }} now={NOW} />);
    expect(screen.queryByTestId('card-file-more')).toBeNull();
  });

  it('renders STUCK card with NO ACTIVITY label and stuck class', () => {
    const sa: SubAgentDerived = {
      ...base,
      status: 'stuck',
      lastActivityAt: NOW - 134_000, // 2m14s
    };
    render(<SubAgentCard subAgent={sa} now={NOW} />);
    expect(screen.getByTestId('card-status').getAttribute('data-status')).toBe('stuck');
    expect(screen.getByTestId('card-no-activity').textContent).toMatch(/NO ACTIVITY/);
    expect(screen.getByTestId('sub-agent-card').className).toMatch(/sub-agent-card-stuck/);
  });

  it('renders FAILED variant with failed class', () => {
    render(<SubAgentCard subAgent={{ ...base, status: 'failed' }} now={NOW} />);
    expect(screen.getByTestId('sub-agent-card').className).toMatch(/sub-agent-card-failed/);
  });

  it('renders compact variant with single line', () => {
    render(<SubAgentCard subAgent={base} now={NOW} compact />);
    const card = screen.getByTestId('sub-agent-card');
    expect(card.className).toMatch(/sub-agent-card-compact/);
    // compact hides the file mini-list
    expect(screen.queryByTestId('card-file-row')).toBeNull();
  });

  it('shows ordinal "<agentType> #N" fallback when agentType present but title missing', () => {
    // SubAgentCard does not derive titles itself — it just renders what
    // deriveSubAgents gave it. Sanity check that an ordinal title renders verbatim.
    render(
      <SubAgentCard
        subAgent={{ ...base, title: 'dev #3', agentType: 'dev' }}
        now={NOW}
      />,
    );
    expect(screen.getByTestId('card-title').textContent).toBe('dev #3');
  });

  it('renders an Open in Replay button', () => {
    render(<SubAgentCard subAgent={base} now={NOW} />);
    expect(screen.getByTestId('card-open-replay')).toBeInTheDocument();
  });

  it('compact variant: clicking the card body invokes onSelect (B3a / AC13)', () => {
    const onSelect = vi.fn();
    render(<SubAgentCard subAgent={base} now={NOW} compact onSelect={onSelect} />);
    fireEvent.click(screen.getByTestId('sub-agent-card'));
    expect(onSelect).toHaveBeenCalledWith('d1');
  });

  it('compact variant: clicking the open button does NOT also fire onSelect (AC14)', () => {
    const onSelect = vi.fn();
    const onOpenReplay = vi.fn();
    render(
      <SubAgentCard
        subAgent={base}
        now={NOW}
        compact
        onSelect={onSelect}
        onOpenReplay={onOpenReplay}
      />,
    );
    fireEvent.click(screen.getByTestId('card-open-replay'));
    expect(onOpenReplay).toHaveBeenCalledWith('d1');
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('passes title-source as a tooltip when provided via prop', () => {
    render(
      <SubAgentCard subAgent={base} now={NOW} titleSource="user-message" />,
    );
    const t = screen.getByTestId('card-title');
    expect(t.getAttribute('title')).toMatch(/first user message|First user message/i);
  });
});
