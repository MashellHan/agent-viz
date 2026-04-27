/** Pure-function unit tests for the swimlane logic — RED phase first. */
import { describe, it, expect } from 'vitest';
import {
  dotXForTimestamp,
  timestampForDotX,
  pxPerSecForZoom,
  ZOOM_PRESETS,
} from '../src/swimlane/positioning';
import { computeBursts } from '../src/swimlane/burst';
import { deriveSubLaneState } from '../src/swimlane/sublane';
import { DOT_META, DOT_SIZE_PX, isFailure } from '../src/swimlane/dotShape';
import type { Span, AgentAction, AgentActionKind } from '../src/types/agent';

const NOW = 1_700_000_000_000;

function mkSpan(opts: {
  id?: string;
  ts: number;
  action: AgentAction;
  isSidechain?: boolean;
}): Span {
  return {
    id: opts.id ?? `s-${opts.ts}`,
    sessionId: 'sess',
    timestamp: opts.ts,
    isSidechain: opts.isSidechain ?? false,
    action: opts.action,
    raw: {},
  };
}

describe('positioning', () => {
  it('places a span at the right edge when its timestamp is rightEdgeMs', () => {
    const x = dotXForTimestamp({
      timestampMs: NOW,
      rightEdgeMs: NOW,
      plotWidthPx: 800,
      pxPerSec: 2,
    });
    expect(x).toBe(800);
  });

  it('places a span 1 second old 2 px to the left at pxPerSec=2', () => {
    const x = dotXForTimestamp({
      timestampMs: NOW - 1000,
      rightEdgeMs: NOW,
      plotWidthPx: 800,
      pxPerSec: 2,
    });
    expect(x).toBe(798);
  });

  it('places a 5-minute-old span proportionally', () => {
    // 10-minute window = 600s, 880px → pxPerSec = 880/600 ≈ 1.4667
    const pxPerSec = pxPerSecForZoom('10m', 880);
    const x = dotXForTimestamp({
      timestampMs: NOW - 5 * 60_000,
      rightEdgeMs: NOW,
      plotWidthPx: 880,
      pxPerSec,
    });
    // 5 min = half the window → x ≈ 440
    expect(x).toBeCloseTo(440, 1);
  });

  it('inverse round-trips', () => {
    const t = timestampForDotX({
      x: 440,
      rightEdgeMs: NOW,
      plotWidthPx: 880,
      pxPerSec: pxPerSecForZoom('10m', 880),
    });
    expect(t).toBeCloseTo(NOW - 5 * 60_000, -1);
  });

  it('exposes the four documented zoom presets', () => {
    expect(Object.keys(ZOOM_PRESETS)).toEqual(['1m', '10m', '1h', '6h']);
  });
});

