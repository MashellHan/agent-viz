/**
 * EdgeWithParticles — a single SVG cubic bezier with 3 staggered particles
 * traveling along it via native <animateMotion>. Animation duration scales
 * inversely with playback speed: dur = 0.8s / speed.
 *
 * The triple-tail shape (lead r=5, mid r=3, tail r=2 with begin offsets
 * 0s / -0.15s / -0.3s) creates a perceived "comet" without GPU overhead.
 */
import { useId } from 'react';

interface Point {
  x: number;
  y: number;
}

export interface EdgeWithParticlesProps {
  from: Point;
  to: Point;
  /** Edge token CSS variable name (e.g. 'var(--edge-call)'). */
  stroke: string;
  /** Playback speed multiplier — affects particle dur. */
  speed: number;
  /** Curvature factor (0 = straight, 0.25 default per spec). */
  curvature?: number;
  /** Show the trailing particles (off when not the active edge). */
  showParticles?: boolean;
  /** Stroke dash pattern for non-active states. */
  dashed?: boolean;
}

export function bezierPath(from: Point, to: Point, curvature = 0.25): string {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  // Control points pulled toward the longer axis * curvature.
  const horizDominant = Math.abs(dx) >= Math.abs(dy);
  const cx1 = horizDominant ? from.x + dx * curvature : from.x;
  const cy1 = horizDominant ? from.y : from.y + dy * curvature;
  const cx2 = horizDominant ? to.x - dx * curvature : to.x;
  const cy2 = horizDominant ? to.y : to.y - dy * curvature;
  // Suppress unused len warning while keeping the value documented for future tweaks.
  void len;
  return `M ${from.x} ${from.y} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${to.x} ${to.y}`;
}

/** Particle dur in seconds for an `<animateMotion>` element. */
export function particleDurSeconds(speed: number): number {
  const sp = speed > 0 ? speed : 1;
  return 0.8 / sp;
}

export function EdgeWithParticles({
  from,
  to,
  stroke,
  speed,
  curvature = 0.25,
  showParticles = true,
  dashed = false,
}: EdgeWithParticlesProps) {
  const pathId = useId();
  const d = bezierPath(from, to, curvature);
  const dur = `${particleDurSeconds(speed)}s`;
  return (
    <g data-testid="edge-with-particles">
      <path
        id={pathId}
        d={d}
        fill="none"
        stroke={stroke}
        strokeWidth={dashed ? 1 : 1.5}
        strokeDasharray={dashed ? '4 4' : undefined}
        opacity={showParticles ? 1 : 0.6}
      />
      {showParticles && (
        <>
          <circle r={5} fill="var(--particle-lead)" data-particle="lead">
            <animateMotion dur={dur} begin="0s" repeatCount="indefinite">
              <mpath xlinkHref={`#${pathId}`} />
            </animateMotion>
          </circle>
          <circle r={3} fill="var(--particle-mid)" data-particle="mid">
            <animateMotion dur={dur} begin="-0.15s" repeatCount="indefinite">
              <mpath xlinkHref={`#${pathId}`} />
            </animateMotion>
          </circle>
          <circle r={2} fill="var(--particle-tail)" data-particle="tail">
            <animateMotion dur={dur} begin="-0.3s" repeatCount="indefinite">
              <mpath xlinkHref={`#${pathId}`} />
            </animateMotion>
          </circle>
        </>
      )}
    </g>
  );
}
