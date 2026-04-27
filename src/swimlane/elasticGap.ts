/**
 * Elastic-gap timeline (⌘E mode).
 *
 * Spec (02-design.md §3): silences longer than `silenceThresholdMs` collapse
 * to a fixed `stampPx` width. The mapping is per-lane and pure: given a sorted
 * span list, we produce a piecewise-linear function `tsToCompressedMs(ts)`
 * that the dot positioner consults instead of the wall-clock identity.
 *
 * We expose two surfaces:
 *   - `buildElasticTimeline(spans, opts)` — pre-compute once per lane render.
 *   - `elasticDotX(ts, timeline, posInput)` — drop-in replacement for
 *     `dotXForTimestamp` that uses the timeline.
 *
 * The compressed mapping is anchored at the latest span (right edge), so
 * "now" stays pinned regardless of historical compression — matches
 * Designer's intent that the live edge never jumps under the cursor.
 */

import type { Span } from '../types/agent';

export interface ElasticOptions {
  /** Silences strictly greater than this collapse to a stamp. */
  silenceThresholdMs: number;
  /** Compressed visual width (px) for each silence stamp. */
  stampPx: number;
  /** Current zoom (px/sec) — used to convert stampPx back to ms-equivalent. */
  pxPerSec: number;
}

export interface ElasticGap {
  /** Original wall-clock span [startMs, endMs). */
  startMs: number;
  endMs: number;
  /** Original duration ms. */
  origMs: number;
  /** "Visual ms" the gap occupies after compression (stampPx → ms equivalent). */
  visualMs: number;
}

export interface ElasticTimeline {
  /** Subset of spans visible AFTER compression (currently equal to input). */
  compressedSpans: Span[];
  /** Compressed silences, in chronological order. */
  gaps: ElasticGap[];
  /** Total px saved across all gaps (stat for the toolbar pill). */
  totalSavingsPx: number;
  /** Internal: cumulative offset table — [(origMs, virtualMsAtThatPoint)]. */
  _anchors: Array<{ origMs: number; virtualMs: number }>;
}

/**
 * Build the piecewise mapping from real ms → "virtual ms" (a synthetic
 * timeline where silences are shorter). The virtual axis grows monotonically
 * with the real axis; identity outside silences.
 */
export function buildElasticTimeline(
  spans: Span[],
  opts: ElasticOptions,
): ElasticTimeline {
  if (spans.length === 0) {
    return { compressedSpans: spans, gaps: [], totalSavingsPx: 0, _anchors: [] };
  }
  const sorted = [...spans].sort((a, b) => a.timestamp - b.timestamp);
  const stampMs = (opts.stampPx * 1000) / Math.max(opts.pxPerSec, 0.001);
  const gaps: ElasticGap[] = [];
  const anchors: Array<{ origMs: number; virtualMs: number }> = [];

  // Anchor the virtual axis at the first span: virtualMs(first) = first.timestamp
  let virtualOffset = 0; // cumulative ms removed
  anchors.push({ origMs: sorted[0].timestamp, virtualMs: sorted[0].timestamp });

  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1].timestamp;
    const cur = sorted[i].timestamp;
    const gap = cur - prev;
    if (gap > opts.silenceThresholdMs) {
      // Compress: remove (gap - stampMs) ms from the virtual axis.
      const removed = gap - stampMs;
      gaps.push({ startMs: prev, endMs: cur, origMs: gap, visualMs: stampMs });
      virtualOffset += removed;
      // Anchor at cur with the new offset applied.
      anchors.push({ origMs: cur, virtualMs: cur - virtualOffset });
    } else {
      anchors.push({ origMs: cur, virtualMs: cur - virtualOffset });
    }
  }

  const totalSavingsPx = (virtualOffset * opts.pxPerSec) / 1000;
  return {
    compressedSpans: sorted,
    gaps,
    totalSavingsPx,
    _anchors: anchors,
  };
}

/**
 * Map a real wall-clock ms to a virtual ms using the timeline's piecewise
 * linear mapping. For ms outside the anchor range, falls back to identity
 * adjusted by the boundary virtualOffset.
 */
export function realToVirtualMs(realMs: number, tl: ElasticTimeline): number {
  const a = tl._anchors;
  if (a.length === 0) return realMs;
  if (realMs <= a[0].origMs) {
    // Before first span: identity (no compression upstream).
    return realMs - (a[0].origMs - a[0].virtualMs);
  }
  if (realMs >= a[a.length - 1].origMs) {
    // After last span: identity from last anchor onward.
    const last = a[a.length - 1];
    return last.virtualMs + (realMs - last.origMs);
  }
  // Binary search the bracketing anchors.
  let lo = 0;
  let hi = a.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (a[mid].origMs <= realMs) lo = mid;
    else hi = mid;
  }
  // Inside [a[lo], a[hi]]: check whether this is a compressed segment.
  const A = a[lo];
  const B = a[hi];
  const origSpan = B.origMs - A.origMs;
  const virtSpan = B.virtualMs - A.virtualMs;
  if (origSpan <= 0) return A.virtualMs;
  const t = (realMs - A.origMs) / origSpan;
  return A.virtualMs + t * virtSpan;
}

/**
 * Drop-in replacement for dotXForTimestamp that respects elastic compression.
 * The right edge (rightEdgeMs) is mapped through the timeline too, so the
 * live cursor stays pinned to the latest activity.
 */
export function elasticDotX(
  realMs: number,
  tl: ElasticTimeline,
  pos: { rightEdgeMs: number; plotWidthPx: number; pxPerSec: number },
): number {
  const virtualNow = realToVirtualMs(pos.rightEdgeMs, tl);
  const virtualMe = realToVirtualMs(realMs, tl);
  const ageVirtualMs = virtualNow - virtualMe;
  return pos.plotWidthPx - (ageVirtualMs * pos.pxPerSec) / 1000;
}
