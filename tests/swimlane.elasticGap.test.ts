/** Elastic-gap compression: silences > threshold collapse to a fixed stamp width. */
import { describe, it, expect } from 'vitest';
import {
  buildElasticTimeline,
  elasticDotX,
} from '../src/swimlane/elasticGap';
import type { Span } from '../src/types/agent';

function s(id: string, ts: number): Span {
  return {
    id, sessionId: 'x', timestamp: ts, isSidechain: false,
    action: { kind: 'bash', command: '', timedOut: false }, raw: {},
  };
}

describe('buildElasticTimeline', () => {
  it('returns identity gaps when below threshold', () => {
    const spans = [s('a', 0), s('b', 5_000), s('c', 10_000)];
    const tl = buildElasticTimeline(spans, { silenceThresholdMs: 30_000, stampPx: 12, pxPerSec: 1 });
    // No silences > 30s, mapping is identity
    expect(tl.compressedSpans.length).toBe(3);
    expect(tl.gaps.length).toBe(0);
  });

  it('compresses a >30s silence into a stamp', () => {
    const spans = [s('a', 0), s('b', 60_000), s('c', 61_000)];
    const tl = buildElasticTimeline(spans, { silenceThresholdMs: 30_000, stampPx: 12, pxPerSec: 1 });
    expect(tl.gaps.length).toBe(1);
    // Original gap was 60s = 60px; compressed to 12px → savings 48px
    expect(tl.totalSavingsPx).toBeCloseTo(48, 1);
  });

  it('elasticDotX maps timestamps consistently', () => {
    const spans = [s('a', 0), s('b', 60_000), s('c', 61_000)];
    const tl = buildElasticTimeline(spans, { silenceThresholdMs: 30_000, stampPx: 12, pxPerSec: 1 });
    const xa = elasticDotX(0, tl, { rightEdgeMs: 61_000, plotWidthPx: 200, pxPerSec: 1 });
    const xc = elasticDotX(61_000, tl, { rightEdgeMs: 61_000, plotWidthPx: 200, pxPerSec: 1 });
    // c is the right edge
    expect(xc).toBeCloseTo(200, 1);
    // a should be further left than xc by the *compressed* distance
    expect(xa).toBeLessThan(xc);
    // Distance compressed: 12px stamp (a→b silence) + 1s b→c at 1px/sec = 1px → 13px
    expect(xc - xa).toBeCloseTo(13, 1);
  });
});
