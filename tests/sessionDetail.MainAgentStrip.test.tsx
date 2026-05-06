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

const bash = (cmd: string, ts: number, id = `b-${ts}`): Span => ({
  id,
  sessionId: 's',
  timestamp: ts,
  isSidechain: false,
  action: { kind: 'bash', command: cmd, timedOut: false },
  raw: {},
});

describe('MainAgentStrip (replay-page-refactor-v2 — slim 36 px row, no LAST)', () => {
  it('renders the MAIN AGENT label and status chip', () => {
    render(<MainAgentStrip session={mk()} spans={[]} now={Date.now()} />);
    expect(screen.getByText(/MAIN AGENT/i)).toBeInTheDocument();
    expect(screen.getByTestId('main-agent-status')).toHaveAttribute(
      'data-tab',
      'active',
    );
  });

  it('does NOT render the duplicated prompt body (no main-agent-intent)', () => {
    render(
      <MainAgentStrip
        session={mk()}
        spans={[
          userSpan('the user prompt body line', 1),
          bash('npm test', 100),
        ]}
        now={Date.now()}
      />,
    );
    expect(screen.queryByTestId('main-agent-intent')).toBeNull();
    const strip = screen.getByTestId('main-agent-strip');
    expect(strip.textContent).not.toContain('the user prompt body line');
  });

  it('renders the counter cluster with spans, files, tokens, started', () => {
    const spans: Span[] = [
      {
        id: 'a',
        sessionId: 's',
        timestamp: 1,
        isSidechain: false,
        action: { kind: 'file_edit', filePath: '/a.ts', replaceAll: false },
        tokenUsage: { input: 1_000, output: 200, cacheRead: 0, cacheCreate: 0 },
        raw: {},
      },
    ];
    render(
      <MainAgentStrip
        session={mk({ startedAt: 0 })}
        spans={spans}
        now={60_000}
      />,
    );
    const counters = screen.getByTestId('main-agent-counters');
    expect(counters.textContent).toMatch(/1\s*spans/);
    expect(counters.textContent).toMatch(/1\s*files/);
    expect(counters.textContent).toMatch(/1\.2k\s*tok/);
    expect(counters.textContent).toMatch(/started/);
    expect(counters.textContent).toMatch(/1m ago/);
  });

  it('does NOT render the LAST breadcrumb anywhere in the strip (moved to <CurrentActionBlock>)', () => {
    render(
      <MainAgentStrip
        session={mk()}
        spans={[bash('ls -la', 30_000)]}
        now={42_000}
      />,
    );
    expect(screen.queryByTestId('main-agent-last-action')).toBeNull();
    const strip = screen.getByTestId('main-agent-strip');
    expect(strip.textContent).not.toMatch(/LAST/);
    expect(strip.textContent).not.toContain('ls -la');
  });
});
