/**
 * Ordinal frame model — Frame N = the Nth span in the session.
 *
 * Spans are pre-sorted by (timestamp ASC, parentId-nullness ASC, id ASC) so
 * sub-agent (sidechain) spans interleave with main-thread spans by wall-clock
 * order, deterministic when timestamps tie.
 *
 * Public API:
 *   sortSpans(spans)  → Span[]      — canonical chronological ordering
 *   frameToSpan(frames, idx) → Span | undefined
 *   wallClockToFrame(frames, ms) → number  — binary search; returns the latest
 *                                            frame whose timestamp ≤ ms (or 0)
 *   frameToWallClock(frames, idx) → number — convenience for the scrubber
 *   clampFrame(frames, idx) → number       — guard for step / scrub
 */

import type { Span } from '../types/agent';

export function sortSpans(spans: Span[]): Span[] {
  // Stable sort: timestamp asc, parentId-nullness asc (parents before children
  // when they tie), id asc (deterministic).
  const out = spans.slice();
  out.sort((a, b) => {
    if (a.timestamp !== b.timestamp) return a.timestamp - b.timestamp;
    const aHasParent = a.parentId ? 1 : 0;
    const bHasParent = b.parentId ? 1 : 0;
    if (aHasParent !== bHasParent) return aHasParent - bHasParent;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
  return out;
}

export function clampFrame(frames: Span[], idx: number): number {
  if (frames.length === 0) return 0;
  if (idx < 0) return 0;
  if (idx >= frames.length) return frames.length - 1;
  return Math.floor(idx);
}

export function frameToSpan(frames: Span[], idx: number): Span | undefined {
  const i = clampFrame(frames, idx);
  return frames[i];
}

export function frameToWallClock(frames: Span[], idx: number): number {
  const sp = frameToSpan(frames, idx);
  return sp?.timestamp ?? 0;
}

/** Binary search: latest frame with timestamp ≤ ms. */
export function wallClockToFrame(frames: Span[], ms: number): number {
  if (frames.length === 0) return 0;
  if (ms <= frames[0].timestamp) return 0;
  if (ms >= frames[frames.length - 1].timestamp) return frames.length - 1;
  let lo = 0;
  let hi = frames.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >>> 1;
    if (frames[mid].timestamp <= ms) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

/** 1× = 8 frames per second. */
export const FPS_AT_1X = 8;
export const SPEED_PRESETS = [0.25, 0.5, 1, 2, 4, 8] as const;
export type Speed = (typeof SPEED_PRESETS)[number];

export function speedToFps(speed: Speed): number {
  return FPS_AT_1X * speed;
}

export function speedToTickMs(speed: Speed): number {
  return 1000 / speedToFps(speed);
}
