/**
 * recordPhase — the Layer-1 wrapper that times a sync or async unit of
 * work and pushes it into `perfStore`.
 *
 * Uses `performance.mark` / `performance.measure` so timings show up in
 * Chrome DevTools' Performance tab AND in the in-app HUD. Falls back to
 * `performance.now()` deltas in environments where the Performance Timeline
 * API is unavailable (jsdom under some configurations).
 *
 * Phase-naming convention (Q-DEV-5): `<surface>.<step>` (snake_case),
 * capped at 24 chars. Examples: `cold_start.scan_root`,
 * `mode_switch.flow_to_overview`, `session_switch.hydrate`.
 */

import { perfStore, type PerfEvent } from './store';

function nowMs(): number {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}

function safeMark(name: string): void {
  try {
    if (typeof performance !== 'undefined' && typeof performance.mark === 'function') {
      performance.mark(name);
    }
  } catch {
    /* mark name collisions / quota — silent */
  }
}

function safeMeasure(name: string, start: string, end: string): void {
  try {
    if (typeof performance !== 'undefined' && typeof performance.measure === 'function') {
      performance.measure(name, start, end);
    }
  } catch {
    /* missing marks — silent */
  }
}

let seq = 0;
function uniqueMark(name: string, suffix: string): string {
  // performance.mark names are global; salt with a monotonic counter so
  // repeated calls in the same tick don't conflict.
  seq = (seq + 1) | 0;
  return `agent-viz:${name}:${suffix}:${seq}`;
}

export function recordPhaseSync<T>(name: string, fn: () => T): T {
  const startMark = uniqueMark(name, 'start');
  const endMark = uniqueMark(name, 'end');
  safeMark(startMark);
  const t0 = nowMs();
  try {
    return fn();
  } finally {
    const t1 = nowMs();
    safeMark(endMark);
    safeMeasure(`agent-viz:${name}`, startMark, endMark);
    perfStore.push(name, t1 - t0, 'ts');
  }
}

export async function recordPhase<T>(name: string, fn: () => Promise<T> | T): Promise<T> {
  const startMark = uniqueMark(name, 'start');
  const endMark = uniqueMark(name, 'end');
  safeMark(startMark);
  const t0 = nowMs();
  try {
    return await fn();
  } finally {
    const t1 = nowMs();
    safeMark(endMark);
    safeMeasure(`agent-viz:${name}`, startMark, endMark);
    perfStore.push(name, t1 - t0, 'ts');
  }
}

/**
 * Direct emitter for already-measured durations (e.g., values forwarded from
 * the Rust side or computed by react-profiler hooks).
 */
export function recordPhaseDirect(
  name: string,
  durationMs: number,
  source: 'ts' | 'rust' = 'ts',
): PerfEvent {
  return perfStore.push(name, durationMs, source);
}
