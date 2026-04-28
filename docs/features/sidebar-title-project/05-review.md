# sidebar-title-project — Review

> Reviewer pass · 2026-04-28 · against iter-3 source on disk + iter-3 QA evidence.
> Inputs read: `00-spec.md`, `01-competitors.md`, `02-design.md`, `03-tech.md`,
> `04-qa-report.md`, `ARCHITECTURE.md`, `DESIGN-SYSTEM.md`, `git diff` of
> `src/components/SessionList.tsx`, `src/App.tsx`, `src/App.css`,
> `src/styles/tokens.css`, `src/replay/selectors/deriveProjectLabel.ts`, and
> the three new/edited unit-test files.

## Verdict

**APPROVE_WITH_NITS**

The feature ships its 26 acceptance criteria, the selector is pure and
correctly specced, unit-test coverage now hard-asserts the iter-1 testids
(closing Bug-X5 in spirit), and real-Tauri-shell evidence exists for the
hero AC (AC-24). Two design-doc-vs-code drifts and a small cluster of code
nits remain — none rise to BLOCK or REQUEST_CHANGES, but Lead should be aware
of them before commit and they should be filed as follow-ups.

## Blocking issues

None.

## Non-blocking nits

| # | Severity | Location | Issue | Suggested follow-up |
|---|---|---|---|---|
| N1 | nit | `src/components/SessionList.tsx` lines 141–151 | **Meta-line overflow tooltip not implemented.** Designer §6 and 03-tech.md line 84 both promise an overflow-only `title=` on the meta line driven by `useOverflowTooltip` + `ResizeObserver`. The shipped code renders the meta `<div>` with no `title=` at all. AC-16 only mandates the tooltip on the **project** line, so this is not an AC violation, but it is a documented design contract that silently disappeared between 03-tech.md and the implementation. | File a P3 follow-up `sidebar-meta-overflow-tooltip` OR amend 02/03 docs to declare the meta tooltip out of scope for v1. Don't leave the doc-code drift as-is. |
| N2 | nit | `docs/DESIGN-SYSTEM.md` | **"Stacked metadata row" pattern entry never added.** 02-design.md §7 says the new pattern is "documented in the new 'Stacked metadata row' pattern entry (DESIGN-SYSTEM.md)" and 03-tech.md says Designer "added it pre-emptively". `grep "row-height-stacked-3\|stacked metadata\|t-project" docs/DESIGN-SYSTEM.md` → 0 hits. The token + class are real in code; the design-system doc just doesn't know about them. | Designer should append the pattern entry + token row in a small follow-up edit, or Lead adds a 2-line stub during the merge. |
| N3 | nit | `src/App.css` lines 73 + `src/components/SessionList.tsx` line 108 | **Row height duplicated in two places.** CSS sets `.session-row { height: var(--row-height-stacked-3) }` and the row inline-style still pins `height: 72`. Either source of truth is fine, two are an invitation to drift (someone bumps the token, the inline 72 wins, debugging is annoying). | Drop the inline `style.height` — virtualizer's `transform: translateY(...)` plus the CSS rule are sufficient. (The unit test asserting `row.style.height === '72px'` would need to switch to `getComputedStyle` or assert `ROW_HEIGHT` constant directly.) |
| N4 | nit | `src/App.css` lines 89–96 | **Redundant overflow rules.** `.session-row-line2` declares `white-space:nowrap; overflow:hidden; text-overflow:ellipsis`, then `.t-project` (always paired with `.session-row-line2` per the JSX) declares the same three. Cleanup, not correctness. | Either delete the `.session-row-line2` block (project is the only consumer today) or keep it and drop the duplicates from `.t-project`. |
| N5 | nit | `tests/sessionDetail.SessionList.titles.test.tsx` line 14 | The default fixture cwd `/Users/me/code/agent-viz/src` was rotated specifically to *avoid* the iter-2 collision sentinel. That is correct, but no test in this file documents the *intent* with an assertion that `data-title-collision === null`. If a future refactor flips the disambig rule, these tests will silently start failing in a confusing way. | Add a one-liner assertion `expect(title.getAttribute('data-title-collision')).toBeNull()` to the first test, or a comment block referencing Bug-X2. |
| N6 | nit | `src/replay/selectors/deriveProjectLabel.ts` line 60 | `parts.length >= 2` guard already covers the parent-existence case, so the inner `if (parentBase)` check on line 62 can never be falsy after `segments()` filters empty strings. Dead branch — harmless but misleading. | Delete the inner `if`, or replace with an assertion comment. |
| N7 | nit | `04-qa-report.md` § iter-3 AC-25 / AC-26 | These two ACs ship via "Playwright substitute" rather than real Tauri shell because the user's real corpus has no live disambig or no-cwd session. That is honestly disclosed in the doc, but it does mean **two of three "real-shell" ACs are not real-shell**. Not a blocker — the project-memory rule is "Tauri shell is primary, Playwright is supplementary"; here the primary path is impossible until the user creates such a session. | Consider adding a synthetic sessions feature toggle (env var or `?fixture=...`) so future QAs can exercise these in the real binary. File as P3. |

