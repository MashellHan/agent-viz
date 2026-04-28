import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SessionHeader } from '../src/replay/SessionHeader';
import type { Session, Span } from '../src/types/agent';

function mk(o: Partial<Session> = {}): Session {
  return {
    id: 'agent-jobs/de8f05d9aaaa',
    source: 'claude-code',
    cwd: '/Users/me/code/myapp',
    gitBranch: 'main',
    startedAt: 1_700_000_000_000,
    lastActivityAt: Date.now() - 5_000,
    spanCount: 12,
    unparsedCount: 0,
    filePath: '/tmp/x.jsonl',
    ...o,
  };
}

describe('SessionHeader (session-agent-detail iter-1, Pass A)', () => {
  it('renders the derived title from first user_message when present', () => {
    const spans: Span[] = [
      {
        id: 'u1',
        sessionId: 's',
        timestamp: 1_700_000_000_000,
        isSidechain: false,
        action: { kind: 'user_message', text: 'Build OAuth refresh', isMeta: false },
        raw: {},
      },
    ];
    render(<SessionHeader session={mk()} spans={spans} />);
    expect(screen.getByText('Build OAuth refresh')).toBeInTheDocument();
  });

  it('falls through to cwd basename when no user_message', () => {
    render(<SessionHeader session={mk({ cwd: '/x/y/myapp' })} spans={[]} />);
    expect(screen.getByText('myapp')).toBeInTheDocument();
  });

  it('exposes title source on title node and tooltip', () => {
    render(<SessionHeader session={mk({ cwd: '/x/y/myapp' })} spans={[]} />);
    const title = screen.getByText('myapp');
    expect(title.getAttribute('data-title-source')).toBe('cwd');
    expect(title.getAttribute('title')).toMatch(/cwd basename/i);
  });

  it('renders a status chip reflecting the sidebar bucket', () => {
    // live → active bucket
    render(
      <SessionHeader
        session={mk({ lastActivityAt: Date.now() - 1_000 })}
        spans={[]}
      />,
    );
    expect(screen.getByTestId('session-header-status')).toHaveAttribute(
      'data-tab',
      'active',
    );
  });

  it('renders cwd in the meta line', () => {
    render(<SessionHeader session={mk({ cwd: '/Users/me/code/myapp' })} spans={[]} />);
    expect(screen.getByTestId('session-header')).toHaveTextContent('/Users/me/code/myapp');
  });
});
