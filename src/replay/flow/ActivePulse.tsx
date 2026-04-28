/**
 * ActivePulse — concentric rings around the active node, animated via
 * Framer Motion spring (stiffness 150 / damping 18). The motion module is
 * lazy-loaded the first time a Flow scene mounts, contributing the +40KB
 * gz budget tracked in the iter-2 design.
 */
import { lazy, Suspense, useEffect, useState } from 'react';

interface PulseLazyProps {
  cx: number;
  cy: number;
  baseRadius: number;
  color: string;
}

const PulseLazy = lazy(async () => {
  const { motion } = await import('framer-motion');
  function Pulse({ cx, cy, baseRadius, color }: PulseLazyProps) {
    return (
      <g data-testid="active-pulse">
        <motion.circle
          cx={cx}
          cy={cy}
          r={baseRadius}
          fill="none"
          stroke={color}
          strokeWidth={2}
          initial={{ scale: 1, opacity: 0.9 }}
          animate={{ scale: 1.6, opacity: 0 }}
          transition={{
            type: 'spring',
            stiffness: 150,
            damping: 18,
            repeat: Infinity,
            repeatDelay: 0.2,
          }}
          style={{ transformOrigin: `${cx}px ${cy}px` }}
        />
        <motion.circle
          cx={cx}
          cy={cy}
          r={baseRadius * 0.7}
          fill={color}
          opacity={0.35}
          initial={{ scale: 1 }}
          animate={{ scale: 1.15 }}
          transition={{
            type: 'spring',
            stiffness: 150,
            damping: 18,
            repeat: Infinity,
            repeatType: 'mirror',
          }}
          style={{ transformOrigin: `${cx}px ${cy}px` }}
        />
      </g>
    );
  }
  return { default: Pulse };
});

export interface ActivePulseProps {
  cx: number;
  cy: number;
  baseRadius?: number;
  color?: string;
}

export function ActivePulse({ cx, cy, baseRadius = 14, color = 'var(--accent)' }: ActivePulseProps) {
  // jsdom + framer-motion can be flaky in tests; defer mount one tick.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(true);
  }, []);
  if (!ready) {
    return <circle cx={cx} cy={cy} r={baseRadius} fill="none" stroke={color} strokeWidth={2} data-testid="active-pulse-fallback" />;
  }
  return (
    <Suspense fallback={<circle cx={cx} cy={cy} r={baseRadius} fill="none" stroke={color} strokeWidth={2} />}>
      <PulseLazy cx={cx} cy={cy} baseRadius={baseRadius} color={color} />
    </Suspense>
  );
}
