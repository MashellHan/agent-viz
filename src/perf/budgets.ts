/**
 * perf-budgets loader. Reads the checked-in `perf-budgets.json` at the
 * repo root via Vite's raw import, then exposes a `getBudget(name)` lookup
 * for the HUD's threshold coloring and Δ column. Loading is a one-shot
 * synchronous side-effect; failures degrade silently to "no budget" — the
 * HUD renders neutral.
 *
 * Schema mirror of the JSON file:
 *   {
 *     "$generatedAt": "ISO-8601",
 *     "$baselineCorpus": "absolute path or notes",
 *     "phases": {
 *       "<name>": { "p50_ms": number, "p95_ms": number, "samples": number }
 *     }
 *   }
 */

import budgetsRaw from '../../perf-budgets.json';

export interface PhaseBudget {
  p50_ms: number;
  p95_ms: number;
  samples: number;
}

export interface PerfBudgets {
  $generatedAt: string;
  $baselineCorpus: string;
  $note?: string;
  phases: Record<string, PhaseBudget>;
}

const budgets = budgetsRaw as PerfBudgets;

export function getBudget(name: string): PhaseBudget | undefined {
  return budgets.phases?.[name];
}

export function allBudgets(): PerfBudgets {
  return budgets;
}
