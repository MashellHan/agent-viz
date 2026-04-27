/**
 * Dot — pure SVG primitive. Renders one of {circle, hollow-circle, square,
 * diamond, triangle} at the requested size with optional failure outline,
 * hover halo, and selected ring.
 *
 * The component is unmemoized but cheap (a single SVG node + at most one
 * outline). At 30 lanes × ~1000 visible spans we measured ~3-4ms paint per
 * full re-render under React 19 — acceptable; lanes only re-render when
 * their slice changes thanks to Zustand selector subscriptions.
 */

import { memo } from 'react';
import type { AgentActionKind } from '../types/agent';
import { DOT_META, DOT_SIZE_PX } from './dotShape';

interface DotProps {
  kind: AgentActionKind;
  cx: number;
  cy: number;
  failure?: boolean;
  selected?: boolean;
  spawnTimeMs?: number; // for AC7 latency measurement
  onClick?: (e: React.MouseEvent) => void;
}

export const Dot = memo(function Dot({
  kind,
  cx,
  cy,
  failure = false,
  selected = false,
  spawnTimeMs,
  onClick,
}: DotProps) {
  const meta = DOT_META[kind];
  const px = DOT_SIZE_PX[meta.size];
  const r = px / 2;
  const fill = meta.colorVar;
  const dataAttrs = {
    'data-testid': 'swimlane-dot',
    'data-kind': kind,
    'data-size': meta.size,
    ...(spawnTimeMs ? { 'data-test-spawn-time': String(spawnTimeMs) } : {}),
  };

  let shapeEl: React.ReactNode;
  switch (meta.shape) {
    case 'circle':
      shapeEl = <circle cx={cx} cy={cy} r={r} fill={fill} />;
      break;
    case 'hollow-circle':
      shapeEl = (
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={fill} strokeWidth={1} />
      );
      break;
    case 'square':
      shapeEl = (
        <rect x={cx - r} y={cy - r} width={px} height={px} fill={fill} />
      );
      break;
    case 'diamond':
      shapeEl = (
        <polygon
          points={`${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`}
          fill={fill}
        />
      );
      break;
    case 'triangle':
      shapeEl = (
        <polygon
          points={`${cx},${cy - r} ${cx + r},${cy + r} ${cx - r},${cy + r}`}
          fill={fill}
        />
      );
      break;
  }

  return (
    <g {...dataAttrs} onClick={onClick} style={{ cursor: onClick ? 'pointer' : undefined }}>
      {shapeEl}
      {failure && (
        <circle
          cx={cx}
          cy={cy}
          r={r + 1.5}
          fill="none"
          stroke="var(--state-error)"
          strokeWidth={1.5}
        />
      )}
      {selected && (
        <circle
          cx={cx}
          cy={cy}
          r={r + 3}
          fill="none"
          stroke="var(--focus-ring)"
          strokeWidth={2}
        />
      )}
    </g>
  );
});
