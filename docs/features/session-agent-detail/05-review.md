# session-agent-detail (iter-1) — Reviewer Report

**Reviewer**: Reviewer subagent (Lead-dispatched)
**Date**: 2026-04-28
**Base**: post-hotpatch tree (B1–B4 fixed)
**Inputs read**: `00-spec.md` (47 ACs) · `02-design.md` · `03-tech.md` (Pass A/B/C + Hotpatch) · `04-qa-report.md` (iter-2 PASS_WITH_NOTES) · `OPEN-QUESTIONS.md` · `HANDOFFS.md` tail · `ARCHITECTURE.md` · `DESIGN-SYSTEM.md` · spot-read of `App.tsx`, `AgentDetail.tsx`, `SubAgentCard.tsx`, `deriveTitle.ts`, `deriveSubAgents.ts`, `parseBashFileOp.ts`.

---

## Verdict

**APPROVE_WITH_NITS** — ship the hotpatch.

All 5 user pain points are delivered and visible on the real Tauri shell with the live `~/.claude/projects/` corpus. QA's iter-2 walk converted every pass-1 FAIL (11) and 2 PARTIALs to VERIFIED, with 0 P0/P1 bugs remaining. Code is clean: no `console.log`/TODO/FIXME in the new sources, selectors are pure, store extensions are idempotent, and ARCHITECTURE.md + DESIGN-SYSTEM.md are updated for the new `src/replay/selectors/` pattern and 18 new tokens. TDD discipline is evidenced by the 121-test sessionDetail file family (8 of those new in the hotpatch under `sessionDetail.hotpatch.test.tsx`).

---

## Blocking issues

**None.** No Sev0/Sev1 found. Ship.

---

## Non-blocking nits (count: 5)

**N1 — `deriveSubAgents` carries a redundant per-agentType ordinal Record after hotpatch.** `src/replay/selectors/deriveSubAgents.ts:74` declares `const ordinal: Record<string, number> = {}` for the legacy `<agentType> #N` title-fallback path; after B3 the consumer (`SubAgentCard`) reads from the new per-dispatch `dispatchOrdinal` field. The old Record is still used inside the title fallback (line 130-131) but only when `agentType` AND `promptArg` are both empty — overlap with the new `subagent #N` ordinal label is now confusing. Recommend collapsing both to `dispatchOrdinal` in iter-2.

**N2 — `f` shortcut overlap with ReplayShell.** `AgentDetail.tsx:68` registers a window-level `f` listener; `ReplayShell.tsx` also has an `f` shortcut for "switch to flow view". App.tsx's ternary prevents both from being mounted at once today, but the window-scoped listeners would collide if a future change ever mounts both. Consider scoping `AgentDetail`'s listener to the `[data-testid="agent-detail"]` element root, or guarding by checking which surface owns focus.

**N3 — `selectedSessionId` mirroring is one-tick lagged.** `App.tsx:86-88` mirrors local `selectedId` into the store via useEffect. `selectedSessionId` controls the AgentDetail-vs-ReplayShell render branch (line 264). There is a single-frame window where local state and store state disagree — harmless (renders ReplayShell briefly) but worth flipping the store to canonical in iter-2 (Dev already flagged this in 03-tech.md "Known Limitations"). Not user-visible today.

**N4 — STUCK pulse fires on mount, not on transition.** Dev's Pass B "Key decision 6" is honest about this: AC29 is technically met for the common case but stuck → active → stuck does not re-pulse because the CSS keyframe doesn't re-fire on prop change. QA marks AC29 NOT-EXERCISED. Acceptable for iter-1; needs the planned `useEffect` watcher in iter-2.

**N5 — `parseBashFileOp` lets glob literals into the FilesTouched panel.** `mv * archive/` parses as `op=mv, paths=['*', 'archive/']` and renders a literal `*` row. Dev acknowledges this in "Known limitations". Low-severity but the panel should probably skip rows whose path contains `*?[` to avoid noisy literal-glob entries; track for iter-2.

---

## Spec ↔ Implementation alignment

| Section | Status |
|---|---|
| Sidebar tabs (AC1–AC6) | VERIFIED post-hotpatch (B1) |
| Sidebar titles (AC7–AC11) | VERIFIED except AC9 NOT-EXERCISED (no qualifying corpus); AC11 tooltip attr present |
| Center pane scope (AC12–AC15) | VERIFIED except AC14 unreachable due to App auto-select — acknowledged in 03-tech, deferred |
| Session header (AC16, AC17) | AC16 PARTIAL — duration/model/tokens deferred (B5, P2 polish) |
| Main-agent strip (AC18–AC20) | AC18/AC19 VERIFIED post-B2; AC20 deferred (B5) |
| Sub-agent rollup (AC21–AC24) | VERIFIED except AC23 click-to-filter NOT-EXERCISED in osascript (handler unit-tested) |
| Sub-agent cards (AC25–AC32) | AC25/AC26/AC27/AC28/AC31/AC32 VERIFIED post-hotpatch; AC29 NOT-EXERCISED (CSS keyframes); AC30 PARTIAL (B6 polish) |
| Files panel (AC33–AC38) | VERIFIED except AC37 reveal-in-Finder happy-path NOT-EXERCISED in real shell |
| Activity strip (AC39–AC42) | all VERIFIED |
| Live updates (AC43) | VERIFIED |
| Backward compat (AC44, AC45) | VERIFIED — Replay + Swimlane unchanged |
| Performance (AC46) | subjective on 7316-span session; no regression observed |
| Demo bar (AC47) | VERIFIED post-hotpatch; `real-shell-11` is the qualifying hero |

