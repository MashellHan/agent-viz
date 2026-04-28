/**
 * IslandEdge — SVG cubic-Bézier connector from a parent's bottom-center to
 * a child's top-center. State-colored stroke + optional traveling dot.
 *
 * Designer §6 spec:
 *   - active = green stroke 2px + 1px outer glow @30% + single 3px dot
 *     traveling along the path with `<animateMotion dur="1.4s" linear>`
 *   - stuck  = orange stroke 2px, no glow, no dot
 *   - failed = red stroke 2px, no glow, no dot
 *   - done   = grey stroke 1.5px, no glow, no dot
 *   - idle   = grey 1.5px dashed `4 4`, no glow, no dot
 *
 * Auto-suppress rule (per AC + Designer §6): when active edges in the
 * Island exceed `--edge-dot-threshold` (8), the caller passes
 * `showTravelDot={false}`. Reduced motion forces `showTravelDot={false}`.
 *
 * Path geometry: cubic Bézier with control points at 60% vertical-run
 * (Designer §2B). Same control-point logic the Replay edges use.
 *
 * Stable id (AC14): `${parentSpanId}->${childSpanId}` — caller sets
 * `key=` on the wrapping `<g>` accordingly.
 */

import type { CSSProperties } from 'react';
import type { SubAgentStatus } from '../selectors/deriveSubAgentStatus';

export interface IslandEdgeProps {
  /** Stable composite id, also used as React key by the parent. */
  edgeId: string;
  /** Parent anchor (main card bottom-center) in container coordinates. */
  fromX: number;
  fromY: number;
  /** Child anchor (sub card top-center) in container coordinates. */
  toX: number;
  toY: number;
  /** Maps to the per-state visual recipe in Designer §6. */
  state: SubAgentStatus;
  /** Defaults to true; set false if active edges > threshold or reduced motion. */
  showTravelDot?: boolean;
  /** Optional hover/focus stroke bump. */
  emphasized?: boolean;
}

interface StateRecipe {
  color: string;
  width: number;
  glow: boolean;
  dash?: string;
}

const RECIPE: Record<SubAgentStatus, StateRecipe> = {
  active: { color: 'var(--state-live)', width: 2, glow: true },
  stuck: { color: 'var(--kind-subagent)', width: 2, glow: false },
  failed: { color: 'var(--state-error)', width: 2, glow: false },
  done: { color: 'var(--text-tertiary)', width: 1.5, glow: false },
  idle: { color: 'var(--text-tertiary)', width: 1.5, glow: false, dash: '4 4' },
};

/** Build cubic Bézier `d` with 60% vertical-run control points. */
export function bezierPath(fromX: number, fromY: number, toX: number, toY: number): string {
  const dy = toY - fromY;
  const c1y = fromY + dy * 0.6;
  const c2y = toY - dy * 0.6;
  return `M ${fromX} ${fromY} C ${fromX} ${c1y}, ${toX} ${c2y}, ${toX} ${toY}`;
}

export function IslandEdge({
  edgeId,
  fromX,
  fromY,
  toX,
  toY,
  state,
  showTravelDot = true,
  emphasized = false,
}: IslandEdgeProps) {
  const r = RECIPE[state];
  const d = bezierPath(fromX, fromY, toX, toY);
  const strokeW = r.width + (emphasized ? 0.5 : 0);
  const showDot = state === 'active' && showTravelDot;
  const pathId = `edge-path-${cssId(edgeId)}`;
  const glowStyle: CSSProperties | undefined = r.glow
    ? {
        filter: `drop-shadow(0 0 1.5px ${r.color})`,
        opacity: 0.3,
      }
    : undefined;

  return (
    <g
      data-testid="island-edge"
      data-edge-id={edgeId}
      data-state={state}
      data-traveling={showDot ? 'true' : 'false'}
      aria-hidden="true"
    >
      {r.glow && (
        <path d={d} stroke={r.color} strokeWidth={strokeW + 2} fill="none" style={glowStyle} />
      )}
      <path
        id={pathId}
        d={d}
        stroke={r.color}
        strokeWidth={strokeW}
        strokeLinecap="round"
        strokeDasharray={r.dash}
        fill="none"
      />
      {showDot && (
        <circle r={3} fill={r.color} opacity={0.95} data-testid="island-edge-dot">
          <animateMotion dur="1.4s" repeatCount="indefinite" calcMode="linear">
            <mpath xlinkHref={`#${pathId}`} />
          </animateMotion>
        </circle>
      )}
    </g>
  );
}

/** Sanitize a span id for use as an SVG element id. */
function cssId(s: string): string {
  return s.replace(/[^a-zA-Z0-9_-]/g, '_');
}
