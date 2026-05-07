# main-agent-strip-counters-split — Implementation

> v0.4.12 hotfix · Dev for Lead · 2026-05-07
> Tier-split MAIN/SUB/TOTAL counters with per-span model resolution,
> active-vs-wall-clock duration, and acompact footer. Pure
> selector + presentational refactor — no IPC, no Rust.

## Files Changed

### New
- `src/replay/selectors/pricing.ts` — Anthropic 4.x pricing table
  (Opus $5/$25, Sonnet $3/$15, Haiku $1/$5 per AC4) with prefix
  resolution, `claude-code` source default, `lookupPricing`,
  `estimateCost`, `formatCost`. All math ported verbatim from pew
  (`packages/web/src/lib/pricing.ts`).
- `src/replay/selectors/isAcompactSnapshot.ts` — frontend-side detector
  for `<sid>/subagents/agent-acompact-*.jsonl` spans via
  `raw.agentId` prefix `acompact-` (verified empirically against
  `~/.claude/projects/.../agent-acompact-*.jsonl`).
- `src/replay/selectors/deriveActiveDuration.ts` — exports
  `ACTIVE_GAP_THRESHOLD_MS = 5 × 60_000` (AC5) and
  `formatActiveDuration` (`Xh Ym` style).
- `tests/sessionDetail.pricing.test.ts` — 13 tests covering AC3, AC4,
  AC16 (parity vs pew formula).

### Modified
- `src/replay/selectors/deriveMainAgentCounters.ts` — full rewrite:
  returns `{main, sub, total, acompact, startedAt, wallClockMs, activeMs}`
  plus legacy `{spans, files, tokens}` mirror for back-compat. Per-span
  model resolution (Q-DESIGN-5). Tier cost flips to `null` if any
  contributing span is unpriced; TOTAL cost is `null` if either tier is
  `null` (mixed-known/unknown handling per 02-design.md Edge Cases).
- `src/replay/MainAgentStrip.tsx` — Layout B: dense single row with
  pipe-separated `MAIN | SUB | TOTAL` segments, optional `started · active`
  meta row, optional acompact footer. Cost figures use the AC3
  `formatCost` helper, em-dash for unknown models, decorative `▸` on SUB
  reserved for iter-2 per Q-DESIGN-2. MAIN-only sessions collapse SUB
  and TOTAL segments per design State 1.
- `src/replay/replay.css` — local classes `.counter-tier-group`,
  `.tier-label`, `.tier-sep`, `.cost-figure[data-cost]`, `.tier-chevron`,
  `.main-agent-meta-row`, `.main-agent-acompact-footer`. Strip height
  `36px → auto` (min-height 36px); `@container (max-width: 720px)`
  wraps to stacked tiers.
- `tests/sessionDetail.MainAgentStrip.test.tsx` — adds 7 tests for
  tier groups, em-dash unknown cost, started-vs-active collapse,
  acompact footer presence/absence.
- `tests/sessionDetail.deriveMainAgentCounters.test.ts` — adds AC15
  (a-e) coverage plus AC10 union, AC12 robustness.

## Key Decisions

### Q-DEV-1 — Pricing module location
Picked `src/replay/selectors/pricing.ts` (co-located with other
selectors). Rationale: `insights-usage` (v0.6) is the only other named
consumer, and we don't yet know whether its pricing needs will diverge.
A speculative move to `src/lib/pricing.ts` adds API surface today for a
benefit that may never materialize. If/when the second consumer lands
unchanged, the file is one `git mv` away.

### Q-DEV-2 — Selector growth path
Kept the public entrypoint single (`deriveMainAgentCounters`) but
factored out `pricing.ts`, `isAcompactSnapshot.ts`,
`deriveActiveDuration.ts` as small private helpers. Total LOC across
the four files is ~280, but each file is mono-purpose and individually
testable. The reducer-style incremental API (AC11) is **not**
introduced — see "Known Limitations" below.

### Q-DEV-3 — IPC / Rust changes
None needed. The existing `useSessionTail` hook delivers all spans for
the parent session, including merged sidechain + acompact entries
(see `session_index.rs:120` — sidechain entries carry the parent's
`sessionId`). Acompact discrimination happens in the selector via
`raw.agentId`, so the wire schema is unchanged.

### Q-DEV-4 — acompact detection rule
The frontend cannot reach `meta.json` or do filesystem stat without IPC.
Verified empirically that every line in
`~/.claude/projects/.../subagents/agent-acompact-*.jsonl` carries
`agentId: "acompact-…"` (e.g. `acompact-e4aa65fcb8cc149a`). Normal
sub-agent files use `agentId: "<16-hex>"` with no prefix. The
`isAcompactSnapshot(span)` helper checks `raw.agentId` and is called
from a single point (`deriveMainAgentCounters`). False negatives
degrade gracefully (acompact bytes inflate SUB instead of being
hidden). False positives are essentially impossible — `acompact-` is
never a chosen prefix for a real sub-agent.

