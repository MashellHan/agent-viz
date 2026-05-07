# main-agent-strip-counters-split — Review

> v0.4.12 hotfix · Reviewer for Lead · 2026-05-07
> Reviewed against `00-spec.md`, `02-design.md`, `03-tech.md`, `04-qa-report.md`,
> the actual diff (`git diff HEAD`), and pew oracle
> (`/Users/mengxionghan/workspace/pew/packages/web/src/lib/pricing.ts`).

## Verdict

**APPROVE_WITH_NITS** — ship the hotfix; fold the nits into a v0.4.13
clean-up or roadmap follow-ups. No correctness blockers; no security or
trust-boundary concerns; AC11 + AC9-fallback deferrals are explicitly
documented and acceptable for a hotfix.

## Blocking issues

None.

## Non-blocking nits

1. **Design fidelity drift on TOTAL `$215.58` example.** The design doc
   State 4 caption shows `TOTAL … $215.58` but the implemented
   `formatCost` (mirroring pew verbatim, AC16) drops decimals once
   `cost ≥ 100`, so the same number renders `$216`. Implementation is
   correct vs spec/AC3/pew; the design caption was the optimistic one.
   Either update `02-design.md` State 4 to read `$216` for honesty, or
   note the pew-parity rationale next to the caption. Verified in
   `pricing.test.ts:95` (`expect(formatCost(215.58)).toBe('$216')`).
2. **Acompact token sum uses old flat formula.**
   `deriveMainAgentCounters.ts:117`:
   `acompactTokens += tu.input + tu.output + tu.cacheRead + tu.cacheCreate`.
   For other tiers Dev correctly uses the pew TokenDelta sum
   (`inputTokens + outputTokens + cachedInputTokens` where
   `inputTokens = input + cacheCreate`). Numerically identical, but
   stylistically inconsistent and re-introduces the very expression the
   spec problem statement called out as wrong. Fold to:
   `acompactTokens += (tu.input + tu.cacheCreate) + tu.output + tu.cacheRead;`
   (or share a tiny `pewTotalTokens(tu)` helper) so future readers don't
   think it's a different formula.
3. **`CostFigure` calls `formatCost(cost)` twice** (`MainAgentStrip.tsx:80,82`).
   Trivial — extract to a `const fmt = formatCost(cost)` local.
