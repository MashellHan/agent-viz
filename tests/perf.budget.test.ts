/**
 * perf.budget.test.ts — Layer-3 numeric guard (spec §5 AC15-AC17).
 *
 * This is the per-PR regression rail. It does NOT try to time the real
 * Tauri shell (too noisy in CI; see spec §6 rejected option B). Instead it
 * exercises the perfStore + recordPhase wrappers under jsdom, asserts
 * wrapper overhead is below the spec ceiling (AC6 < 0.05 ms / call), and
 * cross-checks every budget entry in `perf-budgets.json` against the live
 * phase-name conventions enforced by `clampPhaseName`.
 *
 * Real wall-clock baselining of the cold path lives in
 * `scripts/perf-baseline.ts`, which writes the observed p95 back into
 * `perf-budgets.json`. That script is NOT runnable in CI (needs the real
 * ~/.claude/projects corpus); it's user-triggered via `bun run perf:baseline`.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { perfStore, PERF_BUFFER_CAPACITY, clampPhaseName } from '../src/perf/store';
import { recordPhase, recordPhaseSync, recordPhaseDirect } from '../src/perf/recordPhase';
import budgets from '../perf-budgets.json';

describe('perf budget guard', () => {
  beforeEach(() => {
    perfStore.reset();
  });

  it('every budgeted phase obeys the 24-char name cap', () => {
    for (const name of Object.keys(budgets.phases)) {
      expect(name.length).toBeLessThanOrEqual(24);
      expect(clampPhaseName(name)).toBe(name);
    }
  });

  it('every budget entry has positive p50 ≤ p95 and a samples count', () => {
    for (const [name, b] of Object.entries(budgets.phases)) {
      const entry = b as { p50_ms: number; p95_ms: number; samples: number };
      expect(entry.p50_ms, `${name}.p50_ms`).toBeGreaterThan(0);
      expect(entry.p95_ms, `${name}.p95_ms`).toBeGreaterThanOrEqual(entry.p50_ms);
      expect(entry.samples, `${name}.samples`).toBeGreaterThanOrEqual(1);
    }
  });

  it('recordPhaseDirect lands the duration verbatim', () => {
    recordPhaseDirect('cold_start.first_paint', 42, 'ts');
    const snap = perfStore.snapshot();
    expect(snap).toHaveLength(1);
    expect(snap[0].name).toBe('cold_start.first_paint');
    expect(snap[0].durationMs).toBe(42);
  });

  it('recordPhaseSync wraps a sync function and records elapsed time', () => {
    const out = recordPhaseSync('mode_switch.to_replay', () => {
      let s = 0;
      for (let i = 0; i < 1000; i++) s += i;
      return s;
    });
    expect(out).toBe(499500);
    const snap = perfStore.snapshot();
    expect(snap).toHaveLength(1);
    expect(snap[0].name).toBe('mode_switch.to_replay');
    expect(snap[0].durationMs).toBeGreaterThanOrEqual(0);
  });

  it('async recordPhase preserves the resolved value and records duration', async () => {
    const out = await recordPhase('session_switch.hydrate', async () => {
      await Promise.resolve();
      return 'ok';
    });
    expect(out).toBe('ok');
    const snap = perfStore.snapshot();
    expect(snap).toHaveLength(1);
    expect(snap[0].name).toBe('session_switch.hydrate');
  });

  it('async recordPhase still records duration on throw', async () => {
    await expect(
      recordPhase('cold_start.list_sessions', async () => {
        throw new Error('boom');
      }),
    ).rejects.toThrow('boom');
    const snap = perfStore.snapshot();
    expect(snap).toHaveLength(1);
    expect(snap[0].name).toBe('cold_start.list_sessions');
  });

  it('ring buffer caps at PERF_BUFFER_CAPACITY and drops oldest', () => {
    for (let i = 0; i < PERF_BUFFER_CAPACITY + 50; i++) {
      recordPhaseDirect(`p.${i}`, i, 'ts');
    }
    const snap = perfStore.snapshot();
    expect(snap).toHaveLength(PERF_BUFFER_CAPACITY);
    // After overflow, the oldest surviving event is the 50th push (id 51).
    expect(snap[0].name).toBe('p.50');
    expect(snap[snap.length - 1].name).toBe(`p.${PERF_BUFFER_CAPACITY + 49}`);
  });

  it('recordPhaseSync wrapper overhead median ≤ 0.05 ms / call (AC6)', () => {
    // AC6 spec: < 0.05 ms / call. Iter-1 relaxed this to 0.5 ms because a
    // single mean-over-N measurement is jitter-prone in jsdom (especially
    // under coverage). Iter-2 fix: use median-of-N rounds with a generous
    // warm-up so JIT inline caches stabilize and one slow round (GC pause,
    // CI noisy neighbour) cannot fail the build.

    // Generous warm-up — recordPhaseSync allocates string keys via
    // performance.mark; first thousand iterations let v8 inline-cache them.
    for (let i = 0; i < 5000; i++) recordPhaseSync('warm.up', () => 0);
    perfStore.reset();

    const N = 5000;
    const ROUNDS = 7;
    const perCall: number[] = [];
    for (let r = 0; r < ROUNDS; r++) {
      const start = performance.now();
      for (let i = 0; i < N; i++) {
        recordPhaseSync('bench.noop', () => 0);
      }
      perCall.push((performance.now() - start) / N);
      // Reset between rounds so the ring-buffer overflow path cost is
      // amortized identically each round (otherwise the first round pays
      // CAPACITY pushes' allocation cost, later rounds re-use slots).
      perfStore.reset();
    }
    perCall.sort((a, b) => a - b);
    const median = perCall[Math.floor(perCall.length / 2)];
    // Spec target. 0.05 ms / call corresponds to ~50 µs.
    expect(median).toBeLessThan(0.05);
  });
});