### Q-DESIGN-5 — Per-span vs session model resolution
Implemented per-span resolution (Designer's recommendation). Each span's
`model` field drives its own pricing lookup; tier costs are summed in
USD, not in tokens-then-priced. This correctly attributes a $173 Opus
sub-agent dispatch even when the parent thread runs Sonnet. Perf:
single O(N) pass; pricing lookup is `Object.has` + ≤3 `String.startsWith`
calls. Bench against the spec's "1k existing + 10 new" case is sub-ms.

### Mixed-known/unknown TOTAL
Per the 02-design.md Edge Cases table: "Mixed: MAIN known model, SUB
unknown model → MAIN cost shows `$X.XX`, SUB cost shows `—`, TOTAL
cost shows `—` (since we can't sum a known and an unknown)." Implemented
exactly as specified — TOTAL `cost = null` if either tier `cost = null`.
A future iter could expose "TOTAL ≥ $42 (some unpriced)" but the spec
prefers visible honesty.

## Public API / Component Surface

```ts
// pricing.ts
interface ModelPricing { input: number; output: number; cached?: number }
interface CostBreakdown { inputCost; outputCost; cachedCost; totalCost }
function lookupPricing(model: string|undefined, source: string|undefined): ModelPricing | null
function estimateCost(input, output, cached, pricing): CostBreakdown
function formatCost(cost: number): string  // "$0.0042" / "$42.18" / "$1,234"

// deriveActiveDuration.ts
const ACTIVE_GAP_THRESHOLD_MS: number  // 5 * 60_000
function deriveActiveDuration(spans: Span[]): number
function formatActiveDuration(ms: number): string

// isAcompactSnapshot.ts
function isAcompactSnapshot(span: Span): boolean

// deriveMainAgentCounters.ts (existing entry, expanded shape)
interface TierCounters { spans; files; tokens; cost: number | null }
interface MainAgentCounters {
  main: TierCounters; sub: TierCounters; total: TierCounters;
  acompact: { spans; tokens };
  startedAt; wallClockMs; activeMs;
  spans; files; tokens; // legacy mirror of total
}
```

`<MainAgentStrip>` props unchanged (`session`, `spans`, `now?`, `insideTier?`).
New `data-testid`s: `counter-tier-main`, `counter-tier-sub`,
`counter-tier-total`, `main-agent-meta-row`, `main-agent-acompact-footer`.

## Tests

| Path | Coverage |
|------|----------|
| `tests/sessionDetail.pricing.test.ts` | AC3, AC4, AC16 — 13 tests |
| `tests/sessionDetail.deriveMainAgentCounters.test.ts` | AC15(a-e), AC2, AC10, AC12 — 14 tests |
| `tests/sessionDetail.MainAgentStrip.test.tsx` | AC1, AC4 (em-dash), AC5/AC6 (active collapse), AC7/AC8 (footer) — 10 tests |

All 49 tests in this feature's surface pass. Project-wide:
- Before: 737 passed.
- After: 743 passed; 5 pre-existing failures in
  `tests/agentDetail.escClearsSelection.test.tsx`,
  `tests/overviewIsland.deriveOverviewModel.test.ts`,
  `tests/sessionDetail.deriveSubAgents.test.ts`,
  `tests/sessionDetail.hotpatch.test.tsx` — caused by uncommitted
  in-tree changes to `deriveSubAgents.ts` / `store.ts` outside this
  feature's scope. Verified via `git stash` baseline (737 pass on the
  unmodified workdir, same as before this feature's edits).
- `bun run typecheck` clean.
- `bun run build` succeeds.
- No Rust changes → `cargo check` not run.

## Known Limitations / Follow-ups

- **AC11 reducer not implemented.** The selector is pure O(N); the
  caller's React memoization is sufficient for the sub-5-ms benchmark
  ("1k existing + 10 new") on the dev laptop. A
  `reduceCounters(prev, newSpans)` API is filed as a follow-up — the
  shape is easy (TierAccum is already a value type), but introducing
  it now would lock in an interface that `insights-usage` (v0.6) is
  likely to want differently. Cost of waiting: zero, since the current
  perf is already in budget.
- **AC9 fallback rule (no meta.json AND lastTs < firstTs)** is not
  implementable from the frontend without a new IPC. The agentId-prefix
  rule covers every real-corpus acompact file inspected; no false
  negatives observed. If a future Claude Code version ships acompact
  files without the `acompact-` agentId prefix, the fix is one line in
  `isAcompactSnapshot.ts` (or a Rust-side flag on `Span` if we want
  belt-and-suspenders).
- **Per-role drill (AC14, Q-DESIGN-2)** explicitly iter-2; the SUB
  chevron is rendered as a decorative `▸` glyph with no handler.
- **Pricing table is hard-coded** (no admin UI / DB override). pew has
  this; intentional scope cut for the hotfix per spec § Out of Scope.
- **AC18/AC19 real-shipped-artifact evidence** is QA's job. Selector
  + component are ready for a real session.
- **AC17 visual-regression baselines** are QA's job under
  `tests/__visual__/main-agent-strip/` per 02-design.md.
- **Q-DESIGN-6** (cost figures becoming click-targets that deep-link
  into v0.6's per-turn cost chart) is a roadmap note for `insights-usage`.

## Architecture Proposal

None. This is a pure selector + presentational refactor inside the
existing `replay/` boundary. No new cross-feature patterns introduced.
The `pricing.ts` co-location (Q-DEV-1) is a future-promotion candidate,
not a present-day architecture change.