## Spec ↔ Implementation alignment

| AC | Code reference | Status |
|---|---|---|
| AC-1 (72 px row) | `SessionList.tsx:33,108`, `App.css:73`, `tokens.css:69` | Met (note N3 dup). |
| AC-2 (3 lines DOM order) | `SessionList.tsx:112–151` | Met. |
| AC-3, AC-4, AC-5 (typography) | `App.css:99–110` (`.t-project { color: var(--text-primary); font: 700 13px/18px ... }`) | Met. |
| AC-6 (nowrap + mid-ellipsize >30) | `SessionList.tsx:84` (`midEllipsize(project.label, 30)`) + CSS | Met. |
| AC-7 (testids) | `SessionList.tsx:116,135,143` | Met. |
| AC-8…AC-15 (selector behaviour) | `deriveProjectLabel.ts` + 12-case unit | Met. |
| AC-16 (project tooltip) | `SessionList.tsx:85–86,137` | Met. |
| AC-17, AC-18 (click + kbd) | `SessionList.tsx:96–102` | Met. |
| AC-19 (no IPC/parser) | git diff scope | Met. |
| AC-20 (selector lives in `selectors/` + unit) | file present + 12 cases | Met. |
| AC-21 (existing tests pass) | vitest 467/467 (iter-3) | Met. |
| AC-22 (visual baselines light + dark) | iter1 hero + iter3 real-shell | Met (with Bug-X3 carry-forward). |
| AC-23 (no regression in other panes) | real-shell `07`/`08` | Met. |
| AC-24 (real-shell ≥5 / ≥2 projects) | `iter3-real-shell-02-…png` (11 labels) | Met. |
| AC-25 (real-shell disambig) | Playwright substitute | Met w/ disclosure (see N7). |
| AC-26 (real-shell no-project) | Playwright substitute | Met w/ disclosure (see N7). |

No undeclared scope creep. The Bug-X2 collision sentinel is in the **iter-2 §** of 03-tech.md and is a clean addition that strengthens the design hierarchy promise — it is not in the original spec, but it cures a documented user-visible regression and the doc trail is sound.

## Design system compliance

- Reused tokens correctly: `--text-primary`, `--text-tertiary`, `--font-sans`, `--motion-micro`, `--bg-row-hover`, `--bg-row-selected`, `--accent`. No baked colors / sizes in the new CSS rules.
- `font: 700 13px/18px` matches `--type-body` (13/18, weight overridden to 700 per Designer §7) — ramp respected.
- Italic + tertiary on `[data-project-source='missing']` and `[data-title-collision='suppressed']` matches Designer §4.4 and §11 contracts.
- One new token `--row-height-stacked-3: 72px` lives in the row-heights block (good) but is **not yet documented in DESIGN-SYSTEM.md** (see N2). When `agent-overview-island` and the swimlane lane headers later adopt it, missing doc will bite.

