/**
 * IslandEdgeBundle — Cluster-mode trunk + per-child Béziers.
 *
 * Designer §2C: instead of N independent Béziers from main center, edges
 * share a 24 px tangent stub straight down from main's bottom anchor,
 * then split horizontally at the trunk's tip into per-child Béziers.
 * (Dendrogram-style edge bundling.)
 *
 * The per-child branch keeps the per-child state color (active glow,
 * stuck/failed coloring, etc.); only the trunk renders as a single thick
 * neutral stroke ("there is one parent here").
 */

import type { SubAgentStatus } from '../selectors/deriveSubAgentStatus';
import { bezierPath, IslandEdge } from './IslandEdge';

export interface BundleChild {
  edgeId: string;
  toX: number;
  toY: number;
  state: SubAgentStatus;
}

export interface IslandEdgeBundleProps {
  /** Parent anchor (main card bottom-center). */
  fromX: number;
  fromY: number;
  /** Trunk length in pixels (Designer §2C: 24). */
  trunkLength?: number;
  /** Children that share this trunk. */
  children: readonly BundleChild[];
  /** Whether to draw the traveling dots on active edges (caller-controlled). */
  showTravelDot?: boolean;
}

export function IslandEdgeBundle({
  fromX,
  fromY,
  trunkLength = 24,
  children,
  showTravelDot = true,
}: IslandEdgeBundleProps) {
  const trunkEndY = fromY + trunkLength;
  // The trunk is a straight vertical line drawn as a path so it composes
  // with the per-child Béziers in one SVG group.
  const trunkD = `M ${fromX} ${fromY} L ${fromX} ${trunkEndY}`;
  return (
    <g data-testid="island-edge-bundle" aria-hidden="true">
      <path
        d={trunkD}
        stroke="var(--text-tertiary)"
        strokeWidth={1.5}
        strokeLinecap="round"
        fill="none"
        data-testid="bundle-trunk"
      />
      {children.map((c) => (
        <IslandEdge
          key={c.edgeId}
          edgeId={c.edgeId}
          fromX={fromX}
          fromY={trunkEndY}
          toX={c.toX}
          toY={c.toY}
          state={c.state}
          showTravelDot={showTravelDot}
        />
      ))}
    </g>
  );
}

/** Convenience: bezier path from trunk-end to a child anchor. */
export function bundlePathTo(fromX: number, trunkEndY: number, toX: number, toY: number) {
  return bezierPath(fromX, trunkEndY, toX, toY);
}
