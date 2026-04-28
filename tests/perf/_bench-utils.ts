/**
 * tests/perf/_bench-utils.ts — shared helpers for the Layer-3 perf benches.
 *
 * Each bench in this folder follows the same protocol:
 *   1. Build the deterministic corpus via `synthesizeCorpus`.
 *   2. Wire `@tauri-apps/api/core` `invoke` to return that corpus.
 *   3. Run the surface-under-test N times (warm-up + N=5 measured).
 *   4. Compute median (P50) of measured samples.
 *   5. Assert median <= budget.<phase>.p95_ms × SLACK (default 1.10).
 *
 * SLACK is 10% over the budget's existing p95 figure — i.e., we are guarding
 * regressions, not enforcing the absolute p95 bound (the budget itself
 * already bakes in slack via `scripts/perf-baseline.ts`'s 1.15× factor).
 *
 * NOTE on environment: these benches run under jsdom + vitest, NOT inside
 * the Tauri webview. The numbers are therefore CI-stable proxies, not real
 * user wall-clocks. Real-shell baselining lives in
 * `scripts/perf-baseline.ts`.
 */
import budgets from '../../perf-budgets.json';

export const PERF_BUDGET_SLACK = 1.1;

export function median(xs: number[]): number {
  if (xs.length === 0) return 0;
  const sorted = xs.slice().sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

export function p95(xs: number[]): number {
  if (xs.length === 0) return 0;
  const sorted = xs.slice().sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1);
  return sorted[Math.max(0, idx)];
}

export interface PhaseBudget {
  p50_ms: number;
  p95_ms: number;
  samples: number;
}
const phases = (budgets as { phases: Record<string, PhaseBudget> }).phases;

export function budgetFor(phase: string): PhaseBudget {
  const b = phases[phase];
  if (!b) throw new Error(`No budget entry for phase "${phase}" in perf-budgets.json`);
  return b;
}

/**
 * Assert that the observed median is within `slack`× of the phase's p95.
 * Pretty-prints all samples on failure so CI logs are debuggable.
 */
export function assertWithinBudget(
  phase: string,
  samples: number[],
  slack = PERF_BUDGET_SLACK,
): void {
  const b = budgetFor(phase);
  const med = median(samples);
  const ceiling = b.p95_ms * slack;
  if (med > ceiling) {
    throw new Error(
      `[perf-guard] ${phase} median=${med.toFixed(2)}ms exceeds ` +
        `budget p95=${b.p95_ms}ms × ${slack} = ${ceiling.toFixed(2)}ms. ` +
        `samples=[${samples.map((s) => s.toFixed(2)).join(', ')}]`,
    );
  }
}

export function nowMs(): number {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}

/** Run `fn` once for warm-up, discard, then run N times and return samples. */
export async function timeN(n: number, fn: () => Promise<void> | void): Promise<number[]> {
  // Warm-up
  await fn();
  const samples: number[] = [];
  for (let i = 0; i < n; i++) {
    const t0 = nowMs();
    await fn();
    samples.push(nowMs() - t0);
  }
  return samples;
}
