# agent-overview-island — Review (iter-1)

**Date**: 2026-04-28 · **Reviewer**: Reviewer subagent
**Reads against**: `00-spec.md` (37 ACs), `02-design.md`, `03-tech.md` (Pass A/B/C), `04-qa-report.md`, source under `src/replay/overview/*`, `src/replay/selectors/deriveOverviewModel.ts`, `src/replay/Overview.tsx`, `src/App.tsx`, `src/replay/ModeTabs.tsx`.

## Verdict

**APPROVE_WITH_NITS** — ship iter-1 as-is, defer the 3 known bugs to iter-2.

Rationale: the user's three explicit asks (separate Overview page, live main+sub-agent state, Dynamic-Island animation polish) are all delivered with real-shell evidence on a 9120-span session. AC tally is 31/4/0/2 (no FAILs). The three known bugs are visible polish defects, not data-correctness or animation-architecture defects, and the user only reviews daily — sitting on this another iteration to fix Sev2/Sev3 polish would burn a day of momentum. The selector + overview/ split is the right shape and composes cleanly with the `session-agent-detail` selector layer.

## Blocking issues

None.

## Sev1

None.

## Bug classifications confirmed

I agree with QA's Sev classifications for all three bugs. Defer all three to iter-2.

## Sev2 (deferred to iter-2)

### Bug-2 — No SVG edges in Many state

Confirmed by reading `AgentIsland.tsx:180`: the edges `<svg>` is gated on `(isConstellation || isCluster) && anchors.main && anchors.children.size > 0` — Many is excluded **by construction**, not by oversight in a branch. The visible regression vs Cluster (orphaned cards on a 9120-span session) is real and Sev2 is correct.

**Specific fix for Dev**: extend the gate to `(isConstellation || isCluster || isMany)` and reuse `IslandEdgeBundle` for Many. The trunk + per-child Bézier bundle already handles N children well; the visible top-8 cap means it stays under the dot-suppression threshold automatically.

### Bug-3 — Esc cascade overshoots; closes overlay AND switches mode-tab Overview→Swimlane

Cause is **not** in `decideOverviewKey` — the pure helper correctly returns `blur-island` when overlay+modal are both closed, and `AgentIsland`'s switch (lines 140-141) only handles `close-overlay` / `close-modal`, ignoring `blur-island`. So the cascade itself is innocent.

The smoking gun is broader: `IslandExpandedOverlay.tsx:48-55` calls `e.stopPropagation()` on a `document`-level listener — but `AgentIsland.tsx:143` *also* registers a document-level listener; stopPropagation on document does not unregister sibling listeners that are already in the same dispatch. Both fire. After the overlay unmounts, focus returns to whatever was focused before the close button — and a stale `AgentDetail` keydown handler (`AgentDetail.tsx:77` calls `setSelectedSessionId(null)` on Esc) is the most likely culprit if `AgentDetail` was mounted on a prior tab visit and its `useEffect` cleanup raced.

**I could not fully reproduce the exact dispatch chain by code reading alone**; QA's reproduction (`real-shell-07-after-esc-collapse.png`) is the ground truth.

**Specific fix for Dev**: (a) audit which keydown handlers are still bound when on Overview by `console.log`-ing each; (b) replace document-level keydown listeners with capture-phase keydown on the Island root; (c) add a `previousFocusRef` in `IslandExpandedOverlay` so close restores focus to the originating sub-card instead of letting the browser re-derive focus.

## Sev3 (deferred to iter-2)

### Bug-1 — ⌘3 global shortcut intermittently swallowed

`App.tsx:139-148` attaches the ⌘1/⌘2/⌘3 listener on `window`; in some Tauri webview focus configurations the keystroke lands on OS chrome before reaching the webview. Tab click always works.

**Specific fix for Dev**: re-attach via React `onKeyDown` on the root `.app` div (capture phase) and/or re-bind on `window.focus`.

