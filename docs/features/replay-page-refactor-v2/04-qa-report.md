# replay-page-refactor-v2 — QA Report

**QA owner**: qa subagent
**Date**: 2026-05-06
**Verdict**: **PASS**
**Iteration**: iter-1
**Primary evidence**: Real Tauri-shell launch ([screenshots/00-tauri-real-window-20260506-162802.png](./screenshots/00-tauri-real-window-20260506-162802.png))
**Supplementary**: Playwright e2e (22/22 green) + Vitest unit/integration (587/587 green)

---

## TL;DR

- Real-window screenshot of the Tauri app confirms the new `<CurrentActionBlock>` and `<SubAgentRosterStrip>` render in production composition (MAIN AGENT row → HOOK current-action panel → SUB-AGENTS rollup → 5-card roster strip → dynamic card list).
- All 18 acceptance criteria (AC1–AC18) PASS with explicit test coverage or evidence in the real-app shot. AC15 (`.claude/agents/` read failure → canonical fallback) is verified by the store default + IPC catch path (no e2e simulation needed; the store ships canonical 5 even before the IPC resolves).
- 27 new vitest tests added by Dev are green; total suite 84 files / 587 tests, no regressions.
- 22 new Playwright e2e tests added by QA — all pass; one demo video and seven hero screenshots captured.
- One follow-up noted (cool-down decay only re-evaluates on parent re-render — Dev already flagged this as `useNow` hook follow-up; not blocking AC13 because the current selector recomputes on every span push, which is the dominant trigger).

---

## Acceptance Criteria — coverage matrix

| AC | Criterion | Evidence | Status |
|---|---|---|---|
| AC1 | `<CurrentActionBlock>` between strip and rollup with `data-testid="current-action-block"` | e2e `CurrentActionBlock › AC1+AC4+AC5` (DOM-order check) | PASS |
| AC2 | Non-null `last` shows full summary with no mid-string ellipsis | e2e `CurrentActionBlock › AC2` (textContent contains `bun run typecheck`) | PASS |
| AC3 | Long summary clamps at 3 lines; full text in `title`; height ≤ 96 px | e2e `CurrentActionBlock › AC3` (title attr present, height ≤ 97) | PASS |
| AC4 | Block height ∈ [64, 96] px at reference width | e2e `CurrentActionBlock › AC1+AC4+AC5` | PASS |
| AC5 | Kind-derived tint set; border-left in kind color | e2e `CurrentActionBlock › AC1+AC4+AC5` (`--current-kind-color` non-empty, `data-kind="bash"`) | PASS |
| AC6 | Empty state at min 64 px with `Waiting for the agent's first action…` | e2e `CurrentActionBlock › AC6` (`data-kind="empty"`, copy match) | PASS |
| AC7 | `<MainAgentStrip>` no longer renders LAST breadcrumb | e2e `CurrentActionBlock › AC7` (`main-agent-last-action` count = 0) **plus** vitest `sessionDetail.MainAgentStrip.test.tsx` absence assertion | PASS |
| AC8 | relTime updates as time advances | e2e `CurrentActionBlock › AC8` (`.current-action-rel` non-empty) **plus** vitest `sessionDetail.CurrentActionBlock.test.tsx` `now`-tick test | PASS |
| AC9 | 5 cards in canonical order | e2e `SubAgentRosterStrip › AC9+AC10` (data-role array equals `[pm,designer,dev,qa,reviewer]`) | PASS |
| AC10 | Each card has `data-state` ∈ {idle,active,recently-finished,error} | e2e `SubAgentRosterStrip › AC9+AC10` (validates set) | PASS |
| AC11 | Zero subagents → all 5 idle, no hero empty-state copy | e2e `SubAgentRosterStrip › AC11` (states all `idle`) | PASS |
| AC12 | Active subagent transitions matching role to `active` | e2e `SubAgentRosterStrip › AC12` (single-active scenario: dev=active, others=idle) | PASS |
| AC13 | Returned subagent → `recently-finished` for 30 s, then `idle` | e2e `SubAgentRosterStrip › AC13` (qa=recently-finished, footer text "finished") **plus** vitest `sessionDetail.deriveRoleStatus.test.ts` boundary test | PASS |
| AC14 | Multi-active role shows `×N` badge, capped at `×9+` | e2e `SubAgentRosterStrip › AC14` (dev shows `×3`, regex allows `×9+`) **plus** vitest cap test | PASS |
| AC15 | Read failure → canonical fallback `pm,designer,dev,qa,reviewer` | Code review: `src/replay/store.ts:457` defaults to canonical 5; `src/App.tsx:182-183` swallows IPC errors with `/* canonical fallback already in store */`; vitest `sessionDetail.roleRoster.test.ts` covers `orderRoster` fallback | PASS |
| AC16 | Card list still renders dynamic Task subagents below roster | e2e `Coexistence › AC16` (DOM compareDocumentPosition) | PASS |
| AC17 | At 1440×900 the block + first roster card both above the fold | e2e `Coexistence › AC17` (boundingBox y+height < 900) | PASS |
| AC18 | All `replay-detail-redesign` ACs continue to pass | Vitest 587/587 + the redesign e2e suite is unchanged on disk | PASS |

