/**
 * windowedPaint — pure layout helper for FlowCanvas.
 *
 * Why this exists (iter-2.1 fix):
 *   The naive "stack every span vertically" layout produced a backing-store
 *   request of `Math.max(480, 16 + N * 64) * dpr` px tall. For the live
 *   `agent-jobs` session N=11475 → 734,416 logical px → ~9.4 GB at DPR=2.
 *   WebKit silently caps canvas backing-store at ~268 MB on macOS; the
 *   allocation returned a zero-byte buffer and `drawRect` calls became
 *   no-ops, producing a blank canvas. (See QA report Sev1.)
 *
 * Strategy: only paint the spans in [current - before, current + after],
 * and translate y so the active span sits at `activeY` (≈200 px) inside
 * a fixed-height visible canvas. Canvas height never exceeds
 * `MAX_CANVAS_HEIGHT_PX` regardless of N, so the silent-cap bug cannot
 * recur. A defensive guard in FlowCanvas warns if it ever does.
 */

/** Hard cap on canvas backing-store height in logical pixels. */
export const MAX_CANVAS_HEIGHT_PX = 1200;

/** Soft sanity guard — anything larger should never happen. */
export const CANVAS_HEIGHT_WARN_PX = 32_000;

export interface WindowedLayoutOpts {
  /** Total span count (frames.length). */
  total: number;
  /** Active frame index (clamped to [0, total-1]). */
  current: number;
  /** Spans painted before the active span (default 30). */
  before?: number;
  /** Spans painted after the active span (default 5). */
  after?: number;
  /** Vertical pixel delta between rows (default 64). */
  rowHeight?: number;
  /** Y-coordinate at which the active span is painted (default 200). */
  activeY?: number;
  /** Visible canvas height; clamped at MAX_CANVAS_HEIGHT_PX (default 480). */
  viewportHeight?: number;
}

export interface WindowedLayout {
  /** First painted span index (inclusive). */
  startIndex: number;
  /** Last painted span index (inclusive). -1 if total === 0. */
  endIndex: number;
  /** Painted span indices in order [startIndex .. endIndex]. */
  indices: number[];
  /** Active span index actually used (clamped). */
  current: number;
  /** Y of the active node in canvas pixels. */
  activeY: number;
  /** Row spacing used. */
  rowHeight: number;
  /** Final visible canvas height in logical pixels (≤ MAX_CANVAS_HEIGHT_PX). */
  canvasHeight: number;
  /** y(i) for any painted index i (returns activeY + (i - current) * rowHeight). */
  yFor: (i: number) => number;
}

export function computeWindowedLayout(opts: WindowedLayoutOpts): WindowedLayout {
  const {
    total,
    current,
    before = 30,
    after = 5,
    rowHeight = 64,
    activeY = 200,
    viewportHeight = 480,
  } = opts;

  const canvasHeight = Math.min(MAX_CANVAS_HEIGHT_PX, Math.max(160, viewportHeight));

  if (total <= 0) {
    return {
      startIndex: 0,
      endIndex: -1,
      indices: [],
      current: 0,
      activeY,
      rowHeight,
      canvasHeight,
      yFor: () => activeY,
    };
  }

  const clampedCurrent = Math.min(Math.max(0, current), total - 1);
  const startIndex = Math.max(0, clampedCurrent - before);
  const endIndex = Math.min(total - 1, clampedCurrent + after);
  const indices: number[] = [];
  for (let i = startIndex; i <= endIndex; i++) indices.push(i);

  const yFor = (i: number) => activeY + (i - clampedCurrent) * rowHeight;

  return {
    startIndex,
    endIndex,
    indices,
    current: clampedCurrent,
    activeY,
    rowHeight,
    canvasHeight,
    yFor,
  };
}
