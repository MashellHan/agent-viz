# main-agent-strip-counters-split — Spec

> v0.4.12 hotfix · P0 · M-complexity · Source: user brainstorm 2026-05-07
> + screenshot of real session `90203e2c…` + cross-reference with `pew`
> battle-tested cost math (`/Users/mengxionghan/workspace/pew`).

## Problem

The MainAgentStrip metadata row currently reads:

```
N spans · N files · Nm tok · started Xd ago
```

On a real 25 h session captured today (`90203e2c-…`), the row showed
`2724 spans · 144m tok · started 1d ago`. That single line is wrong or
misleading on **all four** dimensions:

1. **No MAIN vs SUB split.** Empirical breakdown of that same session:
   MAIN 30.8 M tok / SUB 81.3 M tok / acompact-snapshots 31.4 M tok.
   A single QA sub-agent dispatch alone burned ≈$215 — completely
   invisible in the rolled-up `144m`. The user cannot tell "is the
   parent thread or a sub-agent the cost sink?" without leaving the app
   for `ccusage` or a custom analyzer.

2. **`tok` formula double-counts.** Today the selector sums
   `input + output + cacheRead + cacheCreate` flat
   (`deriveMainAgentCounters.ts:34`). Anthropic pricing weights are
   roughly `1× / 5× / 0.1× / 1.25×`. cacheRead alone is ~50 % of the
   four-field flat sum on this session, so `144m tok` overstates the
   spend dimension by ~3×. `pew`
   (`packages/cli/src/parsers/claude.ts:30`,
   `packages/web/src/lib/pricing.ts:211`) already does it right —
   we should mirror its formula and additionally surface a `$X.XX`
   cost so users see what actually matters (money, not raw tokens).

3. **`started Xd ago` is wall-clock, not active time.** The 25 h session
   only had ≈1.35 h of actual execution; 17 idle gaps summed to ≈24 h.
   "1d ago" suggests a slow agent — actually a long-paused session.

4. **acompact files inflate spans.** `<sid>/subagents/agent-acompact-*.jsonl`
   are context-compaction snapshots (no `meta.json`, `last-ts < first-ts`),
   not real sub-agent runs. Today they get unioned into the parent's
   bucket, adding ~22 % to the token count and an unknown fraction of
   spans. They should be excluded from the main counters and only
   surfaced as a small footer if non-zero.

Cost of not solving: the strip is the user's primary "where is my money
going?" affordance inside Replay. As-is it actively misdirects.

## User & Use Case

**Persona**: power user / engineering lead reviewing their own
agent-viz session at end of day, asking three concrete questions:

1. "Did this run cost $5 or $200?"
2. "Was the parent thread reasonable but a sub-agent ran amok?"
3. "Was the agent actually busy for 25 hours, or did I leave the laptop
   open over lunch?"

**Scenario**: user opens session `90203e2c-…` in Replay. Today they
read `144m tok · started 1d ago` and shrug — both numbers are wrong in
ways that hide the actual story (one QA dispatch ≈$215). After this
ship they should immediately see the MAIN/SUB split, a dollar figure,
and the active-vs-wall-clock gap, without leaving the app.

## Differentiation (from `01-competitors.md`)

