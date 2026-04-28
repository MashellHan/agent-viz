import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SessionList } from '../src/components/SessionList';
import { deriveTitle } from '../src/replay/selectors/deriveTitle';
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

describe('SessionList — 3-line stacked layout (sidebar-title-project iter-1)', () => {
  it('renders three lines per row in DOM order: title / project / meta', () => {
    render(
      <SessionList
        sessions={[mkSession({ id: 's', cwd: '/Users/me/code/agent-viz/src' })]}
        selectedId={null}
        onSelect={() => {}}
      />,
    );
    expect(screen.getByTestId('session-row-title')).toBeInTheDocument();
    expect(screen.getByTestId('session-row-project')).toBeInTheDocument();
    expect(screen.getByTestId('session-row-meta')).toBeInTheDocument();
  });

  it('row inline height is 72px (matches virtualizer estimateSize)', () => {
    render(
      <SessionList
        sessions={[mkSession({ id: 's' })]}
        selectedId={null}
        onSelect={() => {}}
      />,
    );
    const row = screen.getByTestId('session-row') as HTMLDivElement;
    expect(row.style.height).toBe('72px');
  });

  it('project line shows deriveProjectLabel basename for plain cwd', () => {
    render(
      <SessionList
        sessions={[mkSession({ id: 's', cwd: '/a/b/agent-viz' })]}
        selectedId={null}
        onSelect={() => {}}
      />,
    );
    const project = screen.getByTestId('session-row-project');
    expect(project.textContent).toBe('agent-viz');
    expect(project.getAttribute('data-project-source')).toBe('basename');
    expect(project.getAttribute('title')).toBe('/a/b/agent-viz');
  });

  it('project line shows parent-disambig label for COMMON_LEAF cwd', () => {
    render(
      <SessionList
        sessions={[mkSession({ id: 's', cwd: '/a/b/agent-viz/src' })]}
        selectedId={null}
        onSelect={() => {}}
      />,
    );
    const project = screen.getByTestId('session-row-project');
    expect(project.textContent).toBe('agent-viz/src');
    expect(project.getAttribute('data-project-source')).toBe('parent-disambig');
  });

  it('project line shows (no project) with missing source for empty cwd', () => {
    render(
      <SessionList
        sessions={[mkSession({ id: 's', cwd: '' })]}
        selectedId={null}
        onSelect={() => {}}
      />,
    );
    const project = screen.getByTestId('session-row-project');
    expect(project.textContent).toBe('(no project)');
    expect(project.getAttribute('data-project-source')).toBe('missing');
  });

  it('meta line carries "N spans" suffix and includes branch + relTime', () => {
    render(
      <SessionList
        sessions={[
          mkSession({
            id: 's',
            cwd: '/a/b/agent-viz',
            gitBranch: 'main',
            spanCount: 47,
          }),
        ]}
        selectedId={null}
        onSelect={() => {}}
      />,
    );
    const meta = screen.getByTestId('session-row-meta');
    expect(meta.textContent).toMatch(/47 spans/);
    expect(meta.textContent).toMatch(/main/);
    expect(meta.textContent).toMatch(/ago|—/);
  });
});

describe('SessionList — title/project collision suppression (Bug-X2 fix)', () => {
  it('suppresses title to "(no preview)" when cwd-source title equals project label', () => {
    // Plain cwd → title basename = "agent-viz", project basename = "agent-viz".
    // No titleFor override → derived.source === 'cwd' → collision triggers.
    render(
      <SessionList
        sessions={[mkSession({ id: 's', cwd: '/a/b/agent-viz' })]}
        selectedId={null}
        onSelect={() => {}}
      />,
    );
    const title = screen.getByTestId('session-row-title');
    expect(title.textContent).toBe('(no preview)');
    expect(title.getAttribute('data-title-collision')).toBe('suppressed');
    expect(title.getAttribute('title')).toMatch(/no first-user-message/i);
  });

  it('does NOT suppress when titleFor returns a user-message-source title', () => {
    const sessions = [mkSession({ id: 's', cwd: '/a/b/agent-viz' })];
    render(
      <SessionList
        sessions={sessions}
        selectedId={null}
        onSelect={() => {}}
        titleFor={() =>
          deriveTitle(sessions[0], [
            {
              id: 'u',
              sessionId: 's',
              timestamp: 1,
              isSidechain: false,
              action: { kind: 'user_message', text: 'Refactor selectors', isMeta: false },
              raw: {},
            },
          ])
        }
      />,
    );
    const title = screen.getByTestId('session-row-title');
    expect(title.textContent).toBe('Refactor selectors');
    expect(title.getAttribute('data-title-collision')).toBeNull();
  });

  it('does NOT suppress when project label is disambig (different from cwd basename)', () => {
    // cwd /a/b/agent-viz/src → title basename "src", project "agent-viz/src"
    render(
      <SessionList
        sessions={[mkSession({ id: 's', cwd: '/a/b/agent-viz/src' })]}
        selectedId={null}
        onSelect={() => {}}
      />,
    );
    const title = screen.getByTestId('session-row-title');
    expect(title.textContent).toBe('src');
    expect(title.getAttribute('data-title-collision')).toBeNull();
  });

  it('does NOT suppress when project is missing (cwd empty → title falls to id)', () => {
    render(
      <SessionList
        sessions={[mkSession({ id: 'abcdef0123', cwd: '' })]}
        selectedId={null}
        onSelect={() => {}}
      />,
    );
    const title = screen.getByTestId('session-row-title');
    // Title falls through to short id; project is "(no project)" — no collision.
    expect(title.getAttribute('data-title-collision')).toBeNull();
  });
});
