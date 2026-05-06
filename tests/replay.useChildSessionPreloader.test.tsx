/**
 * useChildSessionPreloader — when a parent session has live subagent_dispatch
 * spans (no return, within freshness window), eagerly fetch each unique
 * child session via getSessionSpans and merge into the replay store.
 *
 * Iteration 2 (B1+B2 architectural fix) for replay-content-density.
 */
import { describe, expect, it, beforeEach, vi } from 'vitest';
import { render, act } from '@testing-library/react';
import type { Span } from '../src/types/agent';

// IPC mock — instrumented to count calls per sessionId.
const fetchCalls: string[] = [];
const childSpansBySession = new Map<string, Span[]>();
vi.mock('../src/ipc/sessions', () => ({
  getSessionSpans: vi.fn(async (sid: string) => {
    fetchCalls.push(sid);
    return childSpansBySession.get(sid)?.slice() ?? [];
  }),
  onSessionUpdated: vi.fn(async () => () => {}),
}));

// Import AFTER mocking IPC so the hook picks up the mock.
import { useChildSessionPreloader } from '../src/replay/useChildSessionPreloader';
import { useReplayStore } from '../src/replay/store';

function mkDispatch(
  id: string,
  ts: number,
  childSessionId: string | undefined,
): Span {
  return {
    id,
    sessionId: 'parent',
    timestamp: ts,
    isSidechain: false,
    action: {
      kind: 'subagent_dispatch',
      agentType: 'dev',
      prompt: 'do thing',
      childSessionId,
    },
    raw: {},
  } as Span;
}

function mkReturn(id: string, ts: number, parentSpanId: string): Span {
  return {
    id,
    sessionId: 'parent',
    timestamp: ts,
    isSidechain: false,
    action: { kind: 'subagent_return', parentSpanId, ok: true },
    raw: {},
  } as Span;
}

function Probe({
  spans,
  parentSessionId,
  now,
}: {
  spans: Span[];
  parentSessionId: string;
  now: number;
}) {
  useChildSessionPreloader(parentSessionId, spans, now);
  return null;
}

async function flush() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  });
}

beforeEach(() => {
  fetchCalls.length = 0;
  childSpansBySession.clear();
  // Clear the store sessions map between tests.
  useReplayStore.setState({ sessions: new Map() });
});

describe('useChildSessionPreloader', () => {
  it('fetches each unique live-dispatch childSessionId exactly once', async () => {
    const now = 1_000_000;
    const spans = [
      mkDispatch('d1', now - 1000, 'child-A'),
      mkDispatch('d2', now - 500, 'child-B'),
    ];
    childSpansBySession.set('child-A', []);
    childSpansBySession.set('child-B', []);
    render(<Probe spans={spans} parentSessionId="parent" now={now} />);
    await flush();
    expect(fetchCalls.filter((s) => s === 'child-A').length).toBe(1);
    expect(fetchCalls.filter((s) => s === 'child-B').length).toBe(1);
  });

  it('dedupes: re-render with same dispatches does not refetch', async () => {
    const now = 1_000_000;
    const spans = [mkDispatch('d1', now - 1000, 'child-A')];
    childSpansBySession.set('child-A', []);
    const { rerender } = render(
      <Probe spans={spans} parentSessionId="parent" now={now} />,
    );
    await flush();
    rerender(<Probe spans={spans.slice()} parentSessionId="parent" now={now} />);
    await flush();
    expect(fetchCalls.filter((s) => s === 'child-A').length).toBe(1);
  });

  it('skips dispatches that already have a subagent_return on the parent', async () => {
    const now = 1_000_000;
    const spans = [
      mkDispatch('d1', now - 1000, 'child-done'),
      mkReturn('r1', now - 500, 'd1'),
    ];
    childSpansBySession.set('child-done', []);
    render(<Probe spans={spans} parentSessionId="parent" now={now} />);
    await flush();
    expect(fetchCalls.filter((s) => s === 'child-done').length).toBe(0);
  });

  it('skips dispatches older than the freshness window (5 min)', async () => {
    const now = 1_000_000;
    const spans = [mkDispatch('d-old', now - 6 * 60_000, 'child-stale')];
    childSpansBySession.set('child-stale', []);
    render(<Probe spans={spans} parentSessionId="parent" now={now} />);
    await flush();
    expect(fetchCalls.filter((s) => s === 'child-stale').length).toBe(0);
  });

  it('skips dispatches without childSessionId', async () => {
    const now = 1_000_000;
    const spans = [mkDispatch('d1', now - 100, undefined)];
    render(<Probe spans={spans} parentSessionId="parent" now={now} />);
    await flush();
    expect(fetchCalls.length).toBe(0);
  });

  it('writes fetched spans into the replay store keyed by childSessionId', async () => {
    const now = 1_000_000;
    const spans = [mkDispatch('d1', now - 1000, 'child-X')];
    const childSpan = {
      id: 'cx1',
      sessionId: 'child-X',
      timestamp: now - 200,
      isSidechain: true,
      action: { kind: 'read', filePath: '/tmp/a.ts' },
      raw: {},
    } as Span;
    childSpansBySession.set('child-X', [childSpan]);
    render(<Probe spans={spans} parentSessionId="parent" now={now} />);
    await flush();
    const stored = useReplayStore.getState().sessions.get('child-X');
    expect(stored?.frames.length).toBe(1);
    expect(stored?.frames[0].id).toBe('cx1');
  });
});
