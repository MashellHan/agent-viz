/**
 * BurstGlyph — 22×12 capsule, dominant-kind tinted, with a `·N` label.
 * Click delegates to the parent (which opens the inline-strip popover —
 * deferred to a follow-up; not in iter-1 must-haves).
 */

import { memo } from 'react';
import type { AgentActionKind } from '../types/agent';
import { DOT_META } from './dotShape';

interface BurstGlyphProps {
  cx: number;
  cy: number;
  count: number;
  dominantKind: AgentActionKind;
  onClick?: () => void;
}

export const BurstGlyph = memo(function BurstGlyph({
  cx,
  cy,
  count,
  dominantKind,
  onClick,
}: BurstGlyphProps) {
  const w = 22;
  const h = 12;
  const fillVar = DOT_META[dominantKind].colorVar;
  const label = count >= 99 ? '·99+' : `·${count}`;
  return (
    <g
      data-testid="swimlane-burst"
      data-count={count}
      transform={`translate(${cx - w / 2}, ${cy - h / 2})`}
      onClick={onClick}
      style={{ cursor: onClick ? 'pointer' : undefined }}
    >
      <rect
        x={0}
        y={0}
        width={w}
        height={h}
        rx={6}
        fill={fillVar}
        opacity={0.14}
        stroke="var(--border-strong)"
        strokeWidth={1}
      />
      <text
        x={w / 2}
        y={h / 2 + 3}
        textAnchor="middle"
        fontSize={9}
        fontWeight={600}
        fill="var(--text-body)"
      >
        {label}
      </text>
    </g>
  );
});