## Architecture impact

- `deriveProjectLabel` slots into `src/replay/selectors/` exactly where `deriveTitle`, `deriveSubAgentStatus`, `deriveSidebarTab`, `hydrateCenterMode` live. Zero new patterns, zero IPC.
- No `ARCHITECTURE.md` change needed.
- The `App.tsx` `titleFor` callback subscribes the sidebar to `useReplayStore(s => s.sessions)` — a Map. This will re-render the sidebar on **every** replay-store frame mutation in any session, including step scrubs in Replay mode. For today's session counts this is fine; if the sidebar gets noticeably janky during scrubbing, switch to a memoized selector that returns only the per-session frame array via shallow-equal compare. File as performance follow-up if it surfaces.
- Cross-feature: the feature was rolled into a worktree that also carries `flow-layout-redesign`, `swimlane-retire`, `agent-overview-island`. Lead must commit **only** the 6 files this feature owns (the 5 src files + the new selector + 3 test files + the 6 doc files in this folder); do **not** sweep up the unrelated `App.tsx` Inspector/footer/⌘B work that landed alongside.

## Test quality assessment

Honest. Specifically:
- `sessionDetail.deriveProjectLabel.test.ts` (12 cases) covers each acceptance branch including the "common-leaf at root" exception and the long-basename pass-through. Real assertions on `label`, `source`, `tooltip`.
- `SessionList.test.tsx` "3-line stacked layout" group hard-asserts on the new testids (`session-row-title`, `session-row-project`, `session-row-meta`), the inline 72 px height, the `data-project-source` attribute across all three sources, and the `47 spans` suffix. This **closes the spirit of Bug-X5** ("vitest can pass while feature is missing") — these tests would fail loudly if the iter-3 layout regressed.
- "title/project collision suppression (Bug-X2 fix)" group exercises four branches: collision triggers without titleFor, no-suppress for user-message source, no-suppress for disambig (different cwd basename), no-suppress for missing project. Solid.
- Reworked `sessionDetail.SessionList.titles.test.tsx` swaps `getByText('myapp')` → `getByTestId('session-row-title')` to avoid the new project-line collision. Reasonable; minor honesty nit at N5.

The unit tests do **not** assert font/weight/color (those are visual-regression's job), do not exercise the meta-line overflow tooltip (because the code didn't ship it — see N1), and do not exercise the Tauri shell (Playwright + real-shell screenshots own those layers). All consistent with the harness conventions.

## Recommendations for follow-up

These should become PM intake items via `/roadmap-add`:

1. **`sidebar-meta-overflow-tooltip`** (P3) — implement the `useOverflowTooltip` hook + ResizeObserver wiring on the meta line, as Designer §6 originally promised. Either ship it or amend the design doc to declare it out of scope.
2. **`design-system-doc-stacked-row-pattern`** (P3) — append the "Stacked metadata row" pattern entry + `--row-height-stacked-3` token row to `DESIGN-SYSTEM.md`. Quick edit; unblocks adopters.
3. **`sidebar-title-eager-preview`** (P2, already filed by Dev) — backend IPC `get_session_preview(id)` so titles light up on first paint instead of waiting for replay-hydration.
4. **`sidebar-project-chip`** (P1, already on roadmap) — the 10x version with hash-color chips for pre-attentive multi-project scanning. Don't lose it.
5. **`qa-synthetic-fixture-injection`** (P3) — env-var or `?fixture=...` switch so the real Tauri binary can render the disambig + no-project rows during QA, not just Playwright. Closes the AC-25/AC-26 substitution gap.
6. **Code cleanup** (chore, ≤30 min) — N3 (drop inline row height), N4 (collapse redundant overflow rules), N6 (remove dead branch in selector). Bundle into the next sidebar touch.
