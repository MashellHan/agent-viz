/**
 * Spring constants for the Agent Overview Island (Pass B).
 *
 * Source of truth: `docs/features/agent-overview-island/02-design.md` § 3.
 * All four springs are tuned near-critical (zero/near-zero overshoot) to
 * stay calm at densities up to 20 simultaneous animations. Apple HIG
 * `UISpringTimingParameters(mass:stiffness:damping:initialVelocity:)`
 * uses the same `{mass, stiffness, damping}` shape; Framer Motion
 * `transition: { type: 'spring', ...}` consumes the same triplet.
 *
 * `damping ratio = damping / (2 * sqrt(stiffness * mass))`. We sit in the
 * 0.78–0.85 band Apple describes as "natural" in WWDC 2018 *Designing
 * Fluid Interfaces*.
 */

export interface SpringPreset {
  /** Force per unit displacement. Higher = snappier, shorter perceived duration. */
  stiffness: number;
  /** Velocity-proportional resistance. Higher = less overshoot. */
  damping: number;
  /** Inertia. Higher = heavier feel, slower to start and stop. */
  mass: number;
}

/** Sub-agent enters (slight bounce — a spawn is a positive event to notice). */
export const SPRING_CHILD_ENTER: SpringPreset = {
  stiffness: 320,
  damping: 28,
  mass: 1,
};

/** Sub-agent exits (faster, fully damped — exits should not draw attention). */
export const SPRING_CHILD_EXIT: SpringPreset = {
  stiffness: 380,
  damping: 32,
  mass: 1,
};

/** Card → expanded overlay (softer/longer — the iconic Dynamic-Island moment). */
export const SPRING_CARD_EXPAND: SpringPreset = {
  stiffness: 260,
  damping: 26,
  mass: 1,
};

/** Topology swap on session change (heaviest — signals "bigger event"). */
export const SPRING_TOPOLOGY_SWAP: SpringPreset = {
  stiffness: 180,
  damping: 24,
  mass: 1.1,
};

/**
 * Reduced-motion replacement: 120 ms opacity-only crossfade. Returned as a
 * Framer Motion `Tween` shape so callers can spread it directly into a
 * `transition` prop.
 *
 * Per Designer § 10: under `prefers-reduced-motion: reduce` ALL four springs
 * collapse to this single tween — no transform interpolation, no scale, no
 * stroke-dash, no traveling dot.
 */
export const REDUCED_MOTION_TWEEN = {
  type: 'tween' as const,
  duration: 0.12,
  ease: [0.2, 0, 0, 1] as [number, number, number, number],
};