## Spec ↔ Implementation alignment

| AC bucket | Count | VERIFIED | PARTIAL | NOT_EXERCISED | FAIL |
|---|---:|---:|---:|---:|---:|
| Routing & integration (AC1–6) | 6 | 5 | 1 (AC2 ⌘3 reliability) | 0 | 0 |
| Topology & content (AC7–14) | 8 | 7 | 1 (AC13 in Many) | 0 | 0 |
| Live update (AC15–19) | 5 | 5 | 0 | 0 | 0 |
| Animation (AC20–28) | 9 | 8 | 1 (AC22 exit spring shares enter transition — accepted Pass-B Decision #3) | 0 | 0 |
| Performance (AC29–31) | 3 | 1 | 0 | 2 (perf trace) | 0 |
| Accessibility (AC32–34) | 3 | 3 | 0 | 0 | 0 |
| QA evidence (AC35–37) | 3 | 2 | 1 (AC37 Solo baseline missing in real corpus) | 0 | 0 |
| **Total** | **37** | **31** | **4** | **2** | **0** |

QA's tally was 27/6/0/2; my read is more generous on a few VERIFIEDs but the picture is the same — no FAILs, all gaps are scoped follow-ups.

OPEN-QUESTIONS lifecycle is honest: Q-DEV-1 (freshness) closed with measured evidence + contingency lever; Q-DEV-2 (selector co-location) closed by composition; Q-DEV-3 (Framer Motion already pinned) closed with no bundle delta; Q-DESIGN-1/2/3/4 all closed with explicit Designer rationale.

## Design system compliance

Generally clean. Items observed:

- Color: edge state colors come from CSS vars / `KIND_META_HEX` (one inline literal `'#0A84FF'` fallback in `AgentIsland.tsx:74-75` and `:119-120` for the kind-tint and halo when no current tool — should be a `--accent` token in a follow-up; QA's "no inline hex" pass for AC13 is correct because edges read from kind tokens, not these inline fallbacks).
- Spring tokens ship as JS constants in `springs.ts` per Designer §3 (CSS has no spring primitive). Damping ratios stay inside Designer's 0.7–0.9 band; pinned by `tests/overviewIsland.springs.test.ts`.
- Container chrome rule (single layer, no double-stroke per AC20) honored — visually verified in `real-shell-03/04/06`.
- Width/height tokens (`--card-main-w`, `--card-sub-w-default`, etc.) declared in `02-design.md` §12 — I did not 1:1-confirm they all became CSS vars in `replay.css`. Spot-check or Sev3 nit; not blocking.

**Nit**: `'#0A84FF'` is duplicated 4× in `AgentIsland.tsx`. Hoist to a `DEFAULT_TINT_HEX` constant.

## Architecture impact

The `src/replay/overview/` + `src/replay/selectors/deriveOverviewModel.ts` split is the **right shape** and consistent with the precedent set by `session-agent-detail` iter-1 (`deriveSubAgents`, `deriveSubAgentStatus`, `extractFilesFromSpans`, `aggregateFilesTouched`, `deriveTitle` all in `src/replay/selectors/`). Overview *composes* those selectors instead of forking topology — Q-DEV-2 closed correctly. AgentDetail and Overview produce identical sub-agent rows for the same session by construction, satisfying AC11's cross-page-consistency contract.

`ARCHITECTURE.md` does **not** need an update for iter-1: no new IPC, no new store slice, no new top-level dependency. Pass-A's "Architecture Proposal: NONE" stance held end-to-end — that's honest reporting.

**Architectural nit** (non-blocking): `Overview.tsx` re-fetches the full span list on every `onSessionUpdated` (`getSessionSpans(selectedId)` from scratch). On a 9120-span session this is acceptable today (push debouncer 250 ms ⇒ ≤4 fetches/sec, each <30 ms tail re-parse) but iter-2 should consider a delta-fetch IPC or letting `onSessionUpdated` carry the new spans inline. Tracked implicitly under Q-PERF-1's broader perf pass.

## Test quality assessment

90 vitest cases + 6 Playwright e2e specs. **Honest tests**, not coverage padding:

- `deriveOverviewModel.test.ts` (10) — pins state thresholds + tool-pick strategy + freshness math against real `Span` shapes; not snapshot fluff.
- `springs.test.ts` (6) — pins all 4 spring constants AND the 0.7–0.9 damping-ratio band. If Dev later tweaks a constant outside the band, this fails loudly.
- `OverviewKeyboard.test.ts` (10) — exhaustive on the cascade tree (modal → overlay → blur), Enter/Space focus+open-state gating, `r`/`f` only-when-overlay-open. The pure helper is exactly the right testable unit.
- `IslandEdge.test.tsx` (6) — asserts the 60% vertical-run path geometry, dot suppression, AC14 stable edge id.
- `tests/e2e/agent-overview-island.spec.ts` (6) — covers ⌘3 routing, cluster render, empty state, reduced-motion dot suppression, overflow-pill threshold, Esc closes overlay.

**Honest gaps acknowledged**: NOT_EXERCISED for AC29 60-fps trace and AC30 memory ceiling, plus the Solo-state real-shell baseline gap because the live corpus had no Solo sessions ≥5k spans. Correctly logged for the perf-pass follow-up — not silently elided.

The Pass-A placeholder preserved as a zero-size `aria-hidden` marker (`Overview.tsx:99-106`) so Pass-A unit tests still pass is *engineering hygiene*, not a smell. Will be retired once QA confirms no selector still depends on it (Pass C limitation #5).

## Non-blocking nits

1. `'#0A84FF'` literal hex repeated 4× in `AgentIsland.tsx`. Hoist.
2. `IslandExpandedOverlay`'s `closeBtnRef.focus()` has no paired `previousFocusRef` to restore focus on close — likely contributes to Bug-3 surface.
3. AC22's exit spring documented but Framer Motion's `<AnimatePresence>` shares one `transition` between enter and exit (Pass-B Decision #3 acknowledged). Pass C may split via `MotionConfig`.
4. `Overview.tsx` re-fetches full span list on every `onSessionUpdated`. Fine today; consider delta-fetch later.
5. Solo-state real-shell visual baseline missing because no small-session in live corpus. Capture once a session ≤5 spans naturally lands, or seed one for QA.
6. `Open in Replay →` button in `IslandExpandedOverlay` accepts `onOpenInReplay` but `AgentIsland` doesn't pass one — wire via `useReplayStore.enterReplay` + `setCenterMode('replay')`.
7. Expanded overlay's FILES TOUCHED + RECENT SPANS lists from Designer §9 are deferred (Pass C limitation #1) — hoist `FilesTouchedPanel` row out of `AgentDetail` for reuse.

## Recommendations for follow-up (PM intake for iter-2)

1. **Iter-2 bundle**: Bug-2 (Many edges) + Bug-3 (Esc cascade / focus restore) + Bug-1 (⌘3 reliability) + perf trace + nit cleanup.
2. **AC29/AC30 instrumented perf trace**: Chromium Performance trace on a 5,000-span fixture during a 10-second live-update window; pin a memory baseline.
3. **`Open in Replay →` wiring** for the expanded overlay.
4. **Q-PERF-1 swimlane perf pass** is tracked separately as `swimlane-perf-pass` per `OPEN-QUESTIONS.md` — not this feature, but the user's original complaint should not be lost.

---

## Reviewer recommendation to Lead

**Commit + ship + write Obsidian digest.** Spawn iter-2 ticket bundling Bug-1/2/3 + perf trace + the 7 nits.

The hero — the Agent Island morphing across topologies under real Claude Code data — works. None of the gaps break the v0.4.2 hero demo path. The user has been waiting since their dogfood-of-v0.4.1 complaint; shipping today is correct.