`pew` has the math but no UI. `ccusage` has a CLI report but **no
main/sub split** (open issue [ccusage#313]) and lives outside the
session viewer. `tokscale` aggregates by client/provider/model — never
by parent-vs-sub-agent. `cccost` instruments at runtime but produces a
statusline number, not a per-session breakdown. **Nobody surfaces
MAIN vs SUB cost inside a session-replay UI** — that is the wedge.

## Proposed Behavior

The MainAgentStrip counter row gains a tier dimension. Designer chooses
between:

- **Layout A** (three stacked rows): `MAIN`, `SUB`, `TOTAL`, each with
  `spans · files · tokens · cost`. Strip grows to ≤ 80 px.
- **Layout B** (one dense row with tier prefixes): e.g.
  `MAIN 412 spans · 18 files · 30.8m tok · $42 │ SUB 1.8k spans · 27 files · 81.3m tok · $173 │ TOTAL …`.
  Strip stays ≤ 36 px on wide windows, wraps to two rows when narrow.

Tokens are weighted via pew's formula (see AC2). Cost uses a
model-aware pricing table with a sensible source-default fallback.
The `started` field shows both wall-clock and active duration:
`started 1d ago · active 1h 21m`. acompact files are excluded from
the four primary counters and shown as a single footer
`+ N compact snapshots` if non-zero.

All numbers update in real-time as new spans stream in (incremental,
not full re-aggregate per tick).

## Acceptance Criteria

> Designer may merge / re-shape display ACs (AC1, AC7, AC10) but must
> preserve the data semantics in AC2–AC6, AC8–AC9, AC11–AC18.

### Data semantics
- [ ] **AC1** — Strip exposes per-tier counters for at least `MAIN`,
      `SUB`, `TOTAL`. (Layout A vs B is Designer's call; the data
      contract is non-negotiable.)
- [ ] **AC2** — Each tier shows `spans · files · tokens · cost`.
      `tokens` is the **weighted** total per pew:
      `inputTokens = input + cacheCreate`,
      `cachedInputTokens = cacheRead`,
      `outputTokens = output`. The displayed integer is
      `inputTokens + outputTokens + cachedInputTokens` (presented as
      one number — the *weighting* shows up in cost, not in the token
      count, matching pew's `TokenDelta` semantics).
- [ ] **AC3** — Cost uses pew's `estimateCost` formula:
      `inputCost = (inputTokens − cachedInputTokens) · price.input / 1M`,
      `outputCost = outputTokens · price.output / 1M`,
      `cachedCost = cachedInputTokens · (price.cached ?? price.input × 0.1) / 1M`,
      `total = inputCost + outputCost + cachedCost`.
      Displayed via a `formatCost()` helper mirroring pew
      (`$0.0042` / `$0.42` / `$42.00` / `$1,234`).
- [ ] **AC4** — Pricing table ships at minimum:
      `claude-opus-4*` `$5 / $25 / $0.50` (cached),
      `claude-sonnet-4*` `$3 / $15 / $0.30`,
      `claude-haiku-4*` `$1 / $5 / $0.10`.
      Resolution order: exact model ID → prefix match →
      `claude-code` source default (`$3 / $15 / $0.30`) → fallback.
      Unknown model renders cost as `—` (em-dash), never `$0`.
      Per-model pricing lives in **one** module (Q-DEV-1 picks the
      path) and is API-versioned, not session-format-versioned.
- [ ] **AC5** — `started` field shows BOTH wall-clock relTime and
      active duration: e.g. `started 1d ago · active 1h 21m`.
      `active = sum of inter-span gaps where gap < ACTIVE_GAP_THRESHOLD_MS`,
      with `ACTIVE_GAP_THRESHOLD_MS = 5 × 60_000` exported as a named
      constant from a single location for easy retune.
- [ ] **AC6** — Sessions with zero idle gap (`active ≈ wallClock`)
      show only the wall-clock label (avoid noisy `· active 25h 00m`
      duplication). Threshold for collapsing: `wallClock − active < 60s`.

### acompact handling
- [ ] **AC7** — Spans whose `sessionId` resolves to an
      `agent-acompact-*` JSONL file are excluded from the MAIN, SUB,
      and TOTAL counters by default.
- [ ] **AC8** — If acompact spans exist, footer line shows
      `+ N compact snapshots (Mm tok)` (small text, dimmed). If zero,
      no footer.
- [ ] **AC9** — Detection rule for acompact: filename matches
      `/^agent-acompact-/`, OR (no `meta.json` AND `lastTs < firstTs`).
      Exact rule confirmed by Dev against `session_index.rs`. Rule
      lives in one named helper `isAcompactSnapshot(file)`.

### Files split
- [ ] **AC10** — Files counter splits MAIN files vs SUB files; same
      dedupe semantics as today (`file_edit` ∪ `file_write`,
      `file_read` excluded). TOTAL files = `|mainSet ∪ subSet|`
      (NOT `|main| + |sub|` — sets can overlap when both touch the
      same path).

### Live update + perf
- [ ] **AC11** — Counters update incrementally as spans stream
      in via `useSessionTail` — no full O(N) re-aggregate per tick.
      Selector exposes a structure-sharing reducer
      (`reduceCounters(prev, newSpans)`) or memoized derivation that
      passes a "1k-existing + 10-new" benchmark in < 5 ms on dev
      laptop.
- [ ] **AC12** — Cost recomputation tolerates a span arriving with
      `tokenUsage = undefined` (counts spans/files but contributes 0
      to tokens/cost; never throws).

### Sub-agent classification
- [ ] **AC13** — `MAIN` bucket = spans where `isSidechain === false`.
      `SUB` bucket = spans where `isSidechain === true` (excluding
      acompact per AC7).
- [ ] **AC14** — Sub-agent row optionally drillable to per-role
      breakdown (PM / DESIGNER / DEV / QA / REVIEWER). **Out of scope
      for iter-1** — Designer surfaces the affordance only if it
      fits the layout cheaply; otherwise file as iter-2 (logged as
      Q-DESIGN-2).

### Tests
- [ ] **AC15** — Unit tests on `deriveMainAgentCounters` covering:
      (a) MAIN-only session, (b) MAIN+SUB session, (c) acompact
      exclusion, (d) unknown model → cost = null, (e) active-duration
      with three gaps both above and below threshold.
- [ ] **AC16** — Cost calculation has parity tests against fixed
      pew fixtures: feed identical `(input, output, cacheCreate,
      cacheRead, model)` tuples through both formulas and assert
      cost difference < $0.0001.
- [ ] **AC17** — Visual-regression baseline updated for the new
      strip (Designer hands off baseline targets in `02-design.md`).

### Real-shipped-artifact evidence (per project memory)
- [ ] **AC18** — QA must launch the actual Tauri shell against a real
      session containing both MAIN and SUB spans and capture a
      real-window screenshot showing all three tiers, a non-`—` cost,
      and `· active …` label. Playwright-with-mocks is supplementary
      only.
- [ ] **AC19** — QA captures a second real-window screenshot of a
      session with acompact files present, showing the
      `+ N compact snapshots` footer.

## Out of Scope (iter-1)

- Per-role drill-down inside the SUB tier
  (PM/DESIGNER/DEV/QA/REVIEWER $-split). May ship in iter-2 if
  Designer wants the affordance and it fits cheaply (AC14).
- Retroactive cost recomputation for sessions ingested before this
  ship — applies forward only. (Open Q-DEV-3.)
- Per-turn / per-span cost chart inside the timeline — already
  reserved for `insights-usage` (v0.6).
- Pricing table admin UI / DB-backed overrides (pew has this; we
  hard-code the table for now).
- Currency conversion. USD only.
- Cache-write-vs-cache-read split in the visible token count
  (kept as one number; cost reflects the difference).
- New IPC or Rust changes — this is pure selector + presentational.

## Open Questions

### For Designer
- **Q-DESIGN-1** — Layout A (three stacked rows, ≤ 80 px) vs Layout B
  (one dense row with tier prefixes, stays ≤ 36 px on wide windows)?
  Spec § AC1 / AC7 leaves this open.
- **Q-DESIGN-2** — Should the SUB row expose a click-to-expand drill
  into per-role breakdown in iter-1, or is that strictly iter-2?
  (Affects AC14.)
- **Q-DESIGN-3** — Cost prominence: same weight as token count
  (small mono numerals), or visually heavier (the headline number
  the eye should land on)? Argument for heavier: the entire feature's
  premise is "money is what matters." Argument for parity: keeps
  the strip rhythm consistent with the rest of the panel.
- **Q-DESIGN-4** — acompact footer treatment: dim small footer line
  (current spec default), tooltip-only on hover over an info icon,
  or a separate tier-style row with its own counter group?

### For Dev
- **Q-DEV-1** — Pricing module location. Options: `src/replay/pricing.ts`
  (next to selectors), `src/lib/pricing.ts` (cross-feature), or
  `src/replay/selectors/pricing.ts`. `insights-usage` (v0.6) will
  reuse the same table — pick a location that doesn't force a move
  later.
- **Q-DEV-2** — Selector growth path. Current `deriveMainAgentCounters`
  is 49 LOC; spec grows it to ~150 + reducer. Keep one file, or split
  into `deriveTierCounters.ts` + `deriveActiveDuration.ts` +
  `pricing.ts`?
- **Q-DEV-3** — Need new IPC for incremental aggregation, or does
  existing `useSessionTail` give us enough hooks to satisfy AC11?
  If aggregation is hot enough to warrant Rust-side caching, that's
  a scope expansion — flag back to Lead before writing Rust.
- **Q-DEV-4** — acompact detection (AC9): is the filename regex
  authoritative on its own, or do we still need the `meta.json`
  absence + `lastTs < firstTs` belt-and-suspenders check? Confirm
  against `src-tauri/src/session_index.rs`.

## Priority

**P0** — direct user pain reported the same day, on the user's own
session, with concrete numbers ($215 invisible dispatch). Pure
selector + presentational refactor; no Rust, no IPC, no schema
migration; single-file blast radius for the visible component. M
complexity. Ships as v0.4.12 hotfix on the just-shipped
`replay-page-refactor-v2` strip surface (commit `cbf4dd3`).
