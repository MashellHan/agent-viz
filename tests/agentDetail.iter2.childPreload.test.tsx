/**
 * AgentDetail iter-2 integration: with `useChildSessionPreloader` populating
 * the in-store sessions map for live `subagent_dispatch` children, and
 * App.tsx's widened `spansBySession` surfacing them, the
 * <CurrentActionBlock> renders the terminal-style child action (NOT the
 * dispatch prompt) AND the active role-card body shows the same.
 *
 * This is the regression-prevention test for QA bug 1 + bug 2 of
 * replay-content-density iter-1.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { AgentDetail } from '../src/replay/AgentDetail';
import { useReplayStore } from '../src/replay/store';
import type { Session, Span } from '../src/types/agent';

const childSpansBySession = new Map<string, Span[]>();
vi.mock('../src/ipc/sessions', () => ({
  getSessionSpans: vi.fn(async (sid: string) => {
    return childSpansBySession.get(sid)?.slice() ?? [];
  }),
  onSessionUpdated: vi.fn(async () => () => {}),
}));

function mkSession(o: Partial<Session> = {}): Session {
  return {
    id: 'parent',
    source: 'claude-code',
    cwd: '/Users/me/code/myapp',
    gitBranch: 'main',
    startedAt: 1,
    lastActivityAt: Date.now() - 5_000,
    spanCount: 0,
    unparsedCount: 0,
    filePath: '/tmp/x.jsonl',
    ...o,
  };
}

const NOW = 2_000_000;

const dispatch: Span = {
  id: 'd1',
  sessionId: 'parent',
  timestamp: NOW - 30_000,
  isSidechain: false,
  action: {
    kind: 'subagent_dispatch',
    agentType: 'dev',
    prompt: 'Refactor CurrentActionBlock to support drilled state.',
    childSessionId: 'child-A',
  },
  raw: {},
} as Span;

const childRead: Span = {
  id: 'cr1',
  sessionId: 'child-A',
  timestamp: NOW - 1_000,
  isSidechain: true,
  action: { kind: 'file_read', filePath: 'src/styles/tokens.css' },
  raw: {},
} as Span;

function reset() {
  useReplayStore.setState({
    selectedSessionId: 'parent',
    activeSessionId: 'parent',
    sessions: new Map([
      ['parent', { sessionId: 'parent', frames: [dispatch] }],
    ]),
    currentFrame: 0,
    isPlaying: false,
    breadcrumb: [],
    subAgentStatusFilter: null,
    selection: null,
  });
  childSpansBySession.clear();
}

async function flush() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  });
}

describe('AgentDetail iter-2 (B1+B2): preloaded child surfaces terminal-style action', () => {
  beforeEach(() => reset());
  afterEach(() => {
    cleanup();
    reset();
  });

  it('CurrentActionBlock enters parent-drilled state with READ summary once child is preloaded', async () => {
    childSpansBySession.set('child-A', [childRead]);

    // Build the spansBySession map the same way App.tsx does — initially
    // only the parent. After the preloader fires + setFrames writes child-A
    // into the store, App.tsx would re-derive and include child-A. The
    // component renders the read-side, so for this test we simulate the
    // re-render by passing the merged map upfront alongside the preloader
    // mutation, which feeds the same selector path.
    const initial = new Map<string, Span[]>([['parent', [dispatch]]]);
    const { getByTestId, rerender } = render(
      <AgentDetail
        sessions={[mkSession()]}
        spansBySession={initial}
        now={NOW}
      />,
    );
    await flush();
    // After the preloader resolves, the store has child-A frames. Rebuild
    // the merged map (mirroring App.tsx widening) and re-render.
    const stored = useReplayStore.getState().sessions.get('child-A');
    expect(stored?.frames.length).toBeGreaterThan(0);
    const merged = new Map<string, Span[]>([
      ['parent', [dispatch]],
      ['child-A', stored!.frames],
    ]);
    rerender(
      <AgentDetail
        sessions={[mkSession()]}
        spansBySession={merged}
        now={NOW}
      />,
    );
    await flush();

    const block = getByTestId('current-action-block');
    expect(block.getAttribute('data-state')).toBe('parent-drilled');
    expect(block.getAttribute('data-kind')).toBe('file_read');
    const summary = getByTestId('current-action-summary');
    expect(summary.textContent).toContain('tokens.css');
    // Sanity: must NOT render the dispatch prompt.
    expect(summary.textContent).not.toContain(
      'Refactor CurrentActionBlock',
    );
  });

  it('active role-card body shows child action (not SUBAGENT) once child is preloaded', async () => {
    childSpansBySession.set('child-A', [childRead]);
    const merged = new Map<string, Span[]>([
      ['parent', [dispatch]],
      ['child-A', [childRead]],
    ]);
    const { container } = render(
      <AgentDetail
        sessions={[mkSession()]}
        spansBySession={merged}
        now={NOW}
      />,
    );
    await flush();
    // Find the DEV role card.
    const devCard = container.querySelector('[data-role="dev"]');
    expect(devCard).toBeTruthy();
    expect(devCard?.getAttribute('data-state')).toBe('active');
    const body = devCard?.querySelector('.role-card-body');
    expect(body?.textContent ?? '').toContain('tokens.css');
    expect(body?.textContent ?? '').not.toContain('SUBAGENT');
  });
});