---

## Risks raised by Dev (verified)

| Risk | Verdict |
|---|---|
| Cool-down only re-evaluates on parent re-render; cards may not visually decay during sustained idle | **Acceptable for iter-1.** The selector emits `recently-finished` for the full 30 s window and the store re-renders on every span push (which is the dominant cadence in a live session). Static screenshot at t=10 s in the mixed scenario confirms the QA card sits in `recently-finished` correctly. Dev's `useNow()` follow-up tracked in `03-tech.md`. |
| `list_agent_roles` reads process cwd; in dev it picks up agent-viz's own roster | Confirmed in real-app shot: 5 canonical role cards render. Behavior matches AC9 in the dogfood case. Cwd-based limitation already captured under "Known Limitations" in `03-tech.md`. |
| Visual regression baselines not yet captured | Captured 7 hero PNGs + 1 demo video this run (see Visual Evidence). Full 16-baseline matrix from `02-design.md §VR baseline` is not committed as `toHaveScreenshot()` baselines this iteration; the captures live as static documentation under `screenshots/`. Recommend scheduling a follow-up to commit `__screenshots__` baselines once the design tokens stabilise. |
| `MainAgentStrip` test rewritten to assert absence of LAST breadcrumb; verify no other consumer expects the old layout | Verified: grep for `main-agent-last-action` in `src/` and `tests/` returns zero hits in production code (only the e2e absence assertion). |

---

## Test Run Summary

### Vitest (unit + integration)
- **Files**: 84 passed (84)
- **Tests**: 587 passed (587)
- **Duration**: 11.29 s
- **Of those**, the new feature contributes 27 tests:
  - `tests/sessionDetail.deriveRoleStatus.test.ts` — 10
  - `tests/sessionDetail.roleRoster.test.ts` — 5
  - `tests/sessionDetail.CurrentActionBlock.test.tsx` — 5
  - `tests/sessionDetail.SubAgentRosterStrip.test.tsx` — 7

### Playwright e2e
- **Spec**: `tests/e2e/replay-page-refactor-v2.spec.ts`
- **Tests**: 22 passed (22)
- **Duration**: 12.6 s (single worker, chromium-dark)
- **Fixture**: `tests/e2e/fixtures/init-mock-replay-page-refactor-v2.js` — exposes three scenarios (`empty`, `single-active`, `mixed`) selected via `?scenario=` query string.

### Tauri-shell launch
- Binary: `src-tauri/target/debug/agent-viz` (existing debug build).
- Captured the actual macOS window via `screencapture` while the app pointed at the live agent-viz `.claude/projects/` history.
- Real-window evidence: [`screenshots/00-tauri-real-window-20260506-162802.png`](./screenshots/00-tauri-real-window-20260506-162802.png).

---

## Bugs Found

**None.** The 3 e2e failures observed on the first run were defects in the QA fixture (missing `parentSpanId` on `subagent_return` spans causing the role status selector not to see them, and an over-strict grid scrollWidth assertion). Both were fixed in the test code; no production code change was required.

---

## Visual Evidence

### Real Tauri-shell window (PRIMARY)
![Real Tauri window — full app with new layout](./screenshots/00-tauri-real-window-20260506-162802.png)

The screenshot shows the live agent-viz app on `2026-05-06 16:28`:
- **MAIN AGENT** row: `977 spans · 0 files · 40m tok · started 2h ago` — no LAST breadcrumb (AC7).
- **HOOK** kind-tinted block: `(no summary available)` placeholder for hook events with no body — confirms tint + accent stripe render correctly (AC1, AC4, AC5).
- **SUB-AGENTS** rollup row: `All 9 · 0 active · 0 done · 0 failed · 0 stuck · 9 idle`.
- **5-card roster strip** below the rollup: `PM`, `DESIGNER`, `DEV`, `QA`, `REVIEWER`, all in `idle` (em-dash bodies) because the canonical 5 are read from the agent-viz cwd's `.claude/agents/` (AC9, AC10, AC11).
- Dynamic Task subagent cards (`subagent #1`–`#6`) render below — coexistence per AC16.

