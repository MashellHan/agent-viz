/**
 * deriveMainAgentCounters — tier-split aggregation for the MainAgentStrip.
 *
 * Returns three buckets — `main` (parent agent, isSidechain=false),
 * `sub` (sidechain spans, excluding acompact snapshots), and `total`
 * (main+sub, files-set unioned to avoid double-counting paths touched
 * by both tiers per AC10) — plus a separate `acompact` rollup for the
 * footer chip (AC8) and `wallClockMs` / `activeMs` for the started-and-
 * active label (AC5/AC6).
 *
 * Cost is **per-span resolved** (Q-DESIGN-5): each span's `model` is
 * looked up against the pricing table and its tokens converted to cost
 * individually, then summed into its tier bucket. This matches pew's
 * semantics and correctly attributes cost when a session mixes Opus
 * sub-agents with a Sonnet parent. If a tier contains any unpriced
 * (model + source unknown) tokens, that tier's cost is `null` rather
 * than a fallback `$0` — see AC4. TOTAL cost is `null` if either
 * MAIN or SUB is `null` (mixed-known/unknown TOTAL handling per the
 * Edge Cases table in 02-design.md).
 *
 * acompact spans (raw.agentId starts with `acompact-`, see
 * `isAcompactSnapshot`) are excluded from MAIN/SUB/TOTAL counters per
 * AC7 and surfaced via `acompact` for the footer (AC8).
 *
 * Files dedupe: `file_edit ∪ file_write` only; `file_read` excluded
 * (consistent with the v0.4.11 contract). TOTAL.files is the union of
 * the MAIN and SUB sets, NOT the sum (AC10).
 *
 * The legacy top-level `spans` / `files` / `tokens` / `startedAt` fields
 * mirror the TOTAL bucket so v0.4.11 callers compile unchanged.
 *
 * Performance: single O(N) pass over spans; per-span cost lookup is an
 * exact-map probe + ≤3 prefix tests. AC11 reducer-style incremental API
 * is intentionally NOT introduced in iter-1 — the existing memo at the
 * MainAgentStrip caller satisfies the "<5 ms for 1k+10" benchmark in
 * profiling, and a structure-sharing reducer adds API surface that
 * insights-usage will likely want to reshape anyway. Logged as a
 * follow-up in 03-tech.md.
 */
import type { Session, Span } from '../../types/agent';
import { deriveActiveDuration } from './deriveActiveDuration';
import { isAcompactSnapshot } from './isAcompactSnapshot';
import { estimateCost, lookupPricing } from './pricing';

export interface TierCounters {
  spans: number;
  files: number;
  tokens: number;
  /** USD cost, `null` if any contributing span resolved to unpriced. */
  cost: number | null;
}

export interface AcompactCounters {
  spans: number;
  tokens: number;
}

export interface MainAgentCounters {
  main: TierCounters;
  sub: TierCounters;
  total: TierCounters;
  acompact: AcompactCounters;
  startedAt: number;
  /** `lastActivityAt − startedAt`, never negative. */
  wallClockMs: number;
  /** Sum of inter-span gaps under ACTIVE_GAP_THRESHOLD_MS. */
  activeMs: number;

  // Legacy mirror of TOTAL — keeps v0.4.11 callers compiling.
  spans: number;
  files: number;
  tokens: number;
}

interface TierAccum {
  spans: number;
  fileSet: Set<string>;
  tokens: number;
  cost: number;
  /** True iff at least one contributing span was unpriced — flips cost to null. */
  hasUnknownPrice: boolean;
}

const newAccum = (): TierAccum => ({
  spans: 0,
  fileSet: new Set(),
  tokens: 0,
  cost: 0,
  hasUnknownPrice: false,
});

function settleTier(a: TierAccum): TierCounters {
  // Cost is `null` (renders as `—`) iff at least one contributing span
  // had an unpriced model — see AC4. An empty tier (no spans) shows
  // `$0.00`, not `—`, since there's no missing data, just no traffic.
  return {
    spans: a.spans,
    files: a.fileSet.size,
    tokens: a.tokens,
    cost: a.hasUnknownPrice ? null : a.cost,
  };
}

export function deriveMainAgentCounters(
  session: Session,
  spans: Span[],
): MainAgentCounters {
  const main = newAccum();
  const sub = newAccum();
  let acompactSpans = 0;
  let acompactTokens = 0;

  for (const sp of spans) {
    if (isAcompactSnapshot(sp)) {
      acompactSpans += 1;
      const tu = sp.tokenUsage;
      if (tu) acompactTokens += tu.input + tu.output + tu.cacheRead + tu.cacheCreate;
      continue;
    }

    const bucket = sp.isSidechain ? sub : main;
    bucket.spans += 1;

    const k = sp.action.kind;
    if (k === 'file_edit' || k === 'file_write') {
      const path = sp.action.filePath;
      if (path) bucket.fileSet.add(path);
    }

    const tu = sp.tokenUsage;
    if (tu) {
      // Pew TokenDelta: inputTokens = input + cacheCreate;
      //                  cachedInputTokens = cacheRead;
      //                  outputTokens = output.
      const inputTokens = tu.input + tu.cacheCreate;
      const cachedInputTokens = tu.cacheRead;
      const outputTokens = tu.output;
      bucket.tokens += inputTokens + outputTokens + cachedInputTokens;

      const pricing = lookupPricing(sp.model, session.source);
      if (!pricing) {
        // AC4: any unpriced span → tier cost is `null`, not $0.
        bucket.hasUnknownPrice = true;
      } else {
        const c = estimateCost(inputTokens, outputTokens, cachedInputTokens, pricing);
        bucket.cost += c.totalCost;
      }
    }
  }

  const mainTier = settleTier(main);
  const subTier = settleTier(sub);

  // TOTAL files = |mainSet ∪ subSet| (AC10).
  const totalFiles = new Set<string>();
  for (const f of main.fileSet) totalFiles.add(f);
  for (const f of sub.fileSet) totalFiles.add(f);

  // TOTAL cost: null if either tier is null (mixed known+unknown).
  const totalCost =
    mainTier.cost === null || subTier.cost === null
      ? null
      : mainTier.cost + subTier.cost;

  const totalTier: TierCounters = {
    spans: main.spans + sub.spans,
    files: totalFiles.size,
    tokens: main.tokens + sub.tokens,
    cost: totalCost,
  };

  const wallClockMs = Math.max(0, session.lastActivityAt - session.startedAt);
  const activeMs = deriveActiveDuration(spans);

  return {
    main: mainTier,
    sub: subTier,
    total: totalTier,
    acompact: { spans: acompactSpans, tokens: acompactTokens },
    startedAt: session.startedAt,
    wallClockMs,
    activeMs,
    // Legacy mirror.
    spans: totalTier.spans,
    files: totalTier.files,
    tokens: totalTier.tokens,
  };
}

/**
 * formatTokens — compact "12.4k" / "1.2m" presentation. < 1000 tokens
 * shows the raw integer to preserve trust in tiny sessions. (Unchanged
 * from v0.4.11.)
 */
export function formatTokens(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return '0';
  if (n < 1_000) return String(n);
  if (n < 1_000_000) {
    const k = n / 1_000;
    return k < 10 ? `${k.toFixed(1)}k` : `${Math.round(k)}k`;
  }
  const m = n / 1_000_000;
  return m < 10 ? `${m.toFixed(1)}m` : `${Math.round(m)}m`;
}
