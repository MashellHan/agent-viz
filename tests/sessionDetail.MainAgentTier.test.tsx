import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MainAgentTier } from '../src/replay/MainAgentTier';
import { MainAgentStrip } from '../src/replay/MainAgentStrip';
import { CurrentActionBlock } from '../src/replay/CurrentActionBlock';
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

const bash = (cmd: string, ts: number, id = `b-${ts}`): Span => ({
  id,
  sessionId: 's',
  timestamp: ts,
  isSidechain: false,
  action: { kind: 'bash', command: cmd, timedOut: false },
  raw: {},
});

describe('MainAgentTier — replay-two-tier-layout', () => {
  it('renders a tier container with data-testid="main-agent-tier"', () => {
    render(
      <MainAgentTier>
        <MainAgentStrip session={mk()} spans={[]} now={Date.now()} />
        <CurrentActionBlock spans={[]} now={Date.now()} />
      </MainAgentTier>,
    );
    expect(screen.getByTestId('main-agent-tier')).toBeInTheDocument();
  });

  it('contains both the strip and the current-action-block as descendants', () => {
    render(
      <MainAgentTier>
        <MainAgentStrip session={mk()} spans={[bash('ls', 100)]} now={1_000} />
        <CurrentActionBlock spans={[bash('ls', 100)]} now={1_000} />
      </MainAgentTier>,
    );
    const tier = screen.getByTestId('main-agent-tier');
    expect(within(tier).getByTestId('main-agent-strip')).toBeInTheDocument();
    expect(within(tier).getByTestId('current-action-block')).toBeInTheDocument();
  });

  it('renders a tier header with literal "MAIN AGENT" text and the status badge', () => {
    render(
      <MainAgentTier
        headerBadge={
          <span data-testid="main-agent-status" data-tab="active">
            ACTIVE
          </span>
        }
      >
        <MainAgentStrip session={mk()} spans={[]} now={Date.now()} />
        <CurrentActionBlock spans={[]} now={Date.now()} />
      </MainAgentTier>,
    );
    const header = screen.getByTestId('main-agent-tier-header');
    expect(header).toBeInTheDocument();
    expect(header.textContent).toContain('MAIN AGENT');
    expect(within(header).getByTestId('main-agent-status')).toBeInTheDocument();
  });

  it('header is the first child of the tier container in DOM order (AC9)', () => {
    render(
      <MainAgentTier>
        <MainAgentStrip session={mk()} spans={[]} now={Date.now()} />
        <CurrentActionBlock spans={[]} now={Date.now()} />
      </MainAgentTier>,
    );
    const tier = screen.getByTestId('main-agent-tier');
    expect(tier.firstElementChild?.getAttribute('data-testid')).toBe(
      'main-agent-tier-header',
    );
  });

  it('uses <section> with aria-labelledby pointing at the header label id', () => {
    render(
      <MainAgentTier>
        <MainAgentStrip session={mk()} spans={[]} now={Date.now()} />
        <CurrentActionBlock spans={[]} now={Date.now()} />
      </MainAgentTier>,
    );
    const tier = screen.getByTestId('main-agent-tier');
    expect(tier.tagName).toBe('SECTION');
    const labelledBy = tier.getAttribute('aria-labelledby');
    expect(labelledBy).toBeTruthy();
    expect(document.getElementById(labelledBy!)?.textContent).toContain(
      'MAIN AGENT',
    );
  });

  it('carries the .tier and .main-agent-tier classes for the descendant CSS overrides', () => {
    render(
      <MainAgentTier>
        <MainAgentStrip session={mk()} spans={[]} now={Date.now()} />
        <CurrentActionBlock spans={[]} now={Date.now()} />
      </MainAgentTier>,
    );
    const tier = screen.getByTestId('main-agent-tier');
    expect(tier.classList.contains('tier')).toBe(true);
    expect(tier.classList.contains('main-agent-tier')).toBe(true);
  });
});
