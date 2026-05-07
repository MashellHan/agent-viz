/**
 * session-agent-detail iter-1 — Hotpatch tests.
 *
 * Covers QA blockers B1–B4:
 *   B1: <SidebarTabs/> mounted in App and filters SessionList by tab.
 *   B2: MainAgentStrip falls back to cwd basename when first user_message
 *       is whitespace-only (instead of em-dash blank).
 *   B3: SubAgentCard shows "subagent #N" ordinal when agent_type is empty
 *       (not the literal string "subagent").
 *   B4: STUCK SubAgentCard renders a "Why stuck?" button with
 *       data-testid="why-stuck-btn".
 */
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { MainAgentStrip } from '../src/replay/MainAgentStrip';
import { SubAgentCard } from '../src/replay/SubAgentCard';
import { deriveSubAgents } from '../src/replay/selectors/deriveSubAgents';
import type { Session, Span } from '../src/types/agent';
import type { SubAgentDerived } from '../src/replay/selectors/deriveSubAgents';

describe('B1 — SidebarTabs is mounted in App.tsx', () => {
  const appSrc = readFileSync(resolve(__dirname, '../src/App.tsx'), 'utf-8');

  it('imports SidebarTabs', () => {
    expect(appSrc).toMatch(/from\s+['"]\.\/components\/SidebarTabs['"]/);
  });

  it('renders <SidebarTabs', () => {
    expect(appSrc).toMatch(/<SidebarTabs[\s/>]/);
  });

  it('uses partitionSessionsByTab to filter the sidebar list', () => {
    expect(appSrc).toMatch(/partitionSessionsByTab/);
  });

  it("defaults the sidebar tab to 'active'", () => {
    // Either as a direct literal or through a helper — at minimum the source
    // mentions 'active' as a default tab value.
    expect(appSrc).toMatch(/sidebarTab[\s\S]{0,200}['"]active['"]/);
  });
});

function mkSession(o: Partial<Session> = {}): Session {
  return {
    id: 'parent',
    source: 'claude-code',
    cwd: '/Users/me/code/agent-viz',
    startedAt: 1,
    lastActivityAt: Date.now() - 1_000,
    spanCount: 0,
    unparsedCount: 0,
    filePath: '/tmp/x.jsonl',
    ...o,
  };
}

function userMsg(text: string, ts = 100, isMeta = false): Span {
  return {
    id: 'u' + ts,
    sessionId: 'parent',
    timestamp: ts,
    isSidechain: false,
    action: { kind: 'user_message', text, isMeta },
    raw: {},
  };
}

describe('B2 — MainAgentStrip whitespace fallback (superseded by replay-detail-redesign)', () => {
  // Replay-detail-redesign drops the duplicated prompt body row from the
  // strip; the prompt (and its cwd fallback) now live exclusively in
  // <SessionHeader> via deriveTitle. The strip is pure metadata, so the
  // historical "intent line" assertions no longer apply. We keep this
  // describe block to lock in the *absence* of `main-agent-intent` —
  // the redesign's defining contract (00-spec § AC2).
  it('does not render a main-agent-intent body row (whitespace prompt)', () => {
    render(
      <MainAgentStrip
        session={mkSession({ cwd: '/Users/me/code/agent-viz' })}
        spans={[userMsg('   \n\t  ')]}
      />,
    );
    expect(screen.queryByTestId('main-agent-intent')).toBeNull();
  });

  it('does not render a main-agent-intent body row (no spans, no cwd)', () => {
    render(<MainAgentStrip session={mkSession({ cwd: '' })} spans={[]} />);
    expect(screen.queryByTestId('main-agent-intent')).toBeNull();
  });
});

describe('B3 — SubAgentCard ordinal fallback for empty agentType', () => {
  it('renders "subagent #N" instead of literal "subagent" when agentType empty', () => {
    const sa: SubAgentDerived = {
      id: 'd1',
      title: 'Doing the thing',
      agentType: '',
      ordinal: 2,
      taskDescription: 'thing',
      status: 'active',
      lastActivityAt: Date.now() - 1_000,
      filesTouched: [],
      spans: [],
    };
    render(<SubAgentCard subAgent={sa} now={Date.now()} />);
    expect(screen.getByTestId('card-agent-type').textContent).toBe('subagent #2');
  });

  it('keeps real agentType verbatim when present', () => {
    const sa: SubAgentDerived = {
      id: 'd1',
      title: 'X',
      agentType: 'dev',
      ordinal: 1,
      taskDescription: '',
      status: 'active',
      lastActivityAt: Date.now() - 1_000,
      filesTouched: [],
      spans: [],
    };
    render(<SubAgentCard subAgent={sa} now={Date.now()} />);
    expect(screen.getByTestId('card-agent-type').textContent).toBe('dev');
  });
});

describe('B3 — deriveSubAgents emits ordinal field', () => {
  it('assigns 1-based ordinal in dispatch order', () => {
    const NOW = 1_700_000_000_000;
    const spans: Span[] = [
      {
        id: 'd1',
        sessionId: 'parent',
        timestamp: NOW - 10_000,
        isSidechain: false,
        action: { kind: 'subagent_dispatch', agentType: '', prompt: '', childSessionId: 'c1' },
        raw: {},
      },
      {
        id: 'd2',
        sessionId: 'parent',
        timestamp: NOW - 5_000,
        isSidechain: false,
        action: { kind: 'subagent_dispatch', agentType: '', prompt: '', childSessionId: 'c2' },
        raw: {},
      },
    ];
    const out = deriveSubAgents(mkSession(), spans, NOW);
    expect(out[0].ordinal).toBe(1);
    expect(out[1].ordinal).toBe(2);
  });
});

describe('B4 — Why-stuck button on STUCK card', () => {
  const stuck: SubAgentDerived = {
    id: 'd1',
    title: 'stuck task',
    agentType: 'dev',
    ordinal: 1,
    taskDescription: 'stuck task',
    status: 'stuck',
    lastActivityAt: Date.now() - 200_000,
    filesTouched: [],
    spans: [],
  };

  it('renders a why-stuck button with data-testid', () => {
    render(<SubAgentCard subAgent={stuck} now={Date.now()} />);
    expect(screen.getByTestId('why-stuck-btn')).toBeInTheDocument();
  });

  it('does not render the button on non-stuck cards', () => {
    render(
      <SubAgentCard subAgent={{ ...stuck, status: 'active' }} now={Date.now()} />,
    );
    expect(screen.queryByTestId('why-stuck-btn')).toBeNull();
  });

  it('opens an explanation popover when clicked', () => {
    render(<SubAgentCard subAgent={stuck} now={Date.now()} />);
    const btn = screen.getByTestId('why-stuck-btn');
    fireEvent.click(btn);
    const pop = screen.getByTestId('why-stuck-popover');
    expect(pop.textContent).toMatch(/no span activity/i);
    expect(pop.textContent).toMatch(/parent session.*live/i);
  });
});
