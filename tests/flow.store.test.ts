/**
 * Tests for the live-flow store: 500-span cap, pause queue, eviction
 * preserves aggregates, model→ctx lookup. Asserts the AC4-AC10 contracts at
 * the data layer (UI-side ACs are covered separately).
 */
import { beforeEach, describe, expect, it } from 'vitest';
import {
  useLiveFlowStore,
  MAX_LIVE_SPANS,
  applyAggregates,
  resolveAgentId,
  ingestIntoBuffer,
  type AgentAggregate,
  type FileTickerEntry,
} from '../src/flow/store';
import type { Span } from '../src/types/agent';

function mkSpan(partial: Partial<Span> & { id: string; timestamp: number }): Span {
  return {
    id: partial.id,
    sessionId: partial.sessionId ?? 'sess-1',
    timestamp: partial.timestamp,
    isSidechain: partial.isSidechain ?? false,
    parentId: partial.parentId,
    durationMs: partial.durationMs,
    tokenUsage: partial.tokenUsage,
    model: partial.model,
    action: partial.action ?? { kind: 'assistant_text', text: 'x' },
    raw: {},
  };
}

beforeEach(() => {
  useLiveFlowStore.getState().reset();
});

describe('useLiveFlowStore — span cap', () => {
  it('AC5: never holds more than 500 spans even after 10k ingest', () => {
    const store = useLiveFlowStore.getState();
    store.attach('sess-1');
    // Stream 10k spans in batches of 100.
    for (let batch = 0; batch < 100; batch++) {
      const batchSpans: Span[] = [];
      for (let i = 0; i < 100; i++) {
        const id = `s-${batch * 100 + i}`;
        batchSpans.push(mkSpan({ id, timestamp: batch * 1000 + i }));
      }
      useLiveFlowStore.getState().ingest(batchSpans);
    }
    const final = useLiveFlowStore.getState().spans;
    expect(final.length).toBeLessThanOrEqual(MAX_LIVE_SPANS);
    expect(final.length).toBe(MAX_LIVE_SPANS);
  });

  it('eviction preserves token-usage aggregates for the main agent', () => {
    useLiveFlowStore.getState().attach('sess-1');
    // 600 spans, each with 10 input + 5 output tokens.
    const spans: Span[] = [];
    for (let i = 0; i < 600; i++) {
      spans.push(
        mkSpan({
          id: `t-${i}`,
          timestamp: i * 100,
          tokenUsage: { input: 10, output: 5, cacheRead: 0, cacheCreate: 0 },
        }),
      );
    }
    useLiveFlowStore.getState().ingest(spans);
    const agents = useLiveFlowStore.getState().agents;
    const main = agents.get('main');
    expect(main).toBeDefined();
    expect(main!.inputTokens).toBe(6000);
    expect(main!.outputTokens).toBe(3000);
    // But materialized buffer was capped.
    expect(useLiveFlowStore.getState().spans.length).toBe(MAX_LIVE_SPANS);
  });
});

describe('useLiveFlowStore — pause/resume', () => {
  it('AC10: paused ingests accumulate in pausedQueue, not visible spans', () => {
    useLiveFlowStore.getState().attach('sess-1');
    useLiveFlowStore.getState().ingest([mkSpan({ id: 'a', timestamp: 1 })]);
    useLiveFlowStore.getState().pause();
    useLiveFlowStore.getState().ingest([
      mkSpan({ id: 'b', timestamp: 2 }),
      mkSpan({ id: 'c', timestamp: 3 }),
    ]);
    expect(useLiveFlowStore.getState().spans.length).toBe(1);
    expect(useLiveFlowStore.getState().pausedQueue.length).toBe(2);
    useLiveFlowStore.getState().resume();
    expect(useLiveFlowStore.getState().spans.length).toBe(3);
    expect(useLiveFlowStore.getState().pausedQueue.length).toBe(0);
  });

  it('Q-DEV-4: pause queue caps at 500 and tracks dropped count', () => {
    useLiveFlowStore.getState().attach('sess-1');
    useLiveFlowStore.getState().pause();
    const huge: Span[] = [];
    for (let i = 0; i < 800; i++) huge.push(mkSpan({ id: `h-${i}`, timestamp: i }));
    useLiveFlowStore.getState().ingest(huge);
    expect(useLiveFlowStore.getState().pausedQueue.length).toBe(MAX_LIVE_SPANS);
    expect(useLiveFlowStore.getState().pausedDropped).toBe(300);
  });
});

describe('agent resolution', () => {
  it('main spans attribute to "main"', () => {
    const sp = mkSpan({ id: '1', timestamp: 0 });
    expect(resolveAgentId(sp)).toBe('main');
  });

  it('subagent_dispatch keys by its own id', () => {
    const sp = mkSpan({
      id: 'disp-1',
      timestamp: 0,
      action: { kind: 'subagent_dispatch', agentType: 'dev', prompt: 'work' },
    });
    expect(resolveAgentId(sp)).toBe('disp-1');
  });

  it('subagent_return keys by parent dispatch id', () => {
    const sp = mkSpan({
      id: 'ret-1',
      timestamp: 0,
      action: { kind: 'subagent_return', parentSpanId: 'disp-9', ok: true },
    });
    expect(resolveAgentId(sp)).toBe('disp-9');
  });
});

describe('applyAggregates — files', () => {
  it('counts file_edit / file_read / glob ops by path', () => {
    const agents = new Map<string, AgentAggregate>();
    const files = new Map<string, FileTickerEntry>();
    applyAggregates(
      mkSpan({
        id: '1',
        timestamp: 1,
        action: { kind: 'file_read', filePath: '/a.ts' },
      }),
      agents,
      files,
    );
    applyAggregates(
      mkSpan({
        id: '2',
        timestamp: 2,
        action: { kind: 'file_edit', filePath: '/a.ts', replaceAll: false },
      }),
      agents,
      files,
    );
    applyAggregates(
      mkSpan({
        id: '3',
        timestamp: 3,
        action: { kind: 'file_edit', filePath: '/a.ts', replaceAll: false },
      }),
      agents,
      files,
    );
    const row = files.get('/a.ts');
    expect(row).toBeDefined();
    expect(row!.count).toBe(3);
    expect(row!.opCounts.file_read).toBe(1);
    expect(row!.opCounts.file_edit).toBe(2);
    expect(row!.lastAt).toBe(3);
  });
});

describe('ingestIntoBuffer', () => {
  it('dedupes by id', () => {
    const a = mkSpan({ id: 'x', timestamp: 1 });
    const b = mkSpan({ id: 'x', timestamp: 2 });
    const out = ingestIntoBuffer([a], [b], 100);
    expect(out.next.length).toBe(1);
    expect(out.evicted.length).toBe(0);
  });
  it('evicts oldest when over cap', () => {
    const cur = [
      mkSpan({ id: '1', timestamp: 1 }),
      mkSpan({ id: '2', timestamp: 2 }),
    ];
    const out = ingestIntoBuffer(cur, [mkSpan({ id: '3', timestamp: 3 })], 2);
    expect(out.next.map((s) => s.id)).toEqual(['2', '3']);
    expect(out.evicted.map((s) => s.id)).toEqual(['1']);
  });
});
