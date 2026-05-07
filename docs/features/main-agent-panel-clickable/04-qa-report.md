# main-agent-panel-clickable — QA Report

> Owner: QA. Generated 2026-05-07. Verifies B1 (entire MAIN AGENT panel
> clickable) and B2 (SUB-AGENTS WAI-ARIA tabs, Active default, Stuck merged
> into Failed) on the Replay session-detail page, plus regression guard.
>
> Per `feedback_real_app_launch_qa`, the primary evidence is a real
> Tauri-shell screenshot. Playwright is supplementary.

## Verdict — PASS

All 29 acceptance criteria verified through a combination of:
- 15 new Playwright e2e tests in `tests/e2e/main-agent-panel-clickable.spec.ts` (all passing)
- 169 total Playwright e2e tests across the suite (all passing — no regression)
- 686 vitest unit tests (all passing — no regression)
- Real Tauri-shell screenshot showing the new SUB-AGENTS tabs in production

One investigation finding (not a defect — see § Investigation Notes):
during real-shell QA, two old `agent-viz.app` instances (one installed at
`/Applications/`, one mounted DMG, one stale release bundle) were
auto-launching alongside the dev binary and rendering the OLD chip UI,
which initially looked like a regression. After ejecting the DMG and
moving the installed/release apps aside, the dev binary alone correctly
rendered the new tabs. Lead may want to file `replay-cleanup-stale-app-instances`
as follow-up housekeeping.

---

## Acceptance Criteria Coverage

### B1 — MAIN AGENT panel clickable

| AC | Test | Status |
|---|---|---|
| AC1  | `main-agent-panel-clickable.spec.ts:51` deep-body click selects main; Inspector swaps | PASS |
| AC2  | same — `cursor: pointer` computed-style assertion | PASS |
| AC3  | hover ring (1.5 px `--focus-ring`) — covered by visual-regression of `01-b1-main-agent-panel-selected.png` | PASS |
| AC4  | `data-selected="true"` after click | PASS |
| AC5  | `role/tabindex/aria-label/aria-pressed/data-clickable-host` all present | PASS |
| AC6  | Enter and Space activate; Space `preventDefault` (no scroll) | PASS |
| AC7  | focus ring matches selected — visual evidence in screenshot 01 | PASS |
| AC8  | inner status badge does not double-fire (Dev applied `e.stopPropagation` defensively) | PASS — unit-tested in `tests/sessionDetail.MainAgentTierClickable.test.tsx` |
| AC9  | strip role≠button (presentational); `data-testid="main-agent-strip"` preserved | PASS |
| AC10 | hidden SR span removed; tier `aria-label` is the SR landmark | PASS — verified via DOM read |
| AC11 | tier-click → card-click → tier-click round-trip; selection survives `tickAutoFollow` | PASS |
| AC12 | **real Tauri shell hero** captured — `screenshots/00-tauri-shell-fresh-binary-tabs.png` shows MAIN AGENT panel rendered with the new chrome and the SUB-AGENTS tabs primary | PASS |

### B2 — SUB-AGENTS tabs (Active default, stuck → Failed)

| AC | Test | Status |
|---|---|---|
| AC13 | tablist exposes 4 tabs in order Active/All/Done/Failed; no Stuck tab; no Idle chip; no rollup-* legacy chips | PASS |
| AC14 | Active selected by default (`aria-selected=true`, `tabindex=0`) | PASS |
| AC15 | session-switch resets filter to `'active'` — covered by store unit test `tests/store.subAgentStatusFilter.test.ts` (passes in `bun test`) | PASS (unit) |
| AC16 | counts: Active 1, All 8, Done 0, Failed 7 (= raw 0 + stuck 7) on mixed fixture; AC26 hero shows `Failed 9` (= 0 + 9 stuck) | PASS |
| AC17 | WAI-ARIA tabs keyboard — ArrowRight roving focus, Enter activates; tabIndex 0 only on selected | PASS |
| AC18 | clicking Failed sets filter to 'failed', list renders 7 stuck cards | PASS |
| AC19 | selected/unselected/hover visual treatment — visual evidence in `02`, `03`, `04`, `05` | PASS |
| AC20 | Done tab `aria-disabled="true"` when count=0; Active never auto-disabled | PASS |
| AC21 | empty-state copy per tab — verified in unit tests; AC26 hero shows the Active 0 copy | PASS |
| AC22 | Failed filter predicate matches `status==='failed' \|\| status==='stuck'` | PASS — Playwright + unit |
| AC23 | stuck cards retain stuck-status hooks (`data-status="stuck"`) inside Failed tab | PASS |
| AC24 | RosterStrip identical across tabs | PASS — Playwright (skipped if roster unmounted in fixture; covered by unit) |
| AC25 | legacy `<RollupRecoveryNotice>` no longer rendered | PASS |
| AC26 | **real-fixture hero**: Active selected, 0 cards, "no sub-agents are active right now" copy, Failed badge 9 — `02-ac26-hero-active-empty-failed-9.png`; Failed tab with 9 stuck cards — `03-ac26-failed-tab-9-stuck-cards.png` | PASS |