describe('dotShape lookup', () => {
  it('has a meta entry for every AgentActionKind', () => {
    const kinds: AgentActionKind[] = [
      'user_message', 'assistant_text', 'assistant_thinking',
      'file_read', 'file_edit', 'file_write', 'bash', 'grep', 'glob',
      'todo_update', 'web_fetch', 'web_search',
      'mcp_tool_call', 'skill_invoke', 'subagent_dispatch',
      'subagent_return', 'hook_fired', 'tool_other', 'unknown',
    ];
    for (const k of kinds) {
      expect(DOT_META[k]).toBeDefined();
      expect(DOT_META[k].colorVar).toMatch(/^var\(--/);
    }
  });

  it('uses diamond/triangle/square for the four colour-blind-safe kinds', () => {
    expect(DOT_META.skill_invoke.shape).toBe('diamond');
    expect(DOT_META.hook_fired.shape).toBe('triangle');
    expect(DOT_META.user_message.shape).toBe('square');
    expect(DOT_META.subagent_dispatch.size).toBe('xl'); // bigger circle
  });

  it('isFailure flags non-zero bash exit', () => {
    expect(isFailure({ kind: 'bash', exitCode: 1 } as any)).toBe(true);
    expect(isFailure({ kind: 'bash', exitCode: 0 } as any)).toBe(false);
    expect(isFailure({ kind: 'mcp_tool_call', ok: false } as any)).toBe(true);
    expect(isFailure({ kind: 'web_fetch', ok: true } as any)).toBe(false);
    expect(isFailure({ kind: 'user_message' } as any)).toBe(false);
  });

  it('size tokens map to the documented px values', () => {
    expect(DOT_SIZE_PX.xs).toBe(4);
    expect(DOT_SIZE_PX.xl).toBe(8);
  });
});

describe('computeBursts', () => {
  function bashAt(ts: number): Span {
    return mkSpan({
      ts,
      action: { kind: 'bash', command: 'x', timedOut: false },
    });
  }
  // pxPerSec=200 → 1 ms gap = 0.2 px; 10 ms gap = 2 px (== triggerPx)
  const opts = { pxPerSec: 200 };

  it('returns no clusters when fewer than minCount spans', () => {
    const spans = [bashAt(NOW), bashAt(NOW + 1)];
    expect(computeBursts(spans, opts)).toEqual([]);
  });

  it('detects a cluster of 5 close-packed spans', () => {
    const spans = [bashAt(NOW), bashAt(NOW + 5), bashAt(NOW + 9), bashAt(NOW + 12), bashAt(NOW + 15)];
    const clusters = computeBursts(spans, opts);
    expect(clusters.length).toBe(1);
    expect(clusters[0].indices).toEqual([0, 1, 2, 3, 4]);
    expect(clusters[0].dominantKind).toBe('bash');
  });

  it('does NOT cluster when adjacent spans exceed the trigger gap', () => {
    // 200ms apart → > 2px gap at pxPerSec=200 (200ms = 40px). No cluster.
    const spans = [bashAt(NOW), bashAt(NOW + 200), bashAt(NOW + 400), bashAt(NOW + 600), bashAt(NOW + 800)];
    expect(computeBursts(spans, opts)).toEqual([]);
  });

  it('identifies dominant kind by max count', () => {
    const mcp = (ts: number): Span =>
      mkSpan({ ts, action: { kind: 'mcp_tool_call', server: 's', tool: 't', args: {}, ok: true } });
    const spans = [bashAt(NOW), mcp(NOW + 2), mcp(NOW + 4), mcp(NOW + 6), mcp(NOW + 8)];
    const clusters = computeBursts(spans, opts);
    expect(clusters.length).toBe(1);
    expect(clusters[0].dominantKind).toBe('mcp_tool_call');
  });
});

describe('deriveSubLaneState', () => {
  function dispatchAt(ts: number): Span {
    return mkSpan({ ts, action: { kind: 'subagent_dispatch', agentType: 'general', prompt: 'go' } });
  }
  function returnAt(ts: number): Span {
    return mkSpan({ ts, action: { kind: 'subagent_return', parentSpanId: 'p', ok: true } });
  }

  it('returns closed when no dispatch is present', () => {
    expect(deriveSubLaneState([], NOW)).toEqual({ open: false, dispatchedAtMs: null, returnedAtMs: null });
  });

  it('opens after a dispatch and stays open until autoCollapse', () => {
    const spans = [dispatchAt(NOW - 1000)];
    const s = deriveSubLaneState(spans, NOW);
    expect(s.open).toBe(true);
    expect(s.dispatchedAtMs).toBe(NOW - 1000);
    expect(s.returnedAtMs).toBeNull();
  });

  it('closes when matching subagent_return arrives', () => {
    const spans = [dispatchAt(NOW - 1000), returnAt(NOW - 500)];
    const s = deriveSubLaneState(spans, NOW);
    expect(s.open).toBe(false);
    expect(s.returnedAtMs).toBe(NOW - 500);
  });

  it('auto-collapses after 90s of silence with no return', () => {
    const spans = [dispatchAt(NOW - 100_000)];
    const s = deriveSubLaneState(spans, NOW);
    expect(s.open).toBe(false);
    expect(s.returnedAtMs).toBeNull();
  });

  it('stays open while sidechain spans keep arriving', () => {
    const spans = [
      dispatchAt(NOW - 100_000),
      mkSpan({
        ts: NOW - 5000,
        isSidechain: true,
        action: { kind: 'bash', command: 'x', timedOut: false },
      }),
    ];
    const s = deriveSubLaneState(spans, NOW);
    expect(s.open).toBe(true);
  });
});
