#!/usr/bin/env bun
/**
 * scripts/perf-baseline.ts — fills `perf-budgets.json` with REAL p50/p95
 * numbers measured against the user's own ~/.claude/projects/ corpus.
 *
 * This is NOT a CI step — it's user-triggered (`bun run perf:baseline`)
 * because it needs the real Tauri shell + a real corpus. CI keeps the
 * provisional values shipped today and rejects regressions > 10 % vs them
 * via `tests/perf.budget.test.ts`.
 *
 * Mode of operation:
 *   1. Boot the Tauri app in dev mode with `?perf=hud&baseline=1` and a
 *      sentinel that drives the four phases under test (cold-start, list-
 *      sessions, session-switch, mode-switch) N times each.
 *   2. Read the `perfStore` ring buffer via the same `get_perf_buffer`
 *      Tauri command the HUD uses, group by phase name, compute p50/p95.
 *   3. Multiply by 1.15 for slack (spec §AC18) and write to
 *      `perf-budgets.json`, flipping `$baselineCorpus` to the real path.
 *
 * Iter-1 limitation: the harness needed to drive the running shell
 * programmatically (Playwright + Tauri-driver) is not yet wired. This
 * script therefore runs in *manual* mode — it tells the user to launch
 * the app with `?perf=hud&baseline=1`, exercise the four flows by hand,
 * then dump the buffer via the HUD's "Copy JSON" button into
 * `perf-baseline.input.json`. The script reads that file and writes the
 * computed budgets.
 *
 * The user-facing path is therefore:
 *   1. `bun run tauri dev`
 *   2. Open the app at `?perf=hud&baseline=1`
 *   3. Switch sessions ≥ 30 times, toggle modes ≥ 30 times
 *   4. Click the HUD "⎘" button → paste into `perf-baseline.input.json`
 *   5. `bun run perf:baseline`
 *
 * That's verbose but honest. Iter-2 wires Tauri-driver to automate it.
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

interface PerfEvent {
  id: number;
  name: string;
  durationMs: number;
  recordedAt: number;
  source: 'ts' | 'rust';
}

interface PhaseBudget {
  p50_ms: number;
  p95_ms: number;
  samples: number;
}

interface PerfBudgets {
  $generatedAt: string;
  $baselineCorpus: string;
  $note?: string;
  phases: Record<string, PhaseBudget>;
}

const REPO_ROOT = resolve(import.meta.dir, '..');
const INPUT_PATH = resolve(REPO_ROOT, 'perf-baseline.input.json');
const BUDGETS_PATH = resolve(REPO_ROOT, 'perf-budgets.json');
const SLACK_FACTOR = 1.15;

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return sorted[idx];
}

function main(): void {
  if (!existsSync(INPUT_PATH)) {
    console.error(`No baseline input found at ${INPUT_PATH}.`);
    console.error('');
    console.error('Manual baselining workflow:');
    console.error('  1. Run `bun run tauri dev`');
    console.error('  2. Open the app with `?perf=hud&baseline=1`');
    console.error('  3. Exercise mode-switch (⌘1/⌘3) and session-switch ≥ 30x each');
    console.error('  4. Click the HUD "⎘" copy button');
    console.error(`  5. Paste the JSON into ${INPUT_PATH}`);
    console.error('  6. Re-run this script.');
    process.exit(1);
  }

  const raw = readFileSync(INPUT_PATH, 'utf8');
  const events: PerfEvent[] = JSON.parse(raw);
  if (!Array.isArray(events)) {
    console.error('perf-baseline.input.json is not an array of PerfEvents.');
    process.exit(2);
  }

  const buckets = new Map<string, number[]>();
  for (const ev of events) {
    if (!ev || typeof ev.name !== 'string' || typeof ev.durationMs !== 'number') continue;
    const arr = buckets.get(ev.name) ?? [];
    arr.push(ev.durationMs);
    buckets.set(ev.name, arr);
  }

  const existing: PerfBudgets = existsSync(BUDGETS_PATH)
    ? JSON.parse(readFileSync(BUDGETS_PATH, 'utf8'))
    : { $generatedAt: '', $baselineCorpus: '', phases: {} };

  const phases: Record<string, PhaseBudget> = { ...existing.phases };
  for (const [name, samples] of buckets) {
    if (samples.length < 5) {
      console.warn(`SKIP ${name}: only ${samples.length} samples (need ≥ 5)`);
      continue;
    }
    samples.sort((a, b) => a - b);
    const p50 = percentile(samples, 50);
    const p95 = percentile(samples, 95);
    phases[name] = {
      p50_ms: Math.round(p50 * SLACK_FACTOR * 100) / 100,
      p95_ms: Math.round(p95 * SLACK_FACTOR * 100) / 100,
      samples: samples.length,
    };
    console.log(
      `OK   ${name.padEnd(28)} p50=${p50.toFixed(1)}ms p95=${p95.toFixed(1)}ms (n=${samples.length})`,
    );
  }

  const out: PerfBudgets = {
    $generatedAt: new Date().toISOString(),
    $baselineCorpus: process.env.HOME ? `${process.env.HOME}/.claude/projects/` : 'unknown',
    $note: `Real baseline from perf-baseline.input.json (slack ${SLACK_FACTOR}x). Regenerate via \`bun run perf:baseline\`.`,
    phases,
  };
  writeFileSync(BUDGETS_PATH, JSON.stringify(out, null, 2) + '\n');
  console.log(`\nWrote ${BUDGETS_PATH}`);
}

main();