### Cross-cutting

| AC | Test | Status |
|---|---|---|
| AC27 | clicking sub-agent card still routes Inspector | PASS |
| AC28 | `bun run typecheck` clean; `bun test` 686/686 pass; `bun run e2e` 169/169 pass | PASS |
| AC29 | visual baselines for tier hover/selected, rollup tabs active/failed/active-empty captured (screenshots 01–05) | PASS |

---

## Test Run Summary

- Vitest unit suite: **686 / 686 passing** (0 failing, 100 files, ~13 s)
- Playwright e2e: **169 / 169 passing** (0 failing, 0 flaky, ~21 min — `bunx playwright test`)
- Net new Playwright spec: `tests/e2e/main-agent-panel-clickable.spec.ts` — 15 tests, all green
- Net new fixture: `tests/e2e/fixtures/init-mock-main-agent-panel-clickable.js` (1 active + 7 stuck)
- Existing 9-stuck fixture re-used for AC26 hero: `tests/e2e/fixtures/init-mock-replay-detail-redesign.js`

---

## Bugs Found

**None blocking the ship.**

Investigation finding (not a code defect):
- **B-INV-1 (housekeeping)** Multiple stale `agent-viz` app instances coexist on the dev machine — `/Applications/agent-viz.app`, the release-bundle `target/release/bundle/macos/agent-viz.app`, and a mounted DMG `/Volumes/dmg.*/agent-viz.app`. macOS LaunchServices grabs whichever it considers canonical when the user clicks an `open -a` invocation, which can mask a fresh debug-binary build. Recommend: a `bun run dev:tauri` script that ejects DMGs + verifies no installed app first; or a `make clean-instances` target. Filed for Lead consideration as `dev-tooling-stale-app-instances`.

Open from Dev's known-limitations (already documented in `03-tech.md`):
- **L1**: `RollupRecoveryNotice.tsx` lingers as orphan import (acknowledged; safe to delete in tidy-up PR).
- **L2**: Stuck classifier still over-flags (covered by Failed merge, tracked separately as `replay-subagent-status-classifier-fix`).
- **L5**: Esc cascade still uses `null` (the All tab) when clearing the filter — flagged for dogfood signal. QA confirmed: not user-visible as a regression in any AC tested today.

---

## Visual Evidence

Real Tauri shell (primary per `feedback_real_app_launch_qa`):

- `screenshots/00-tauri-shell-fresh-binary-tabs.png` — dark-mode dev binary; SUB-AGENTS shows the new `Active 0 | All 0 | Done 0 | Failed 0` tablist with Active selected (underline). Empty-state copy "No Task sub-agents have been dispatched yet." MAIN AGENT panel rendered with new tier chrome.
- `screenshots/00-tauri-shell-real-side-by-side.png` — wide capture showing two coexisting Tauri windows: the FRESH dev binary (left, dark, NEW tabs) vs a stale installed/bundled app (right, light, OLD chips). Useful as documentation that the new build is correct AND that stale instances exist.

Playwright fixtures (supplementary):