**Net: 33 VERIFIED · 4 PARTIAL · 5 NOT-EXERCISED · 0 FAIL.** The 4 PARTIAL items are P2/P3 polish (B5/B6/B7) and explicitly out of the hotpatch brief; carry to iter-2.

---

## Design system compliance

- All 18 new tokens declared in `02-design.md` § 11 are added to `DESIGN-SYSTEM.md` § "Session-agent-detail extensions".
- No new color palette entries; no new typography; no new motion tokens — Designer's "no new palette" promise honored.
- `SubAgentCard` STUCK variant uses `--border-hairline-stuck` and `stuck-pulse` CSS keyframes per spec; FAILED uses `--state-error` left stripe.
- `Badge` extended with `stuck` + `failed` variants without sustained pulse — matches spec § 6 "no oscillating pulse".
- One concern: `data-status` is hand-rolled on cards rather than reusing the `<Badge/>` component — Dev's 03-tech "Key decision 5" justifies the divergence (sidebar buckets vs SessionState taxonomy mismatch). Acceptable but adds a second styling surface for the same status colors; iter-2 should consider unifying once the Kanban work picks up.

---

## Architecture impact

- `src/replay/selectors/` is now a documented cross-feature pattern in `ARCHITECTURE.md` § "Derived selectors". Confirmed: pure functions, optional `now` param for determinism, no React imports, no input mutation. 8 selectors landed (`deriveTitle`, `deriveSidebarTab`, `deriveSubAgents`, `deriveSubAgentStatus`, `extractFilesFromSpans`, `parseBashFileOp`, `aggregateFilesTouched`, plus the rollup helper inside `deriveSubAgents.ts`).
- Store extension is minimal and additive: `selectedSessionId`, `setSelectedSessionId`, `subAgentStatusFilter`, `setSubAgentStatusFilter`. Idempotent setters match existing pattern. No fork of the existing replay state.
- Dependency hygiene: zero new npm dependencies — Dev caught the `react-window` vs `@tanstack/react-virtual` overlap (Pass B Key decision 1) and reused the existing dep. Good catch.
- IPC: zero new commands. `spansBySession` is built from the existing replay store cache via `useMemo` in `App.tsx:181-187`. No parallel round-trip.

---

## Test quality assessment

- 340 vitest passing across the full suite; 121 in the `tests/sessionDetail.*` family alone (20 files).
- Hotpatch added 8 dedicated RED→GREEN tests in `tests/sessionDetail.hotpatch.test.tsx` — the right shape for B1–B4 fixes.
- Selectors are tested as pure units (`deriveTitle.test.ts`, `parseBashFileOp.test.ts`, `aggregateFilesTouched.test.ts`) with edge cases for fallback chains, quoted-arg rejection, and lastAt sort tiebreaks.
- Component tests assert behavior (`SubAgentCard.test.tsx` covers STUCK no-activity row, FAILED stripe, compact variant), not just render presence.
- 4 Playwright e2e specs cover the integrated path with mocked Tauri IPC. Real-shell verification is the QA's `real-shell-*.png` set (5 hotpatch shots from CGWindow #67761) — satisfies the project's "primary evidence is the real Tauri shell" memory rule.
- Test naming is descriptive; no observed coverage-padding tests.

One small gap: AC23 (click rollup pill to filter) only has unit-test coverage on the store + handler; the e2e never clicks the chip in either the mocked or real shell. Worth adding to iter-2's regression suite.

---

## Recommendations for follow-up (carry to next ticket)

1. **B5** — Wire session-header duration/model/cumulative tokens and main-agent-strip live counters (AC16, AC20). Pure additive, ≤1 Dev pass.
2. **B6** — Surface "+ N more" file expander on sub-agent cards beyond the top-3 inline list (AC30).
3. **B7** — Reformat NO ACTIVITY duration as `Xm Ys` even past the 1h boundary (AC28 wording).
4. **N1** — Collapse the dual numbering schemes in `deriveSubAgents` (drop the per-`agentType` Record).
5. **N3** — Make `useReplayStore.selectedSessionId` the canonical sidebar-selection state; retire the local `selectedId` mirror in App.tsx.
6. **N4** — Add `useEffect`-based STUCK transition pulse so stuck → active → stuck re-fires (AC29 loop case).
7. **AC23 e2e** — Add a click-rollup-pill spec to the Playwright suite.
8. **AC37 reveal-in-Finder happy path** — Verify on the real Tauri shell with `@tauri-apps/plugin-opener` registered (currently only the rejection-fallback path is exercised).
9. **Esc cascade step 3** — Once sidebar tabs are wired (now mounted post-B1), extend the Esc handler in `AgentDetail.tsx:77-85` with the third branch that focuses `[data-testid="sidebar-tabs"] [role="tab"]`.

---

## Process notes

- Open Questions all resolved: Q-DESIGN-1/2/3 documented in `02-design.md` § 10; Q-DEV-1 (memoization) addressed by single-derivation site in `AgentDetail.tsx:98-101`; Q-DEV-2 (`agentType` parser) verified in `03-tech.md` Pass A; Q-DEV-3 (bash argv safety) implemented as allow-list in `parseBashFileOp.ts`; Q-DEV-4 (mtime fallback) elided per Q-PM-1 fallback.
- Real-shell evidence rule (`feedback_real_app_launch_qa.md`) honored: 5 of 8 hotpatch screenshots are CGWindow `screencapture -l` from a fresh `bun run tauri dev` launch on the live corpus. Hero shot `real-shell-11-stuck-cards-with-why-button.png` is the AC47-qualifying frame.
- Lead-watchdog rule observed: no per-agent watchdogs introduced; pipeline state survival via `PIPELINE-STATE.json` + `HANDOFFS.md` intact.
