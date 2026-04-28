import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SessionList } from '../src/components/SessionList';
import { deriveTitle } from '../src/replay/selectors/deriveTitle';
import type { Session } from '../src/types/agent';

function mk(o: Partial<Session> = {}): Session {
  return {
    id: 'agent-jobs/de8f05d9aaaa',
    source: 'claude-code',
    // Disambig cwd → project label "agent-viz/src", cwd basename "src" — so
    // the cwd-source title and the project label do NOT collide. Tests below
    // can assert on the title element by id-anchored testid where needed.
    cwd: '/Users/me/code/agent-viz/src',
    gitBranch: 'main',
    startedAt: 1,
    lastActivityAt: Date.now() - 5_000,
    spanCount: 12,
    unparsedCount: 0,
    filePath: '/tmp/x.jsonl',
    ...o,
  };
}

describe('SessionList — deriveTitle wiring (session-agent-detail iter-1)', () => {
  it('renders the cwd-basename derived title when no titleFor override', () => {
    render(
      <SessionList
        sessions={[mk({ id: 's', cwd: '/a/b/agent-viz/src' })]}
        selectedId={null}
        onSelect={() => {}}
      />,
    );
    // Title line should be the cwd basename "src"; project line is the
    // disambig "agent-viz/src" — distinct, so no collision suppression.
    expect(screen.getByTestId('session-row-title').textContent).toBe('src');
  });

  it('uses titleFor override when provided', () => {
    const sessions = [mk({ id: 'sess', cwd: '/x/y/z' })];
    render(
      <SessionList
        sessions={sessions}
        selectedId={null}
        onSelect={() => {}}
        titleFor={() => deriveTitle({ ...sessions[0], cwd: '' }, [
          {
            id: 'u',
            sessionId: 'sess',
            timestamp: 1,
            isSidechain: false,
            action: { kind: 'user_message', text: 'Build OAuth refresh', isMeta: false },
            raw: {},
          },
        ])}
      />,
    );
    expect(screen.getByText('Build OAuth refresh')).toBeInTheDocument();
  });

  it('exposes the derived title source as a data attribute on the title node for tooltip use', () => {
    render(
      <SessionList
        sessions={[mk({ id: 's' })]}
        selectedId={null}
        onSelect={() => {}}
      />,
    );
    const title = screen.getByTestId('session-row-title');
    expect(title.getAttribute('data-title-source')).toBe('cwd');
  });

  it('tooltip title attribute reflects the title source explanation', () => {
    render(
      <SessionList
        sessions={[mk({ id: 's' })]}
        selectedId={null}
        onSelect={() => {}}
      />,
    );
    const title = screen.getByTestId('session-row-title');
    expect(title.getAttribute('title')).toMatch(/cwd basename/i);
  });
});
