/**
 * IslandAmbientHalo — soft kind-color glow behind the Island when any
 * sub-agent is active. CSS-only, GPU-composited (Designer §1, §16).
 *
 * Pure decoration; `pointer-events: none`. Cross-fades on tool change via
 * the underlying CSS `transition: background 200ms ease`.
 */

import type { CSSProperties } from 'react';

interface Props {
  /** Hex color (no `#`-required) of the dominant tool kind, or undefined. */
  colorHex?: string;
  /** True when any sub-agent is active — only then do we render the halo. */
  active: boolean;
}

export function IslandAmbientHalo({ colorHex, active }: Props) {
  if (!active || !colorHex) return null;
  const style: CSSProperties = {
    ['--halo-color' as string]: colorHex,
  };
  return (
    <div
      className="island-ambient-halo"
      data-testid="island-ambient-halo"
      aria-hidden="true"
      style={style}
    />
  );
}