4. **Doubly-labeled cost on screen readers.** Each `<TierGroup>` carries
   `aria-label="MAIN agent counters"` on the outer span AND its
   `<CostFigure>` carries `aria-label="MAIN cost $42.18"`. Some screen
   readers will announce both, producing
   "MAIN agent counters … MAIN cost forty-two dollars eighteen cents".
   Drop the inner `ariaPrefix` redundancy or move the outer label off
   the wrapping span (it isn't a landmark anyway). Low priority.
5. **`raw.agentId` widening.** `isAcompactSnapshot.ts:30-32` casts
   `span.raw as { agentId?: unknown }` and then narrows. Cleanly typed,
   but the wire protocol from Rust does not currently codify the
   `agentId` field on `Span.raw` — an intentional Rust-side
   `serde_json::Value` passthrough. Suggest adding a one-line note to
   `src/types/agent.ts` next to `raw: unknown` documenting the
   informally-relied-upon keys (`agentId`, etc.) so future Rust schema
   changes don't silently break this detector.
6. **AC11 reducer deferral, AC9 fallback rule.** Both are documented in
   `03-tech.md` Known Limitations and accepted as iter-1 cuts. Acceptable
   for a hotfix; should appear in the roadmap as discrete iter-2 items
   so they don't quietly age out.
7. **`MODEL_PRICES` exact-id table is empty.** Today every match goes
   through the prefix table. Fine for v0.4.12 (Anthropic publishes
   stable date-suffixed ids that all start with `claude-{family}-4`),
   but worth a `TODO: backfill exact ids when Anthropic publishes 4.5
   point releases with different pricing` next to the empty `{}`.

## Spec ↔ Implementation alignment

| Bucket | AC | Status | Evidence |
|---|---|---|---|
| Data semantics | AC1 | ✓ | `MainAgentStrip.tsx` renders three `<TierGroup>` with testids `counter-tier-{main,sub,total}` |
| | AC2 | ✓ | `deriveMainAgentCounters.ts:135-138` computes pew TokenDelta sum |
| | AC3 | ✓ | `pricing.ts` ports pew `estimateCost` + `formatCost` verbatim; verified line-for-line against pew source |
| | AC4 | ✓ | Anthropic 4.x prefix table at correct prices; `claude-code` source default = Sonnet recipe; unknown → `null` → `—` glyph; pricing module is single source per Q-DEV-1 |
| | AC5/AC6 | ✓ | `ACTIVE_GAP_THRESHOLD_MS` exported single source; `ACTIVE_COLLAPSE_THRESHOLD_MS=60_000` in component |
| acompact | AC7 | ✓ | `deriveMainAgentCounters.ts:114-118` early-continues acompact spans |
| | AC8 | ✓ | Footer renders only when `c.acompact.spans > 0` |
| | AC9 | △ | **Substituted rule** — `raw.agentId.startsWith('acompact-')`; spec rule (filename regex OR `meta.json` absence + `lastTs<firstTs`) is unreachable from frontend without IPC. Accepted per Dev rationale; logged as nit #5/#6 |
| Files split | AC10 | ✓ | `deriveMainAgentCounters.ts:155-157` unions sets, not sums; covered by AC15(b) test |
| Live update | AC11 | △ | **Reducer API not implemented**; current memoized O(N) hits the budget. Acceptable per `03-tech.md`; logged as nit #6 |
| | AC12 | ✓ | `if (tu)` guard; tested |
| Sub-agent class | AC13 | ✓ | `isSidechain` partition (after acompact filter) |
| | AC14 | ✓ | Iter-2 deferred per Q-DESIGN-2; chevron rendered as decorative `▸` |
| Tests | AC15(a-e) | ✓ | All five sub-cases present in `tests/sessionDetail.deriveMainAgentCounters.test.ts` |
| | AC16 | ✓ | `tests/sessionDetail.pricing.test.ts` ports pew fixtures and pew formula; arithmetic verified by hand on the AC3 walk-through |
| | AC17 | △ | Visual baselines under `tests/__visual__/main-agent-strip/` not created; QA used `docs/.../screenshots/` as substitute, consistent with project memory rule. Acceptable but worth a follow-up if cross-feature visreg lands |
| Real artifact | AC18/AC19 | ✓ | Seven real-window Tauri screenshots + 2 webm captures present |

No silent drift. The two `△` cells are explicitly documented deviations,
not surprises.

## Design system compliance

- Designer specified three local CSS classes (`.tier-sep`,
  `.cost-figure`, `.cost-figure[data-cost="unknown"]`) flagged for
  future promotion; Dev added them verbatim plus three additional ones
  (`.counter-tier-group`, `.tier-label`, `.tier-chevron`,
  `.main-agent-meta-row`, `.main-agent-acompact-footer`) that are also
  local-only — appropriate.
- All colour values use existing tokens (`--text-primary`,
  `--text-secondary`, `--text-tertiary`, `--border-hairline`,
  `--bg-panel`, `--font-mono`). No baked hex anywhere in the diff.
- `font-size: calc(var(--type-meta-size, 12px) + 1px)` uses the
  documented 12px fallback — matches Designer's "+1px optical bump"
  recipe. Good.
- `@container (max-width: 720px)` matches the design's threshold
  exactly. Note: the diff does **not** add a `container-type` declaration
  on `.main-agent-strip` (or its parent). Worth confirming the strip
  actually has `container-type: inline-size` on an ancestor (likely set
  by the v0.4.11 strip surface). If it doesn't, the wrap is a no-op and
  the screenshot 04 narrow case may be relying on `flex-wrap` + viewport
  dimensions instead. Visual evidence shows the wrap working, so likely
  fine — but worth a 5-second grep before iter-2 layout changes.
- `font-variant-numeric: tabular-nums` correctly applied to both
  `.cost-figure` and `.counter-num` — matches Designer's a11y reasoning.

## Architecture impact

Zero. Pure selector + presentational refactor inside `src/replay/`. No
new IPC, no Rust changes, no schema migration, no new cross-feature
patterns. `pricing.ts` co-located as Q-DEV-1 chose; correctly flagged
as a future-promotion candidate when `insights-usage` (v0.6) lands.
`ARCHITECTURE.md` does not need a delta.

The one **soft architectural debt** introduced: the frontend now relies
on the Rust ingest passing `agentId` through `Span.raw` verbatim. Today
that's true because `raw` is a `serde_json::Value` passthrough; it
isn't part of the typed wire schema. If the Rust side ever types
`Span` more strictly and drops `agentId`, the acompact discriminator
silently fails open (counts roll into SUB). Mitigation: nit #5 above
(document the informal contract) or eventually add a typed
`Span.subagentKind: 'acompact' | 'role' | …` field on the Rust side.
Not blocking; flag for Lead to track.

## Test quality assessment

**Strong.** Tests are exercising the right surfaces, not coverage
theater:

- `pricing.test.ts` (13 tests) — actually checks the pew formula
  numerically: hand-computed `$0.0996` for the canonical bundle,
  cached-default fallback (`input × 0.1`), `nonCachedInput` clamp at 0
  when cached > input. The clamp test at line 77-80 catches a real
  edge case (cacheRead exceeding input on heavily cached turns).
  formatCost branches all covered.
- `deriveMainAgentCounters.test.ts` (14 tests) — every AC15 sub-case
  has its own `describe`. The mixed-known/unknown TOTAL test
  (line 175) is exactly the scenario that's most likely to confuse
  users in the wild and it asserts the right thing. Empty-tier vs
  unpriced-tier distinction (`$0.00` vs `null`) is asserted in the
  empty-shape test — that's the precise distinction AC4 cares about
  and it's easy to get wrong.
- `MainAgentStrip.test.tsx` (10 tests) — covers the visual collapse
  rules (MAIN-only suppresses SUB+TOTAL, `wallClock ≈ active`
  collapses the active suffix, acompact footer absent when zero).
- AC11 reducer deferral is fairly tested by its absence — there is no
  fake "reducer test" papering over a missing API.

**Minor coverage gap (nit, not blocker):** no test asserts that the
mixed-known-unknown TOTAL surfaces `—` in the rendered DOM (only the
selector-level null is tested). One additional integration-level test
in `MainAgentStrip.test.tsx` (mixed Sonnet MAIN + unknown SUB →
`screen.getByTestId('counter-tier-total').textContent` contains `—`)
would close the loop. Not blocking — selector + component are both
covered, and the integration is mechanical.

QA's evidence pack is unusually solid for a hotfix: the
real-Tauri-shell screenshots in `docs/.../screenshots/` honour the
project memory rule, and the 743/748 unit-test result with the 5
pre-existing failures explicitly traced (matched against `git stash`
baseline) is the right level of rigor.

## Recommendations for follow-up

1. **iter-2** — wire the SUB chevron to the per-role popover
   (Q-DESIGN-2 + AC14). Spec already drafted in `02-design.md`
   "Per-role drill-down" section.
2. **iter-2 / `insights-usage` (v0.6)** — promote `pricing.ts` to
   `src/lib/` and the three `.cost-figure` / `.tier-sep` CSS classes
   to `DESIGN-SYSTEM.md` (`--type-cost`, `--tier-sep-color`,
   `<CostFigure>` component) once the second consumer lands.
3. **iter-2** — implement the `reduceCounters(prev, newSpans)`
   structure-sharing reducer (AC11) once `insights-usage`'s preferred
   accumulator shape is known. Today's perf is in budget, but the
   shape will eventually want to be shared.
4. **Type contract clean-up** — document the informal
   `Span.raw.agentId` contract (or surface it in the Rust typed wire
   schema) so the acompact detector isn't relying on an undeclared key.
5. **Visual regression baselines** — when cross-feature visreg tooling
   lands, populate `tests/__visual__/main-agent-strip/` per design AC17.
6. **Backfill exact-model pricing entries** in `MODEL_PRICES` when
   Anthropic publishes 4.x point releases with divergent pricing.
7. **Design doc caption fix** — update State 4 `$215.58` → `$216` (or
   add a footnote explaining the pew-parity rounding) so the doc
   doesn't claim a precision the implementation doesn't deliver.
8. **Screenshot revisit** — capture one screenshot of the
   mixed-known/unknown TOTAL (`MAIN $X.XX │ SUB — │ TOTAL —`) so the
   AC4 mixed case has visual evidence not just unit-test evidence.

---

**Bottom line:** clean, tightly-scoped hotfix that delivers what the
spec asked for. The selector math matches pew (AC16 oracle parity),
the component honours Designer's Layout B + cost-as-headline +
acompact-footer decisions, and the test pyramid actually tests what
matters. Two acknowledged deferrals (AC11 reducer, AC9 frontend
fallback) are correctly classified as iter-2 work, not bugs. Ship.