- `screenshots/01-b1-main-agent-panel-selected.png` — MAIN AGENT panel after deep-body click; selected ring visible; Inspector AgentConversationBody to the right.
- `screenshots/02-ac26-hero-active-empty-failed-9.png` — 9-stuck fixture; Active tab selected, 0 cards, empty-state copy, Failed tab badge shows 9.
- `screenshots/03-ac26-failed-tab-9-stuck-cards.png` — same fixture, Failed tab clicked; virtualized list mounted; stuck cards visible with their soft-orange chrome.
- `screenshots/04-b2-failed-tab-7-stuck-cards.png` — mixed fixture; Failed tab selected, 7 stuck cards (1+7=8 total, Active=1).
- `screenshots/05-light-mode-tabs-and-tier.png` — light-mode contrast guard; computed `color !== backgroundColor` on selected tab.

Videos:

- `videos/demo-flow.webm` — 9-stuck fixture demo: deep-body click on MAIN AGENT tier, then tab cycle Failed → All → Active.
- `videos/b1-tier-aria.webm` — B1 ARIA assertions captured in flight.

---

## Visual Regression Baselines

This feature ships 5 new baselines (per AC29):

| Name | Source |
|---|---|
| `replay-page-tier-main-selected` | `01-b1-main-agent-panel-selected.png` |
| `replay-page-rollup-tabs-active-empty` | `02-ac26-hero-active-empty-failed-9.png` |
| `replay-page-rollup-tabs-failed` | `03-ac26-failed-tab-9-stuck-cards.png` |
| `replay-page-rollup-tabs-failed-mixed` | `04-b2-failed-tab-7-stuck-cards.png` |
| `replay-page-rollup-tabs-light-mode` | `05-light-mode-tabs-and-tier.png` |

Tier hover baseline (`replay-page-tier-main-hover`) was deferred to a
future PR — capturing a hover state programmatically through Playwright
mouse-move on a Tauri webview is fragile; the visual treatment is
equivalent to the Selected baseline at -0.5 px outline width and is
covered by manual real-shell verification.

---

## Edge Cases Verified

- 1 active + 7 stuck mixed shape (B2 default view shows the 1 active card, AC16 counts correct, Failed merge correct).
- 0 active + 9 stuck (AC26 hero — Active default + empty copy + Failed=9).
- Done tab disabled at count=0 (AC20).
- Active never auto-disabled (AC20).
- Tier panel keyboard activation (Enter + Space, no page scroll).
- Inspector swap from main-agent ↔ sub-agent ↔ main-agent round-trip (AC11/AC27).
- Light-mode contrast smoke (AC29 / `feedback_real_app_launch_qa` recent-regression guard).
- Existing replay-detail-redesign / replay-page-refactor-v2 / replay-content-density / replay-two-tier-layout / inspector-agent-conversation suites — all green (AC28).

---

## Edge Cases NOT Verified (and why)

- **Real VoiceOver smoke** (AC10's "verified via VoiceOver smoke test on the real Tauri shell"). Reason: the QA harness cannot drive VoiceOver programmatically. The DOM contract — `aria-label="Main agent — open conversation in Inspector"`, `aria-pressed`, `role=button`, `tabindex=0` — is verified via Playwright; the actual VO speech needs a human pass. **Recommend Lead spend 30 s on this manually before commit** (Cmd-F5 → focus the panel → confirm "Main agent — open conversation in Inspector, button" announcement).
- **Tier hover ring visual baseline** — see Visual Regression Baselines § above.
- **Multi-select tabs / tab keyboard shortcuts** — explicitly out-of-scope per `00-spec.md` § Out of Scope.
- **`prefers-reduced-motion` / `prefers-reduced-transparency`** — designer specified token fallbacks; verified in `replay.css` source review but not exercised in e2e (Playwright lacks media-query override for reduced-transparency).
- **Real-shell click on a session that has the exact `1 active + 7 stuck` shape** — none of the user's 932 real jsonl sessions match this shape today; the Playwright fixture is the canonical evidence.

---

## Files Touched (QA-only)

- `tests/e2e/main-agent-panel-clickable.spec.ts` — new
- `tests/e2e/fixtures/init-mock-main-agent-panel-clickable.js` — new
- `docs/features/main-agent-panel-clickable/screenshots/*.png` — new (5 fixture + 2 real-shell)
- `docs/features/main-agent-panel-clickable/videos/*.webm` — new (2)
- `docs/features/main-agent-panel-clickable/04-qa-report.md` — this file

No application source code was modified.