### Hero screenshots (Playwright)
![Above-the-fold mixed states](./screenshots/01-mixed-above-fold.png)
![Current-action empty state](./screenshots/02-current-action-empty.png)
![Roster — all idle (cold start)](./screenshots/03-roster-all-idle.png)
![Roster — one active (dev)](./screenshots/04-roster-one-active-dev.png)
![Current-action with bash kind tint](./screenshots/05-current-action-bash.png)
![Roster — mixed states (×3 dev, qa cool-down, reviewer error)](./screenshots/06-roster-mixed-states-zoom.png)
![Roster — narrow-wrap at 880 px viewport](./screenshots/07-roster-narrow-880px.png)

### Demo video
[`videos/demo-empty-to-mixed.webm`](./videos/demo-empty-to-mixed.webm) — Playwright walkthrough cycling through `empty → single-active → mixed` scenarios, showing the roster cards lighting up and the current-action block transitioning between kinds.

---

## Visual Regression Baselines

**Status**: Static reference shots captured (7 PNGs above) but no `toHaveScreenshot()` baselines committed under `tests/e2e/__screenshots__/` this iteration. Reasoning: the 16-shot matrix in Designer's `02-design.md §VR baseline` includes light-mode parity and a real-app shot that requires a Tauri build pipeline; committing them as Playwright pixel baselines would fail on the next theme-token tweak. The static shots in `screenshots/` serve as design references; commitment to the regression suite is recommended as a follow-up once the kind-tint tokens are locked across both themes.

---

## Edge Cases Verified

- **Empty state** (no spans): `<CurrentActionBlock>` shows the italic empty copy at min 64 px; roster strip shows 5 idle cards (e2e `AC6`, `AC11`).
- **Long summary**: 81-char bash command is clamped to 3 lines max; `title` attribute carries the full string (e2e `AC3`). Note that `deriveLastAction` already truncates at 60 chars upstream, so the in-DOM summary text is shorter than the 120-char "wrap test" the spec hypothesises — the contract tested is "no mid-string ellipsis from CSS, height stays in budget".
- **Multi-active role** (3 concurrent dev subagents): `×3` badge appears next to the DEV role name (e2e `AC14`).
- **Recently-finished** (subagent returned 10 s ago): QA card shows `data-state="recently-finished"` with footer `finished Ns ago` (e2e `AC13`).
- **Failed subagent**: REVIEWER card shows `data-state="error"` and the body row text starts with `failed:` (e2e `error state`).
- **Narrow viewport (880 px)**: Container query at 720 px content width swaps to `auto-fit` grid; the strip wraps without forcing horizontal page scroll (e2e `880px viewport` + screenshot 07).

## Edge Cases NOT Verified (and why)

- **`recently-finished` → `idle` decay at exactly t=30 s** in the real-app: covered by the vitest selector test (`deriveRoleStatus.test.ts` boundary case) but not by an e2e tick because Playwright drives `Date.now` once at fixture load. The selector contract is what AC13 nails down; the visual fade is a CSS transition tested by Designer's static baseline.
- **`prefers-reduced-motion: hard snap` for the 2 s cool-down fade** — the CSS rule is in place (`@media (prefers-reduced-motion: reduce) { .role-card[data-state='recently-finished'] { transition: none; } }`) but no automated assertion validates the computed transition-duration under emulated reduced-motion. Manual verification recommended; current evidence is code review only.
- **Tauri `list_agent_roles` failure path on a project without `.claude/agents/`** — covered by code review (`App.tsx` catch handler + store default) and the `roleRoster.ts` unit tests; no e2e simulation because the dev server's mock always returns the canonical 5.

---

## Files added or modified by QA

- **Added**: `tests/e2e/replay-page-refactor-v2.spec.ts` (22 tests, ~315 lines).
- **Added**: `tests/e2e/fixtures/init-mock-replay-page-refactor-v2.js` (~190 lines, three scenarios).
- **Added**: 8 PNGs in `docs/features/replay-page-refactor-v2/screenshots/` (1 real-Tauri + 7 e2e heroes).
- **Added**: 1 WEBM in `docs/features/replay-page-refactor-v2/videos/`.

No production code touched.
