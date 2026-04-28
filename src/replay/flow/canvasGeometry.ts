/**
 * Pure helpers extracted from FlowCanvas (flow-layout-redesign iter-1).
 *  - computeNodeX: clamp() x-anchor so labels never clip at the lane edges.
 *  - computeOverflow: above/below window counts for the overflow chips.
 *  - shouldShowOrdinalRuler: <6 nodes in window triggers the ruler.
 */
import type { Lane } from './lanes';
import { LANE_X_FRACTIONS, LANE_WIDTHS } from './lanes';

export interface NodeXArgs {
  lane: Lane;
  /** Canvas width in CSS pixels. */
  width: number;
  /** Node card width in CSS pixels. */
  nodeWidth: number;
  /** Inner padding from the lane edge. Default 8. */
  padding?: number;
}

/**
 * Returns the LEFT x of the node card so it lands inside its lane band
 * regardless of card width vs lane width. Replaces the iter-3 formula
 * `LANE_X_FRACTIONS[lane] * width` (which set x = lane center, causing
 * left-clipping in the narrow USER lane).
 */
export function computeNodeX(args: NodeXArgs): number {
  const { lane, width, nodeWidth, padding = 8 } = args;
  const laneLeft = (LANE_X_FRACTIONS[lane] - LANE_WIDTHS[lane] / 2) * width;
  const laneRight = (LANE_X_FRACTIONS[lane] + LANE_WIDTHS[lane] / 2) * width;
  const laneCenter = LANE_X_FRACTIONS[lane] * width;
  const ideal = laneCenter - nodeWidth / 2;
  const min = laneLeft + padding;
  const max = laneRight - nodeWidth - padding;
  // If the node is wider than the lane minus padding, anchor to the lane left+padding.
  if (max < min) return min;
  return Math.min(Math.max(ideal, min), max);
}

export interface OverflowArgs {
  total: number;
  startIndex: number;
  endIndex: number;
}

export interface OverflowCue {
  above: number;
  below: number;
}

export function computeOverflow({ total, startIndex, endIndex }: OverflowArgs): OverflowCue {
  if (total <= 0) return { above: 0, below: 0 };
  return {
    above: Math.max(0, startIndex),
    below: Math.max(0, total - 1 - endIndex),
  };
}

export function shouldShowOrdinalRuler(visibleCount: number): boolean {
  return visibleCount > 0 && visibleCount < 6;
}
