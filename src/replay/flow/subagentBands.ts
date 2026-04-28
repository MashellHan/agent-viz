/**
 * Sub-agent band geometry helpers for the iter-2 Flow view.
 *
 * The Flow surface caps visible nesting at 3 depth levels (vs 4 in the
 * iter-1 timeline) to keep the canvas scannable. Bands deeper than the
 * cap are summarized with a `↳ +N deeper` chip.
 *
 * Per-band hue is shifted off the parent's accent color in OKLCH:
 *   hue += depth * 24°  +  siblingIdx * 12°  (mod 360°)
 * This guarantees adjacent siblings and adjacent depths are visually
 * distinguishable without sacrificing perceptual lightness.
 */

export const MAX_VISIBLE_DEPTH = 3;

export function hueShiftForBand(depth: number, siblingIdx: number): number {
  const raw = depth * 24 + siblingIdx * 12;
  return ((raw % 360) + 360) % 360;
}

export interface DeeperChip {
  deeperBy: number;
  label: string;
}

export function computeDeeperChip(actualDepth: number): DeeperChip | null {
  if (actualDepth <= MAX_VISIBLE_DEPTH) return null;
  const deeperBy = actualDepth - MAX_VISIBLE_DEPTH;
  return { deeperBy, label: `\u21B3 +${deeperBy} deeper` };
}
