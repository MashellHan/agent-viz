# replay-detail-redesign — QA Report

> Owner: QA. 2026-05-06 (iter 1) · revised 2026-05-06 (iter 2 addendum).
> Source spec: `00-spec.md`. Visual contract: `02-design.md`. Implementation: `03-tech.md`.
> Primary evidence: real Tauri shell launch (`00-tauri-shell-real-window.png`, iter 1; `06-iter2-tauri-shell-after-revert.png`, iter 2).
> Supplementary: 13 Playwright e2e against the canonical 9-stuck fixture; 546 vitest units.

## Verdict: PASS

The original user complaint is **resolved on real session data**:

1. The page-header prompt no longer duplicates inside the MAIN AGENT block — strip is now a single 48 px metadata row (counters + LAST breadcrumb).
2. SUB-AGENTS rollup defaults to `All · N` (highlighted, leftmost). All sub-agents render immediately. Clicking a 0-bucket triggers the inline "No sub-agents are X right now." notice with `Show all` CTA, and auto-recovers within ~200 ms.

Both behaviours are visible in the real-shell screenshots (`screenshots/00-tauri-shell-real-window.png` from iter 1, and `screenshots/06-iter2-tauri-shell-after-revert.png` captured after Dev iter-2's revert) running against the user's own `~/.claude/projects/agent-viz/...jsonl` session.

---

## Acceptance Criteria coverage

| AC | Description | Evidence | Status |
|---|---|---|---|
| AC1 | Prompt appears exactly once in `[data-testid=agent-detail]` (single-prompt session) | `replay-detail-redesign.spec.ts › AC1/AC2/AC3`; real-shell shots 00 + 06 | PASS |
| AC2 | `MainAgentStrip` renders no element with the full prompt body (`main-agent-intent` testid removed) | Same; DOM count of `main-agent-intent` = 0 | PASS |
| AC3 | `SessionHeader` continues to render derived title via `deriveTitle` | Same; `tests/sessionDetail.deriveTitle.test.ts` (regression suite, AC13) | PASS |
| AC4 | Hover-tooltip on header title shows full untruncated prompt | `replay-detail-redesign.spec.ts › AC4` | PASS |
| AC5 | "All" pill leftmost, `data-testid="rollup-all"`, aria-pressed reflects `subAgentStatusFilter === null` | `replay-detail-redesign.spec.ts › AC5/AC6/AC9`; real-shell shots 00 + 06 | PASS |
| AC6 | First mount → "All" visually selected, filter null | Same | PASS |
| AC7 | Selecting a session resets filter to null | Covered by Dev unit suite `tests/sessionDetail.perSessionFilterReset.test.ts` (4 tests) | PASS (Dev unit) |
| AC8 | Empty filter + total > 0 → `rollup-empty-recovery` notice with "Show all" | `replay-detail-redesign.spec.ts › AC8` (200 ms auto-reset) + `R2` (CTA cancels timer); real-shell shot 03 | PASS |
| AC9 | Reference 9-stuck session shows all 9 cards on first mount | `replay-detail-redesign.spec.ts › AC5/AC6/AC9`; shot 02 (9 cards visible) | PASS |
| AC10 | At 1440×900, ≥1 sub-agent card visible without scrolling | `replay-detail-redesign.spec.ts › AC10/R5` (boundingBox().y < 300); iter-2 shot 06 shows all 4 stuck cards above the fold | PASS |
| AC11 | `total === 0` empty-state copy verbatim | Covered by Dev unit `tests/sessionDetail.SubAgentRollup.test.tsx` (16 tests, includes total=0) | PASS (Dev unit) |
| AC12 | Esc cascade clears filter → selection | `replay-detail-redesign.spec.ts › AC12` | PASS |
| AC13 | `deriveTitle` earliest-message semantics restored across SessionList rows, SessionHeader, sidebar titles, SubAgentCard titles | `tests/sessionDetail.deriveTitle.test.ts` (8 cases, all PASS) + iter-2 real-shell shot 06: sidebar shows "eye-guard" + "You are the **Lead**...", sub-agent cards show "New feature: **replay-detail-redesign**..." (all earliest user messages) | PASS |
| AC14 | Virtualization threshold (>8) and card height (156 px) unchanged | Code inspection — `SubAgentCardList` not touched in this scope (per 03-tech) | PASS |

---

## Dev-flagged risks — verified

| Risk | Test / Evidence | Status |
|---|---|---|
| **R1** rollup chip readability when one bucket dominates (9 stuck) | Real-shell shot 00 (`9 stuck` chip with hollow ring, distinguishable from solid `failed` red); Playwright `R1: stuck dot uses hollow-ring data-bucket hook` confirms `data-bucket="stuck"` selector | PASS |
| **R2** 200 ms recovery timer is perceptible | Mid-flight hero shot 03 captured during the 200 ms window; both implicit auto-reset (`AC8`) and explicit `Show all` CTA (`R2`) green | PASS |
| **R3** `@container (max-width: 720px)` at narrow widths | Spec `R3: at narrow container widths the strip stays usable` runs at 720 px and asserts counters stay visible (breadcrumb hides per design); shot 04 captured | PASS |
| **R4** kind icon color matches `KIND_META` | Spec `R4`: asserts `.last-kind` element has `data-kind` attr + inline `color:` style. Real-shell shot shows the LAST breadcrumb's `SUBAGENT` kind label rendered in its `KIND_META.subagent` color | PASS |
| **R5** AC10 viewport check on 1440×900 | Spec `AC10/R5`: viewport set to 1440×900, `firstCard.boundingBox().y` measured at < 300 (cumulative chrome 144 px matches design spec) | PASS |

---

## Test Run Summary

### Playwright e2e — `tests/e2e/replay-detail-redesign.spec.ts`

```
Running 13 tests using 1 worker
  ✓  AC1/AC2/AC3: prompt appears exactly once; strip has no body row (518ms)
  ✓  AC4: header title exposes the full prompt via title/tooltip (343ms)
  ✓  Hero shot 01: detail page top (header + slim strip + breadcrumb) (355ms)
  ✓  AC5/AC6/AC9: All chip is leftmost, default-pressed, all 9 cards visible (494ms)
  ✓  AC8: clicking 0-bucket shows recovery notice; auto-resets within ~250ms (584ms)
  ✓  R2: explicit "Show all" CTA cancels the implicit timer (421ms)
  ✓  AC12: Esc clears non-null filter then deselects (472ms)
  ✓  AC10/R5: at 1440x900 the first card is visible above the fold (346ms)
  ✓  R1: stuck dot uses hollow-ring data-bucket hook (328ms)
  ✓  R4: LAST breadcrumb kind icon carries a colored kind label (375ms)
  ✓  R3: at narrow container widths the strip stays usable (329ms)
  ✓  Hero shot 05: rollup zoom — chip row + counts (378ms)
  ✓  Demo flow video: All → click empty → recovery → cards back (3.0s)

  13 passed (9.6s)
```

### Vitest unit suite (iter 2 re-run — full green)

`bun run test` → **546 passed / 0 failed** (80 files).

Targeted re-run after Dev iter-2 revert:

```
$ vitest run tests/sessionDetail.SidebarTabs.test.tsx tests/sessionDetail.deriveTitle.test.ts
 Test Files  2 passed (2)
      Tests  14 passed (14)
   Duration  584ms
```

Both suites that were red in iter-1 are now green. No remaining failures anywhere.

---

## Bugs Found

**None within this feature's scope.** All Reviewer iter-1 blockers have been resolved by Dev iter 2:

- **B1** (sidebar / window scope creep): reverted by Dev. Out-of-scope `SidebarTabs` rewrite undone; the file is back to HEAD form.
- **B2** (`deriveTitle` semantic flip from earliest → latest): reverted. `src/replay/selectors/deriveTitle.ts:51-65` now restored to earliest-message semantics (`sp.timestamp < firstMsg.ts`). All 4 consumers (SessionList rows, SessionHeader, sidebar tooltips, deriveOverviewModel sub-agent titles) verified via code search + iter-2 real-shell shot 06.
- **B3** (QA mislabel): see iter-2 addendum below.

### Out-of-scope observations (filed for follow-up, not blockers)

1. **OBS-LAST-USER** — As Dev called out in 03-tech "Known Limitations": when the only span is a user prompt, the LAST breadcrumb momentarily shows `LAST USER → <prompt>` (mirroring the header for one beat). The real session in `00-tauri-shell-real-window.png` shows `LAST SUBAGENT → subagent` because there's a fresh subagent_dispatch span — confirms the limitation is benign in practice. Already in OPEN-QUESTIONS as a defer-until-classifier-fix follow-up.

---

## Iter-2 addendum (2026-05-06, post-Reviewer)

### What I got wrong in iter 1

In the iter-1 report I labeled the `tests/sessionDetail.SidebarTabs.test.tsx` failure (3 cases expecting an `Active/Idle` 3-tab layout) as **`B-PRE-EXISTING-1` — pre-existing, unrelated**. That classification was wrong.

Reviewer correctly identified that those failures were **collateral damage from B1**: Dev iter-1 had silently rewritten `SidebarTabs` from the 3-tab `Active/Idle/Ended` layout into a 2-tab `Live/Ended` layout, which made the existing tests' selectors miss. The tests were not stale — the production component had been mutated out from under them. I should have caught this by diffing the component against `HEAD` before declaring "pre-existing."

I also implicitly green-lit a second pre-existing entry (`B-PRE-EXISTING-2` — perf bench `ReferenceError`) that, on inspection, traces back to the same B1 sidebar refactor leaking into `App.tsx:338`. Both have been removed from the bug list since the underlying cause was reverted.

### Iter-2 verification of the fix

After Dev iter-2 reverted B1 and B2 and left the in-scope code (MainAgentStrip / SubAgentRollup / RollupRecoveryNotice / store reset / selectors) untouched:

1. **Tauri shell relaunched** against the user's real `~/.claude/projects/agent-viz/...jsonl` data. Captured `screenshots/06-iter2-tauri-shell-after-revert.png` + `screenshots/07-iter2-strip-rollup-zoom.png`. Visible:
   - Slim 48 px MAIN AGENT row: `MAIN AGENT · ACTIVE · 522 spans · 0 files · 25m tok · started 44m ago · LAST SUBAGENT → subagent · 15m ago` (no body row).
   - Rollup: `[All · 4]` (highlighted, leftmost) `[0 active]` `[0 done]` `[0 failed]` `[4 stuck]`. All 4 stuck cards visible above the fold.
   - Header prompt rendered exactly once.
2. **AC13 deriveTitle earliest-message** verified end-to-end on real data:
   - Sidebar rows render `eye-guard` + `You are the **Lead**...` (the earliest user messages of those sessions).
   - SessionHeader renders the same earliest message at the top of the detail pane.
   - SubAgentCard titles all render their dispatcher's earliest user message ("New feature: **replay-detail-redesign**...", "Feature: **replay-detail-redesign** Folder: ...").
   - `deriveTitle.ts:59` confirms the `sp.timestamp < firstMsg.ts` comparator (earliest wins).
3. **Test suite re-run**: `bun run test` → **546 passed, 0 failed**. The previously-red `SidebarTabs.test.tsx` and `deriveTitle.test.ts` are both green without any test edits — confirming the iter-1 red was Dev-caused, not test-stale.

### Process correction for me

Going forward: any time a unit test that touches files outside the feature's stated scope goes red, I diff the production file against `HEAD` first and ask "did Dev silently mutate something out of scope?" before reaching for the "pre-existing" label. Saving that one extra `git diff` call would have caught B1 in iter 1.

---

## Visual Evidence

### Real Tauri shell (primary evidence)

![Iter-2 — real Tauri shell after Dev revert (4 stuck cards above the fold, slim strip, All chip default)](./screenshots/06-iter2-tauri-shell-after-revert.png)

![Iter-2 zoom — strip + rollup chip row](./screenshots/07-iter2-strip-rollup-zoom.png)

![Iter-1 — real Tauri shell (original real-data evidence)](./screenshots/00-tauri-shell-real-window.png)

### Playwright-captured hero screenshots (canonical 9-stuck fixture)

![01 — Detail page top: header + slim strip + rollup](./screenshots/01-detail-top-header-strip-rollup.png)

![02 — All chip default-active + 9 cards visible](./screenshots/02-all-chip-default-9-cards.png)

![03 — Recovery notice mid-flight (200 ms)](./screenshots/03-recovery-notice-mid-flight.png)

![04 — Narrow 720 px container: counters stay, breadcrumb hides per design](./screenshots/04-narrow-720px-strip.png)

![05 — Rollup chip-row zoom](./screenshots/05-rollup-chip-row-zoom.png)

### Videos

- [`videos/demo-recovery-flow.webm`](./videos/demo-recovery-flow.webm) — full flow: All → click 0-active → recovery notice → auto-reset → click stuck → click All.
- [`videos/ac8-recovery-200ms.webm`](./videos/ac8-recovery-200ms.webm) — focused AC8 200 ms auto-recovery beat.

---

## Edge Cases Verified

- ✅ Session with 1 prompt + 9 stuck sub-agents (canonical user case, iter-1 fixture).
- ✅ Real user session with 4 stuck sub-agents (iter-2 real-shell shot 06).
- ✅ Click 0-bucket → recovery notice → 200 ms auto-reset.
- ✅ Click 0-bucket → explicit "Show all" CTA cancels timer.
- ✅ Esc cascade: filter → selection.
- ✅ Stuck dot hollow-ring CSS hook present.
- ✅ Container width 720 px: breadcrumb hides, counters stay (R3).
- ✅ 1440×900 viewport: first card y < 300 (above the fold).
- ✅ Real production data with `LAST SUBAGENT` breadcrumb (KIND_META color applied).
- ✅ AC13 earliest-message semantics across all 4 deriveTitle consumers (iter-2).

## Edge Cases NOT Verified

- ❌ Live span burst (rapid count changes + pulse animation). Dev noted in 03-tech the pulse trigger isn't fully wired (CSS scaffolding only). Out of scope for this iter; tracked as Dev follow-up.
- ❌ `aria-live` 2 s throttle under burst — Dev relies on React-default polite + `role="status"`; behavior under heavy bursts is unverified but acceptable per Dev iter-1 stance.
- ❌ Switching sessions while a non-null filter is active (AC7) covered only by Dev's unit suite (`perSessionFilterReset.test.ts`) — no Playwright case because the canonical fixture has only one session. Trust held in unit coverage.
- ❌ Visual regression baselines (`toHaveScreenshot()`) not captured in this iter — chose deterministic-asserts + hero shots over pixel-diff to avoid flake from `relTime` ticking strings ("5s ago" vs "6s ago" between runs).

---

## Files / Paths

- This report: `/Users/mengxionghan/workspace/agent-viz/docs/features/replay-detail-redesign/04-qa-report.md`
- Playwright spec: `/Users/mengxionghan/workspace/agent-viz/tests/e2e/replay-detail-redesign.spec.ts`
- Mock fixture: `/Users/mengxionghan/workspace/agent-viz/tests/e2e/fixtures/init-mock-replay-detail-redesign.js`
- Screenshots: `/Users/mengxionghan/workspace/agent-viz/docs/features/replay-detail-redesign/screenshots/` (8 files, incl. 06 + 07 from iter 2)
- Videos: `/Users/mengxionghan/workspace/agent-viz/docs/features/replay-detail-redesign/videos/` (2 files)
