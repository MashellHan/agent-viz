# replay-two-tier-layout — Review

> Owner: Reviewer. 2026-05-06. Final gate before Lead commits + ships.
> Inputs read: `00-spec.md`, `02-design.md`, `03-tech.md`, `04-qa-report.md`,
> `PIPELINE-STATE.json`, plus the actual diff vs commit `cbf4dd3`
> (`replay-page-refactor-v2` baseline). Source files inspected:
> `MainAgentTier.tsx`, `SubAgentsTier.tsx`, `AgentDetail.tsx`,
> `MainAgentStrip.tsx`, `SubAgentRollup.tsx` diff, `replay.css`,
> `tokens.css`, `App.css`, plus the two new vitest suites and the e2e spec.

---

## Verdict

**APPROVE_WITH_NITS** — ship after Lead applies the **scoped commit caveat** in §"Blocking issues for the commit step" below. The feature itself is well-built and meets every spec AC; the blocker is purely a commit-hygiene constraint on Lead, not a code defect.

---

## Blocking issues

None against the implementation.

### Blocking issues for the commit step (Lead-actionable, not Dev)

1. **Do NOT `git add -A` for this feature.** The working tree on top of `cbf4dd3` contains ~30 modified files, but only the 8 declared in `PIPELINE-STATE.json › phases.dev.files_touched` belong to this feature. The rest (`src-tauri/src/model.rs`, `src-tauri/src/session_index.rs`, `src/components/SessionList.tsx`, `src/components/SidebarTabs.tsx`, `src/inspector/Inspector.tsx`, `src/inspector/inspector.css`, `src/replay/store.ts` (`INSPECTOR_WIDTH_MAX` 520→600), `src/types/agent.ts`, `src/replay/SubAgentCard.tsx`, `src/replay/SubAgentCardList.tsx`, `src/replay/selectors/deriveTitle.ts`, `tests/deriveState.test.ts`, `tests/sessionDetail.SidebarTabs.test.tsx`, `tests/sessionDetail.deriveTitle.test.ts`, `tests/sessionDetail.hotpatch.test.tsx`, plus the App.css `.app` grid template change and `.idle-divider` block, plus `SubAgentRollup.tsx`'s "All chip + RollupRecoveryNotice" block) are orphaned work or carry-overs from earlier sessions that have not been claimed by any spec/PR.

   Action for Lead: stage **only** the 8 in-scope source files + the 2 new vitest files + the new e2e spec/fixture/screenshots/video, plus this `05-review.md` and the four `00`–`04` docs. Leave the unrelated working-tree mods untouched (or split them out into separate triage commits before this one). Otherwise the inspector-store regression and unrelated UI changes ride into the same commit and pollute history.

2. **Inspector store unit-test failure is pre-existing but unstaged.** `tests/inspector.store.test.ts › clamps to [320, 520]` fails because `INSPECTOR_WIDTH_MAX` was bumped to 600. Per Dev's `03-tech.md › Tests` and QA's `Pre-existing failures`, this predates the feature. Action for Lead: **do not pull this constant change into the two-tier commit**; file a separate triage ticket (or revert it) — otherwise the feature commit lands with a known-red unit test in the suite.

These are commit-hygiene concerns, not implementation defects, so the verdict remains APPROVE_WITH_NITS.

---

## Non-blocking nits

1. **`MainAgentTier.tsx` has a bloated TSDoc that contradicts itself.** The header comment narrates the design history including a paragraph that begins "we render a *parallel* status badge inside the header" then walks back to the actual `headerBadge` prop design. It reads like internal monologue. Suggest collapsing to a one-paragraph spec link. Cosmetic only.

2. **`tier` rule sets `margin-inline: var(--space-4)` on the shared chrome**, but the design's chrome budget table assumes the tier spans the full agent-detail content area minus outer padding. The 16 px inline margin works visually but is not documented in `02-design.md`'s token table; it should be either added to the design spec or to a comment justifying the choice. Trivial doc drift.

3. **`MainAgentTier`'s comment block claims** the badge is "still rendered by `<MainAgentStrip>`" while the actual `insideTier` prop suppresses it in the strip. This is stale narration left from a discarded design alternative. One-line cleanup.

4. **Tests are good but a touch shallow on AC11.** `sessionDetail.MainAgentStrip.test.tsx` was not updated to assert the visually-hidden `<span class="visually-hidden">MAIN AGENT</span>` is present when `insideTier=true`. The e2e covers it, but a unit assertion would catch a regression where someone deletes the AT span by accident. ≤5-line addition; future iteration.

5. **`SubAgentRollup` was modified beyond the spec scope** in this working tree (the leading "All · N" chip + `RollupRecoveryNotice` is from `replay-detail-redesign`, not from this feature). The two-tier spec only required dropping the `<span class="rollup-label">SUB-AGENTS</span>` prefix. Both changes happen to coexist in the same file, so make sure the staged diff for this commit only includes the prefix-removal hunk if you don't want to bundle redesign changes. (See blocker #1.)

6. **`AgentDetail.tsx` builds the `headerBadge` JSX inline on every render.** Cheap (no derived data), but moving the JSX into `MainAgentStrip` and exposing a `renderBadge()` function or a separate `<MainAgentStatusBadge>` component would centralize the markup so the tier header and the strip-isolation case never drift in classnames or `aria-label`. Defer.

7. **`replay.css` has a duplicated `.main-agent-strip` ruleset** — one block at the original site (with `gap: 4px`) and a new block on lines 856-863 carrying `cursor`/`hover`/`selected`. This causes the `.main-agent-strip { gap: 4px; container-type: inline-size }` to be re-stated as a second rule. CSS works, but a single consolidated rule is preferable. (Also appears to be a `replay-page-refactor-v2` carry-over, not strictly this feature.)

8. **No baseline snapshot lock.** The 10 visual baselines are saved but there's no Playwright `toMatchScreenshot` assertion against them — they're informational artifacts. Means a future regression won't auto-fail. Acceptable for iter-1; flag as a follow-up so the next layout iteration does not silently drift.

9. **Mount-fade on every session switch** is documented in `03-tech.md › Known Limitations #2`. Acceptable, but worth a 1-line CSS guard like `.tier { animation: tier-mount-fade var(--motion-standard) ease-out both; will-change: opacity; }` removed once stable, or keying the animation off a "first paint of detail" sentinel. Defer; user has not complained.

10. **`<MainAgentStrip>` is `role="button"` on a `<section>` element.** Pre-existing oddity (semantic conflict — sections aren't typically interactive, and the implicit role of `section` plus an explicit `role="button"` is a contradiction screen readers may handle inconsistently). Not introduced by this feature; flag for whoever next touches the strip.

---

## Spec ↔ Implementation alignment

| AC area | Spec requirement | Code observation | Status |
|---|---|---|---|
| AC1 | `MainAgentTier` testid + descendants | `MainAgentTier.tsx` renders `<section data-testid="main-agent-tier">` with `{children}`; `AgentDetail` passes strip + block | ✅ |
| AC2 | `SubAgentsTier` testid + descendants | `SubAgentsTier.tsx` + `AgentDetail` pass rollup + roster + card list | ✅ |
| AC3 | strip + block share tier panel, no page-bg gap | `replay.css` `.tier { gap: var(--space-2) }` (8px); e2e measured ≤16 px | ✅ |
| AC4 | tier bg ≠ agent-detail bg, non-transparent | `--bg-tier-main: color-mix(in srgb, var(--accent) 4%, var(--bg-panel))`; e2e asserts | ✅ |
| AC5 | tier left border ≥2 px in identity color | `border-left: 3px solid var(--tier-accent-main)`; e2e asserts | ✅ |
| AC6 | sub-tier bg + accent visually distinct | 2 px gray `--text-tertiary` stripe + `--bg-tier-sub`; e2e asserts colors differ | ✅ |
| AC7 | inter-tier gap ≥12 px | main `margin-bottom: --space-4` (16) + sub `margin-top: --space-4` (16); e2e measured 32 px | ✅ |
| AC8 | no element bridges gap | e2e probes `elementFromPoint` along the gap | ✅ |
| AC9 | main header has label + badge + first child | `MainAgentTier.tsx` header is first child, contains label span + `{headerBadge}` | ✅ |
| AC10 | sub header has label + first child | `SubAgentsTier.tsx` mirrors structure | ✅ |
| AC11 | strip body no visible "MAIN AGENT" | `insideTier=true` swaps to `<span class="visually-hidden">`; e2e strips `.visually-hidden` then asserts | ✅ |
| AC12 | both headers share typography | shared `.tier-header-label.t-micro` rule; e2e asserts equality | ✅ |
| AC13 | shared border-radius | shared `.tier { border-radius: var(--radius-lg) }` | ✅ |
| AC14 | shared horizontal padding | shared `.tier { padding: var(--tier-padding-block) var(--tier-padding-inline) }` | ✅ |
| AC15 | "1-second glance" manual check | real-shell hero `00-tauri-real-window-replay-active-20260506T172748.png` captured; clearly two zones | ✅ (manual; one-viewer caveat noted in QA report) |
| AC16 | v2 ACs continue to pass | full v2 suite re-run per QA report | ✅ |
| AC17 | redesign ACs continue to pass | per QA report | ✅ |
| AC18 | 880 px viewport: no horizontal scroll, roster wraps | baseline 04 + AC18 e2e | ✅ |
| AC19 | empty session: tier still renders, empty-state inside | e2e adapted to accept either `sub-agent-card-list` or `…-empty` testid | ✅ (with documented testid alt) |

**No drift.** Every spec requirement maps to a real code change and a real assertion.

---

## Design system compliance

- **All new colors use tokens** (`--bg-tier-main`, `--bg-tier-sub`, `--tier-accent-main`, `--tier-accent-sub`) defined in `tokens.css`. No hardcoded hex values in `replay.css` for the tier chrome. ✅
- **All paddings/gaps use existing scale tokens** (`--space-2`, `--space-3`, `--space-4`, plus the new aliases `--tier-padding-block` / `--tier-padding-inline` which equal `--space-3`). ✅
- **Tier accent stripes are 3 px / 2 px** as designed; weight contrast carries the parent/child semantic. ✅
- **Inter-tier gap is 16 px** by design, but in practice resolves to 32 px because both tiers carry margin (main `mb: 16`, sub `mt: 16`). The e2e-measured 32 px is double the spec; this reads as more breathing room than designed but doesn't violate any AC. **Minor design drift** — should the design intend collapsing margins or pick one side, document in next iteration.
- **Typography**: `--type-micro` weight 600 override applied on `.tier-header-label`. No new typography token introduced. ✅
- **`prefers-reduced-motion` and `prefers-reduced-transparency`** both honored in CSS. ✅
- **`color-mix` recipes** evaluate against live theme so dark/light parity is automatic. ✅

---

## Architecture impact

- **Pure additive composition** — two new presentational components, no IPC, no store, no selectors, no parser. ✅
- **Scroll boundary moved** from `agent-detail-cards` to `<SubAgentsTier>` (Q-DEV-1). Verified zero callers query `data-testid="agent-detail-cards"`. ✅
- **No `ARCHITECTURE.md` update required** — the `parent agent + roster of children` topology is unchanged; this is layout polish on top.
- **Component lives at expected path** (`src/replay/MainAgentTier.tsx`, `src/replay/SubAgentsTier.tsx`) per Q-DEV-3.

---

## Test quality assessment

- **Vitest suite (12 new tests, 6 each)** — covers testid presence, DOM ordering (firstElementChild), descendants, `aria-labelledby` resolution, and class hooks. Assertions go beyond "renders without error" — they assert real DOM contracts that downstream CSS depends on. ✅
- **Playwright (35 tests)** — meaningful: computed-style assertions (background, border-left, typography), `boundingBox` math for AC3/AC7/AC18, and `elementFromPoint` probing for AC8. Not coverage padding. ✅
- **Real-shell hero** captured per memory `feedback_real_app_launch_qa`. ✅
- **Edge cases NOT verified** (per QA report § "Edge Cases NOT Verified") — long-action 3-line wrap, very long card list scroll, fresh-teammate AC15. Acceptable iter-1 caveats; QA was honest about them.
- **Baselines are informational only** — no `toMatchScreenshot` lock. Documented in nits.

Overall: tests are honest, not coverage theater.

---

## Coexistence check (vs `replay-page-refactor-v2`, commit `cbf4dd3`)

- `<CurrentActionBlock>`, `<SubAgentRosterStrip>`, `<SubAgentRollup>`, `<SubAgentCardList>` all still rendered. None deleted, none replaced. ✅
- `<MainAgentStrip>` got a single boolean prop `insideTier` with safe default — existing strip tests still pass per QA. ✅
- `<SubAgentRollup>` lost the leading "SUB-AGENTS" prefix span. Existing rollup tests do not assert on that text — verified. ✅
- All v2 ACs continue to pass per QA full re-run. ✅
- The pre-existing 1 vitest failure in `tests/inspector.store.test.ts` is unrelated (see Blocker #2) — does not undo v2.

The two-tier layer is purely additive on v2.

---

## Honesty check on `03-tech.md` "Known Limitations"

| Item Dev declared | Verified? |
|---|---|
| Tier header not sticky | ✅ matches spec Q-DESIGN-4 |
| Mount-fade on every render of `<AgentDetail>` (re-fades on session switch) | ✅ visible in CSS — `animation: tier-mount-fade … both` runs on every mount |
| No fallback compaction applied | ✅ paddings still 12 px; QA confirmed no overflow |
| Reduced-transparency falls back to `--gray-2` for both tiers | ✅ matches `@media (prefers-reduced-transparency: reduce)` block |
| Inspector store regression pre-existing | ✅ confirmed (see blocker #2) |

No omissions found.

---

## Recommendations for follow-up (PM intake)

1. **Triage `INSPECTOR_WIDTH_MAX` 520 → 600** — either update the test or revert the constant. One-liner; should not block this ship.
2. **Lock visual baselines** — wire `toHaveScreenshot` against the 10 baseline PNGs so future layout regressions auto-fail.
3. **Sticky tier header** if the user reports scroll-loss during long card lists (Q-DESIGN-4 deferral).
4. **`MainAgentStrip` semantics cleanup** — `<section role="button">` is a pre-existing oddity; address next time the strip is touched.
5. **Mount-fade key-once** — only fade the tier on first paint of the page, not on every session switch.
6. **Consolidate the duplicated `.main-agent-strip` CSS rules** in `replay.css`.
7. **Triage the unstaged drifts** in working tree (`src-tauri/model.rs`, `App.css` grid template + `.idle-divider`, SidebarTabs/SessionList/Inspector/deriveTitle/SubAgentCardList/SubAgentRollup-RecoveryNotice changes) — none are claimed by any current spec; they are either dead code or partial work that needs a home.

---

## Sign-off

Implementation is faithful to the spec, design tokens are honored, tests are real, real-shell evidence is in. The only blocker is a Lead-step constraint: **commit a precise file set, don't sweep up the surrounding working-tree drift.** Conditional on that, this ships.
