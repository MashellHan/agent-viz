/**
 * Pure positioning math for the swimlane plot area.
 *
 * Coordinate model:
 *   - The plot area is `plotWidthPx` wide.
 *   - The right edge of the plot is "now" (or the scrub cursor).
 *   - Time advances rightward as wall-clock advances; older events sit further
 *     left.
 *   - `pxPerSec` controls zoom. e.g., 10-min visible window over 880 px →
 *     pxPerSec = 880 / 600 ≈ 1.467.
 *
 * A span at timestamp T renders at:
 *   x = plotWidthPx - (rightEdgeMs - T) * pxPerSec / 1000
 *
 * Spans older than the visible window produce x < 0 (caller may cull them).
 */

export interface PositionInput {
  /** Span's wall-clock timestamp, ms epoch. */
  timestampMs: number;
  /** "Now" or scrub cursor in ms epoch. */
  rightEdgeMs: number;
  /** Visible plot width in px. */
  plotWidthPx: number;
  /** Current zoom. */
  pxPerSec: number;
}

export function dotXForTimestamp(input: PositionInput): number {
  const { timestampMs, rightEdgeMs, plotWidthPx, pxPerSec } = input;
  const ageMs = rightEdgeMs - timestampMs;
  return plotWidthPx - (ageMs * pxPerSec) / 1000;
}

/**
 * Inverse: given a cursor x in the plot area, return the wall-clock ms it
 * represents. Used by the Rewind dragger.
 */
export function timestampForDotX(args: {
  x: number;
  rightEdgeMs: number;
  plotWidthPx: number;
  pxPerSec: number;
}): number {
  const { x, rightEdgeMs, plotWidthPx, pxPerSec } = args;
  const offsetPx = plotWidthPx - x;
  const ageMs = (offsetPx * 1000) / pxPerSec;
  return rightEdgeMs - ageMs;
}

export const ZOOM_PRESETS = {
  '1m': 60_000,
  '10m': 10 * 60_000,
  '1h': 60 * 60_000,
  '6h': 6 * 60 * 60_000,
} as const;
export type ZoomPreset = keyof typeof ZOOM_PRESETS;

/** Convert a zoom preset (visible window) + plot width → pxPerSec. */
export function pxPerSecForZoom(preset: ZoomPreset, plotWidthPx: number): number {
  const windowMs = ZOOM_PRESETS[preset];
  return (plotWidthPx * 1000) / windowMs;
}
