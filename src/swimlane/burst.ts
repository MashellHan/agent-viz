/**
 * Burst-cluster windowing.
 *
 * Per design spec § 5: trigger when ≥ N=5 dots fall in a 200 ms window AND
 * any pair sits < 2 px apart at the current zoom. We compute incrementally:
 * each new span scans only the trailing K=20 spans, not the full lane.
 *
 * The result is a list of clusters; each cluster collapses into one
 * `BurstGlyph` capsule centred at the mean x. Spans inside a cluster are
 * still tracked (for the hover popover).
 *
 * The implementation is a pure function so it's trivially testable; the
 * store calls it inside a `useMemo` keyed off `(spans, pxPerSec)`.
 */

import type { AgentActionKind, Span } from '../types/agent';

export interface BurstOptions {
  /** Minimum number of spans to qualify as a burst. Default 5. */
  minCount?: number;
  /** Max time between adjacent spans, ms. Default 200. */
  maxGapMs?: number;
  /** Min screen distance trigger between adjacent spans, px. Default 2. */
  triggerPx?: number;
  /** Current zoom — used to convert ms gaps to px. */
  pxPerSec: number;
  /** Trailing window depth to consider when adding spans incrementally. */
  trailingK?: number;
}

export interface BurstCluster {
  /** Indices into the spans array (sorted ascending by timestamp). */
  indices: number[];
  /** Mean timestamp of the cluster, ms. Used to position the capsule. */
  centerMs: number;
  /** Dominant action.kind in the cluster — drives capsule tint. */
  dominantKind: AgentActionKind;
}

/**
 * Compute clusters over the entire span list. Spans MUST be sorted ascending
 * by `timestamp`. O(N) scan; no sort done here.
 */
export function computeBursts(spans: Span[], opts: BurstOptions): BurstCluster[] {
  const minCount = opts.minCount ?? 5;
  const maxGapMs = opts.maxGapMs ?? 200;
  const triggerPx = opts.triggerPx ?? 2;
  const pxPerSec = opts.pxPerSec;
  const minPxGap = (triggerPx * 1000) / pxPerSec; // ms gap that = triggerPx

  const clusters: BurstCluster[] = [];
  if (spans.length < minCount) return clusters;

  let i = 0;
  while (i < spans.length) {
    // Greedily extend a window while neighbours are within both thresholds.
    let j = i;
    while (
      j + 1 < spans.length &&
      spans[j + 1].timestamp - spans[j].timestamp <= maxGapMs &&
      // dot-density trigger: any adjacent pair within `minPxGap` ms
      spans[j + 1].timestamp - spans[j].timestamp <= Math.max(minPxGap, 0)
    ) {
      j++;
    }
    const span = j - i + 1;
    if (span >= minCount) {
      const indices: number[] = [];
      const kindCounts = new Map<AgentActionKind, number>();
      let sumMs = 0;
      for (let k = i; k <= j; k++) {
        indices.push(k);
        sumMs += spans[k].timestamp;
        const kind = spans[k].action.kind;
        kindCounts.set(kind, (kindCounts.get(kind) ?? 0) + 1);
      }
      let dominantKind = spans[i].action.kind;
      let maxCount = 0;
      for (const [k, c] of kindCounts) {
        if (c > maxCount) {
          maxCount = c;
          dominantKind = k;
        }
      }
      clusters.push({ indices, centerMs: sumMs / indices.length, dominantKind });
      i = j + 1;
    } else {
      i++;
    }
  }
  return clusters;
}
