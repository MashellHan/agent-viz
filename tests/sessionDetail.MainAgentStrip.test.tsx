import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MainAgentStrip } from '../src/replay/MainAgentStrip';
import type { Session, Span } from '../src/types/agent';

function mk(o: Partial<Session> = {}): Session {
  return {
    id: 's',
    source: 'claude-code',
    cwd: '/x/y/proj',
    gitBranch: 'main',
    startedAt: 1,
    lastActivityAt: Date.now() - 1_000,
    spanCount: 0,
    unparsedCount: 0,
    filePath: '/tmp/x.jsonl',
    ...o,
  };
}

const userSpan = (text: string, ts: number, isMeta = false): Span => ({
  id: `u-${ts}`,
  sessionId: 's',
  timestamp: ts,
  isSidechain: false,
  action: { kind: 'user_message', text, isMeta },
  raw: {},
});

describe('MainAgentStrip (session-agent-detail iter-1, Pass A)', () => {
  it('renders the MAIN AGENT label', () => {
    render(<MainAgentStrip session={mk()} spans={[]} />);
    expect(screen.getByText(/MAIN AGENT/i)).toBeInTheDocument();
  });

  it('renders the first user_message as the task line, truncated to 120ch', () => {
    const long = 'x'.repeat(200);
    render(<MainAgentStrip session={mk()} spans={[userSpan(long, 1)]} />);
    const intent = screen.getByTestId('main-agent-intent');
    // 80-char cap from deriveTitle plus ellipsis (it routes through deriveTitle)
    expect(intent.textContent ?? '').not.toBe('—');
    expect((intent.textContent ?? '').length).toBeLessThanOrEqual(121);
  });

  it('falls back to cwd basename when no user_message exists (B2 hotpatch)', () => {
    render(<MainAgentStrip session={mk()} spans={[]} />);
    // cwd is '/x/y/proj' → basename 'proj'.
    expect(screen.getByTestId('main-agent-intent')).toHaveTextContent('proj');
  });

  it('renders a status chip echoing the sidebar bucket', () => {
    render(
      <MainAgentStrip
        session={mk({ lastActivityAt: Date.now() - 1_000 })}
        spans={[]}
      />,
    );
    expect(screen.getByTestId('main-agent-status')).toHaveAttribute(
      'data-tab',
      'active',
    );
  });
});
