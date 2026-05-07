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

const editSp = (path: string, ts: number, isSide = false, opts: Partial<Span> = {}): Span => ({
  id: `e-${ts}`,
  sessionId: 's',
  timestamp: ts,
  isSidechain: isSide,
  action: { kind: 'file_edit', filePath: path, replaceAll: false },
  model: 'claude-sonnet-4-20251022',
  tokenUsage: { input: 1_000, output: 200, cacheRead: 0, cacheCreate: 0 },
  raw: {},
  ...opts,
});

describe('MainAgentStrip — slim 36 px row, no LAST', () => {
  it('renders the MAIN AGENT label and status chip when not insideTier', () => {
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

  it('does NOT render the LAST breadcrumb (moved to <CurrentActionBlock>)', () => {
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

describe('MainAgentStrip — tier-split counters (counters-split v0.4.12)', () => {
  it('MAIN-only session: shows MAIN tier inline; suppresses SUB and TOTAL segments', () => {
    render(
      <MainAgentStrip
        session={mk({ startedAt: 0, lastActivityAt: 60_000 })}
        spans={[editSp('/a.ts', 1_000)]}
        now={120_000}
      />,
    );
    expect(screen.getByTestId('counter-tier-main')).toBeInTheDocument();
    expect(screen.queryByTestId('counter-tier-sub')).toBeNull();
    expect(screen.queryByTestId('counter-tier-total')).toBeNull();
    // Cost figure renders as $X.XX (sonnet pricing → small but non-zero).
    const main = screen.getByTestId('counter-tier-main');
    expect(main.textContent).toMatch(/\$/);
  });

  it('MAIN+SUB session: renders all three tier groups + chevron on SUB', () => {
    render(
      <MainAgentStrip
        session={mk({ startedAt: 0, lastActivityAt: 60_000 })}
        spans={[editSp('/a.ts', 1_000), editSp('/b.ts', 2_000, true)]}
        now={120_000}
      />,
    );
    expect(screen.getByTestId('counter-tier-main')).toBeInTheDocument();
    expect(screen.getByTestId('counter-tier-sub')).toBeInTheDocument();
    expect(screen.getByTestId('counter-tier-total')).toBeInTheDocument();
    // Iter-1 chevron — visible glyph, no role=button.
    const sub = screen.getByTestId('counter-tier-sub');
    expect(sub.textContent).toContain('▸');
  });

  it('renders cost as em-dash for unknown model (never $0)', () => {
    render(
      <MainAgentStrip
        session={mk({ source: 'cursor-agent' })}
        spans={[
          {
            id: 'a',
            sessionId: 's',
            timestamp: 1,
            isSidechain: false,
            action: { kind: 'assistant_text', text: 'hi' },
            model: 'unknown-vendor-model',
            tokenUsage: { input: 1_000, output: 0, cacheRead: 0, cacheCreate: 0 },
            raw: {},
          },
        ]}
        now={Date.now()}
      />,
    );
    const main = screen.getByTestId('counter-tier-main');
    expect(main.textContent).toContain('—');
    expect(main.textContent).not.toContain('$0.00');
  });

  it('renders started + active duration when wallClock − active ≥ 60s (AC5/AC6)', () => {
    render(
      <MainAgentStrip
        session={mk({ startedAt: 0, lastActivityAt: 60 * 60_000 })}
        spans={[
          editSp('/a.ts', 0),
          // big idle gap
          editSp('/b.ts', 60 * 60_000),
        ]}
        now={60 * 60_000}
      />,
    );
    const meta = screen.getByTestId('main-agent-meta-row');
    expect(meta.textContent).toMatch(/started/);
    expect(meta.textContent).toMatch(/active/);
  });

  it('omits "active" label when wallClock ≈ active (within 60s) per AC6', () => {
    // Two spans 30s apart; wallClock ≈ 30s, active ≈ 30s → diff < 60s.
    render(
      <MainAgentStrip
        session={mk({ startedAt: 0, lastActivityAt: 30_000 })}
        spans={[editSp('/a.ts', 0), editSp('/b.ts', 30_000)]}
        now={30_000}
      />,
    );
    const meta = screen.getByTestId('main-agent-meta-row');
    expect(meta.textContent).toMatch(/started/);
    expect(meta.textContent).not.toMatch(/active/);
  });

  it('renders acompact footer when at least one acompact span present', () => {
    const spans: Span[] = [
      editSp('/a.ts', 1_000),
      {
        id: 'ac1',
        sessionId: 's',
        timestamp: 2_000,
        isSidechain: true,
        action: { kind: 'assistant_text', text: 'snap' },
        tokenUsage: { input: 50_000, output: 0, cacheRead: 0, cacheCreate: 0 },
        raw: { agentId: 'acompact-deadbeef' },
      },
    ];
    render(<MainAgentStrip session={mk()} spans={spans} now={Date.now()} />);
    const footer = screen.getByTestId('main-agent-acompact-footer');
    expect(footer.textContent).toMatch(/compact snapshot/);
    expect(footer.textContent).toMatch(/1/); // count
  });

  it('hides acompact footer when zero acompact spans', () => {
    render(
      <MainAgentStrip
        session={mk()}
        spans={[editSp('/a.ts', 1_000)]}
        now={Date.now()}
      />,
    );
    expect(screen.queryByTestId('main-agent-acompact-footer')).toBeNull();
  });
});
