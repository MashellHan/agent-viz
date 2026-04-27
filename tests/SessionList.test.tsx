import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SessionList } from '../src/components/SessionList';
import type { Session } from '../src/types/agent';

function mkSession(o: Partial<Session> = {}): Session {
  return {
    id: 's1',
    source: 'claude-code',
    cwd: '/Users/me/project',
    gitBranch: 'main',
    startedAt: Date.now() - 60_000,
    lastActivityAt: Date.now() - 5_000,
    spanCount: 12,
    unparsedCount: 0,
    filePath: '/tmp/s1.jsonl',
    ...o,
  };
}

describe('SessionList', () => {
  it('renders a row per session and shows derived state', () => {
    const sessions = [
      mkSession({ id: 'live1', lastActivityAt: Date.now() - 1_000 }),
      mkSession({
        id: 'idle1',
        cwd: '/Users/me/old',
        lastActivityAt: Date.now() - 5 * 60_000,
      }),
      mkSession({
        id: 'ended1',
        cwd: '/Users/me/ancient',
        lastActivityAt: Date.now() - 2 * 24 * 60 * 60_000,
      }),
    ];
    render(<SessionList sessions={sessions} selectedId={null} onSelect={() => {}} />);
    expect(screen.getAllByTestId('session-row')).toHaveLength(3);
    expect(screen.getByText('LIVE')).toBeInTheDocument();
    expect(screen.getByText('IDLE')).toBeInTheDocument();
    expect(screen.getByText('ENDED')).toBeInTheDocument();
  });

  it('clicking a row fires onSelect with the session id', async () => {
    const onSelect = vi.fn();
    render(
      <SessionList
        sessions={[mkSession({ id: 'abc' })]}
        selectedId={null}
        onSelect={onSelect}
      />,
    );
    await userEvent.click(screen.getByTestId('session-row'));
    expect(onSelect).toHaveBeenCalledWith('abc');
  });

  it('selected session row gets the selected class', () => {
    const { container } = render(
      <SessionList
        sessions={[mkSession({ id: 's' })]}
        selectedId="s"
        onSelect={() => {}}
      />,
    );
    expect(container.querySelector('.session-row.selected')).not.toBeNull();
  });

  it('shows the partial-parse warn glyph when unparsedCount > 0', () => {
    render(
      <SessionList
        sessions={[mkSession({ unparsedCount: 12 })]}
        selectedId={null}
        onSelect={() => {}}
      />,
    );
    expect(screen.getByTitle(/12 unparsed entries/)).toBeInTheDocument();
  });
});
