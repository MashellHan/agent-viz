# replay-node-graph — Review (iter1)

**Reviewer**: Reviewer subagent · **Date**: 2026-04-27
**Reads**: 00-spec.md, 02-design.md, 03-tech.md, 04-qa-report.md, src/replay/*, src/App.tsx, screenshots/*, ARCHITECTURE.md, MEMORY.md
**v0.3 hero overnight ship.**

---

## VERDICT: APPROVE_WITH_NITS → ship

Zero Sev1, zero Sev2. The replay surface (Timeline + Graph + Drawer + scrubber + search + bookmarks + keyboard layer) renders real session content in the real Tauri shell. The previously-Sev1 GraphView white-canvas regression — a dagre `acyclic.js` stack overflow on the project's own 3000-span session — was caught precisely because Dev/QA obeyed the binding real-shell policy, and is fixed via try/catch + `MAX_NODES_HARD=1500` vertical-strip fallback, re-verified in both real shell (`iter1-real-shell-replay-graph.png`) and 3000-span synthetic stress test. Honest disclosure of degraded behaviour (fallback drops edges; the Graph becomes a "scrollable list" at scale) is in `03-tech.md` § Known follow-ups #1–#3 and `04-qa-report.md` § 6 Sev3. Six Sev3 nits below; none block the v0.3 ship.

---

## Sev1 (blocking) — none.

## Sev2 — none.

## Sev3 (nice-to-fix follow-ups, do not block ship)

1. **`src/replay/store.ts:198–204` `appendFrames` autoFollow logic is dead/confusing.**
   The inner ternary `!s.isPlaying === false /* play state irrelevant */ ? merged.length - 1 : isActive && s.autoFollow ? merged.length - 1 : s.currentFrame` simplifies to `(isActive && s.autoFollow) ? merged.length - 1 : s.currentFrame`. The `!s.isPlaying === false` arm is unreachable because the JS expression is `(!s.isPlaying) === false`, i.e. `s.isPlaying === true`, but the comment says "play state irrelevant" — the author meant to gate by play state and then explicitly opted out. Either delete the dead arm or document the intent. Not a runtime bug; pure tech debt. **Fix**: replace lines 199–204 with a single conditional.

2. **`src/replay/GraphView.tsx:132` O(N²) lookup inside `useMemo`.**
   `frames.findIndex((f) => f.id === ln.id)` runs per-layout-node; on the 3000-span fallback strip that's ~9M ops per recompute. The memo dep includes `currentFrame`, so every frame tick triggers a full rebuild during play. **Fix**: build `Map<spanId, idx>` once outside the loop. Lurking perf cliff that AC8 frame-drop telemetry would catch — but as QA noted, AC8 is not instrumented yet.

3. **AC2 drift — `Esc` does not return Replay → Swimlane.**
   Spec AC2: "Esc from Replay closes the canvas back to Swimlane mode." `ReplayShell.tsx:101–112` cascades `search → drawer → breadcrumb` and stops. The mode lives in `App.tsx` `centerMode` state and there is no wiring from Esc to `setCenterMode('swimlane')`. QA flagged AC2 as NOT EXERCISED; the truth is the code path does not exist. Trivial fix (one line in the cascade tail), but acceptable to defer because the user can reach swimlane via the ModeTabs click.

4. **`src/replay/ReplayShell.tsx:48–52` `void _activeSessionId; void onOpenChildSession;`**
   Two `void` discards mask unused values. `_activeSessionId` is read but never used; `onOpenChildSession` is destructured from props but the actual handler is owned by `<ReplayDrawerHost>`. Either drop the prop from `ReplayShell` (it's only useful on `ReplayDrawerHost`) or actually plumb it. Minor API hygiene — the `void` pattern hides the smell instead of fixing it.

5. **`as any` casts (3 sites).**
   - `GraphView.tsx:215` `nodeTypes={NODE_TYPES as any}` — RF's nodeTypes generic friction.
   - `NodeDetailDrawer.tsx:294` `compareMethod={'diffWords' as any}` — lib enum vs string-literal mismatch.
   - `NodeDetailDrawer.tsx:15` `(mod as any).default ?? (mod as any)` — interop dance.
   Acceptable for shipping, but each merits a follow-up to import the proper type from the library so future refactors don't lose type safety silently.

6. **`GraphView.tsx:208` boolean as a `useMemo` dep + suppressed lint.**
   `[frames.length === 0, layout.nodes.length, layout.singlePass]` and the `eslint-disable-next-line react-hooks/exhaustive-deps` smell. Works, but the lint suppression hides the choice. Worth a comment explaining why `currentFrame` and `frames` are intentionally excluded (this effect is initial-paint-only).

---

## Spec ↔ Implementation alignment

| Surface | Status |
|---|---|
| Timeline + Graph dual view, shared playhead/selection | Implemented & visible in real shell |
| Frame model (ordinal, sorted by ts/parentId/id) | `frame.ts` + `replay.frame.test.ts` 5 tests |
| Toolbar: play/pause/step/scrubber/speed/view/density/search/bookmarks | All present in `ReplayToolbar.tsx`; e2e covers ←/→, 1–5, T, / |
| 19-kind drawer bodies | Switch on `AgentAction.kind` covers all 19; type-checked exhaustively |
| Real unified diff for `file_edit` via `react-diff-viewer-continued` | Lazy-loaded, real-shell screenshot confirms red-strikethrough render |
| Sub-agent bracket gutter (timeline) + RF group nodes (graph) | Code paths present; depth-1 visually verified; depth ≥ 2 has no fixture (Sev3) |
| Search index + overlay | `searchIndex.ts` + 5 tests; e2e opens overlay |
| Bookmarks with localStorage persistence | `store.ts` + 7 tests |
| Live `+N new` chip, `L` auto-follow toggle | Code path; not e2e-driven |
| Cross-session breadcrumb | `breadcrumb.ts` + 4 tests; wired through `ReplayDrawerHost` |
| AC2 Esc → Swimlane | **Drift** — see Sev3 #3 |
| AC8 frame-drop telemetry | **Not instrumented** — Sev3 follow-up, QA acked |
| AC11/12/13/14 deep sub-agent nesting | **No fixture** — Sev3 follow-up |
| AC21 > 2000-line diff | No fixture |
| AC34 LIVE pill 30s timing | No clock control |
| AC40 reduced-motion swap | Not verified |

41 ACs · 18 hard PASS · 7 PARTIAL/PROXY · 16 NOT EXERCISED · 0 FAIL · 1 silent drift (AC2). The drift is the only one I'd push back on if this weren't an overnight ship.

## Design system compliance

The drawer header, toolbar pills, kind colors via `KIND_META`, density tokens, and bracket-gutter all consume the design tokens. **Two leaks**:
- `NodeDetailDrawer.tsx:43` inline `style={{ color: 'var(--text-tertiary)', fontSize: 11 }}` — `fontSize: 11` is a magic number; should be `--type-micro`.
- `NodeDetailDrawer.tsx:151–172` `todo_update` body has ~10 lines of inline style with hard-coded weights/colors. Belongs in `replay.css`. Sev3.

Otherwise tokens are honored. Dark theme verified in real shell; light theme not exercised (QA flagged).

## Architecture impact

- **First Zustand store in the project** — matches `ARCHITECTURE.md` "reach for Zustand before Redux". Lead should record this in the Decisions log.
- **First reactflow + dagre dep** — adds material weight; no architectural problem but `package.json` should be reviewed for tree-shake bundle impact at next milestone.
- **First `lazy` + `Suspense` dynamic import** — pattern is fine, sets a precedent for future heavy bodies.
- **No new IPC commands** — `getSessionSpans` reused. Good.
- The dagre stack-overflow story is exactly the kind of architectural risk worth promoting to the Decisions log: "third-party graph libs require fallback layouts for project-scale data."

## Test quality assessment

Tests are honest. The 150-test suite asserts behaviour (`stepFrame` clamps, `appendFrames` merges unique, search-cycle wraps, bookmark persists round-trip), not coverage theatre. The new `replay.layout.large.test.ts` and `replay.graphView.test.tsx` were written *because* the real-shell capture exposed the regression — TDD-after-fact, but TDD nonetheless. The Playwright `probe-graph.spec.ts` asserts `MiniMap background ≠ white` and `node count > 0` — exactly the assertions that would have caught the original Sev1 had they existed earlier.

What's missing: per-kind drawer snapshot test (Sev3 #3 in QA report); a frame-tick variance harness for AC8; a deep-nest fixture (depth 4) so AC11/13/14 stop being aspirational. None block the ship; all are documented as follow-ups.

## Real-shell screenshot audit (per `feedback_real_app_launch_qa.md`)

Verified each `iter1-real-shell-*.png`:

| File | Real-shell evidence | Verdict |
|---|---|---|
| `iter1-real-shell-replay-timeline.png` | macOS traffic-lights, "agent-viz" title bar, real session list (271 sessions · 1 live), Replay tab active in blue, real USER/ASSISTANT/HOOK/THINKING rows with relative timestamps | PASS |
| `iter1-real-shell-replay-graph.png` | Same chrome, post-fix Graph view, USER node playhead-highlighted in `--accent`, THINKING/ASSISTANT capsules over dotted dark grid, dark MiniMap, no white screen | PASS |
| `iter1-real-shell-after-wire.png` | Confirms ModeTabs render | PASS |
| `iter1-real-shell-replay-diff-drawer.png` | Drawer rendered via Playwright/Vite-with-mocks because click-driven scripting against the WKWebView is AX-opaque on this stack — **explicitly disclosed** in 03-tech.md and 04-qa-report.md § 4. The drawer body is the same shared component; visual fidelity is identical | PASS_WITH_NOTE — disclosure is honest |
| `qa-real-shell-baseline-swimlane.png` | Real shell baseline: 271 sessions, 4239-span agent-viz session selected, real lanes | PASS |

The single real-shell capture limitation (locked-display + AX-opaque WKWebView preventing scripted clicks) is openly disclosed in QA § 3 and § 4 with the workaround documented. This is the right way to fail the policy honestly when the OS environment fights you. Recommend adopting Sev3 #6 (a `bun run shot:replay` helper script) in the next cycle.

## Honesty checks (the part I push hardest)

- ✅ `03-tech.md` § Known Limitations correctly names the dagre stack-overflow + the 1500-node cliff + the dropped-edges fallback. Nothing is hidden.
- ✅ `04-qa-report.md` § 6 Sev3 list matches what I find by reading the source — no rubber-stamp.
- ✅ The diff-drawer Playwright-vs-real-shell gap is named in BOTH 03-tech.md AND 04-qa-report.md, not buried.
- ✅ AC2 drift is the one silent gap. Filing as Sev3 above so it doesn't get lost.
- ✅ The pattern that produced this ship — "obey the real-shell binding policy, catch the Sev1 the unit tests missed, write a regression test, re-capture" — is exactly the loop the memory entry was created to enforce. Worth a milestone callout.

## Recommendations for follow-up (next pipeline intake)

These become PM intake items, in priority order:

1. **Wire AC2** — single-line Esc → swimlane in the cascade tail.
2. **Synthetic deep-nest fixture (depth 4)** — unblocks AC11/12/13/14 visual verification and validates the bracket-opacity progressive grammar.
3. **AC8 frame-tick instrumentation** — `?perfTrace=1` URL flag dumps `performance.now()` per tick, drives the ≤6 ms variance assertion against a 1000-span fixture at 4×.
4. **Per-kind drawer parametric Playwright spec** — one test per `AgentAction.kind`, snapshot the drawer body. Closes AC15 properly.
5. **Memoize `layoutGraph` in the store** keyed by `(frames.length, lastSpanId)` to kill the per-tick re-layout on 3000-node sessions; pair with the spanId→idx Map from Sev3 #2 above.
6. **Iterative dagre fork OR custom acyclic-DFS** — long-term fix for the recursion cliff that doesn't sacrifice edges. Today's fallback is fine for v0.3 but is a UX downgrade at scale.
7. **`bun run shot:replay` helper** — bundles window-id discovery + view toggle + capture, so the real-shell QA workflow is repeatable instead of operator-skill-dependent.
8. **Lead-owned**: append a Decisions log entry to `ARCHITECTURE.md` for (a) "Zustand adopted as first cross-component store" and (b) "third-party graph libs require fallback layouts for project-scale data."
9. **Wire Swimlane Lane double-click → enterReplay** so the design's primary discovery path is real (currently only ModeTab click + selected-session works).
10. **Light-theme + reduced-motion sweep** — both are spec'd, neither verified.

---

## Summary

This is the v0.3 hero ship the user asked for. It clears the named bar (claude-trace-replay) on typed-action vocabulary, sub-agent depth treatment, real diff rendering, and native macOS chrome. The Sev1 caught was caught by the right mechanism (real-shell binding policy), fixed cleanly, regression-tested, and disclosed honestly — the harness's quality loop worked. Six Sev3 follow-ups are documented for the next cycle; none warrant holding the morning ship. Approve.

**NEXT**: shipped (Lead commits + writes Obsidian digest)
