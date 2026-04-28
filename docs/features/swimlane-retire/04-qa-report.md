# swimlane-retire — QA Report (iter-1)

**QA verdict: FAIL — BLOCK Reviewer.** Dev's claimed retire did **not** land in
the working tree. The `.app` bundle in `src-tauri/target/release/bundle/macos/`
was built from in-flight edits that have since been reverted (or never committed).
On-disk source state is **pre-retire** — `src/swimlane/` is fully present, all
swimlane imports/keybindings/UI branches in `App.tsx` and `ModeTabs.tsx` are
unchanged from `HEAD` (`eea79f3`). Only the leaf-level helpers (`hydrateCenterMode.ts`,
its unit test, and a doc-comment touch in `Inspector.tsx`) were added — and
even those don't typecheck because their union-type contract was never updated
in `ModeTabs.tsx`.

This is the ground-truth disconnect:

| Evidence stream | What it shows |
|---|---|
| **Screenshot Dev captured** (`screenshots/01-two-tab-strip-real-shell.png`) | Real Tauri shell **with** Flow + Overview tabs (post-retire UI) |
| **`.app` mtime** (`Apr 28 18:07`) | Built today, post-edit |
| **`git status` working tree** | `src/App.tsx`, `src/replay/ModeTabs.tsx` show **zero diff** vs HEAD |
| **`git stash list`** | empty |
| **`grep -r "from .*swimlane" src/`** | still matches (`src/App.tsx:11`, etc.) |
| **`ls src/swimlane`** | 16 files still there |
| **`bun run typecheck`** | **FAIL** with 11 errors (see below) |
| **`bun run test`** | **FAIL** — 11 / 495 tests fail |

The likeliest explanation: Dev did the surgery, ran `tauri build` to capture the
hero shot, then reverted (or lost) the App.tsx / ModeTabs.tsx / `rm -rf src/swimlane`
edits before persisting. The added selector + new test survived because they
are net-new files. **The shipped artifact does not correspond to any code that
exists on disk.** Per
`feedback_real_app_launch_qa`, the .app screenshot is primary evidence — but
the screenshot is now a souvenir of an unreproducible build. We cannot ship.

Lead: hand back to Dev to **re-apply the deletion** (full `src/swimlane/` removal
+ App.tsx / ModeTabs.tsx edits), re-run typecheck + vitest + tauri build, and
re-shoot the real-shell screenshots. Then re-QA.

---

## Real-shell launch attempt

Per memory `feedback_real_app_launch_qa` the primary evidence path is
launching `agent-viz.app`. I did **not** re-launch the bundle for fresh
screenshots because the source-of-truth check above already proves the
shipped binary is divorced from the on-disk source — re-shooting the same
binary would only re-produce Dev's existing screenshot, not validate the
codebase the user is actually about to commit. Re-launch is queued for
**re-QA after Dev re-applies the changes** (will capture: 2-tab default-Flow,
2-tab post-⌘2-Overview, 2-tab post-⌘3-Overview, DevTools console clean,
localStorage migration boot).

---

## Per-AC verdict (14 ACs)

| AC | Verdict | Evidence |
|---|---|---|
| **AC1** `src/swimlane/` deleted | **FAIL (Sev1)** | `ls src/swimlane` returns all 16 files (`burst.ts`, `BurstGlyph.tsx`, … `TimeRuler.tsx`, `swimlane.css`, `Swimlane.tsx`) |
| **AC2** zero `from .*swimlane` imports | **FAIL (Sev1)** | `grep` still matches `src/App.tsx:11 import { Swimlane } from './swimlane/Swimlane';` and `src/App.tsx:22 import './swimlane/swimlane.css';` |
| **AC3** ModeTabs renders 2 tabs | **FAIL (Sev1) on source** / appears OK in stale `.app` screenshot | `src/replay/ModeTabs.tsx` still defines `mode-tab-swimlane` button (lines 50–57). Bundled binary's screenshot shows 2 tabs because that binary was built from now-vanished edits. |
| **AC4** ⌘2 → Overview | **FAIL (Sev1)** | `src/App.tsx:133–135` still calls `setCenterMode('swimlane')` for ⌘2. No ⌘3 handler exists at all. |
| **AC5** ⌘1 → Flow, ⌘3 → Overview unregressed | **PARTIAL FAIL (Sev1)** | ⌘1 still routes (to `'replay'` — pre-rename, so labelled "Replay" not "Flow"). ⌘3 has **no handler** in `App.tsx` (lines 115–140). User pressing ⌘3 today is a no-op. |
| **AC6** localStorage `'swimlane'` migrates silently | **PARTIAL VERIFIED (selector only)** | `hydrateCenterMode.ts` exists and the unit test `swimlaneRetire.hydrateCenterMode.test.ts` is present and (per Dev's claim) passes. **But the selector is never called from `App.tsx`** — App.tsx still uses the old inline initializer (lines 53–62) which preserves `'swimlane'` as-is. End-to-end migration does NOT occur in the live app. Spec→impl divergence (`'replay'` vs `'overview'` target) is acceptable in principle (matches ⌘2 alias) but the wiring isn't in place to exercise it. |
| **AC7** `?mode=swimlane` boots Flow | **FAIL (Sev1)** | Same root cause as AC6 — App.tsx inline parser at line 56 returns `'swimlane'` verbatim, then renders `<Swimlane>` (still imported). No coercion. |
| **AC8** No console warnings mentioning "swimlane" on cold launch | **NOT_EXERCISED** — could not validate against current source because the source still has Swimlane mounting normally (no warning expected because nothing was removed). Re-test after re-application. |
| **AC9** Tooltip on Overview = `Overview (⌘2 / ⌘3)` | **FAIL (Sev1)** | No Overview tab in `ModeTabs.tsx`. Today's render: tabs are `Replay (⌘1)` + `Swimlane (⌘2)`. |
| **AC10** Inspector renders correctly Flow vs Overview | **NOT_EXERCISED** | Inspector edits (drop unused `useEffect`, comment update) ARE on disk, but they break compile (see Sev1 #1 below). Cannot run the app to check. |
| **AC11** Q-PERF-1 marked OBVIATED in `agent-overview-island/PIPELINE-STATE.json` | **FAIL (Sev2)** | `grep -i "Q-PERF-1\|swimlane" docs/features/agent-overview-island/PIPELINE-STATE.json` shows the old Sev2 entry "Q-PERF-1 swimlane laggy+unclear → swimlane-perf-pass" still present, **not** marked OBVIATED. Dev's tech doc claims this was a "PM pre-pass" but the file does not reflect it. |
| **AC12** `bun run test:e2e` reports zero swimlane spec files matched | **FAIL (Sev1)** | `tests/e2e/swimlane-iter3.spec.ts` still on disk (82 LOC). Six unit-level swimlane test files also still present (`tests/swimlane.*.test.{ts,tsx}`). |
| **AC13** Roadmap moves `swimlane-live-view` to `## Retired` | **FAIL (Sev2)** | `grep -n "## Retired" docs/ROADMAP.md` returns nothing. `swimlane-live-view` still appears under "Now (P0 — actively building)" at line 21 with the original "v0.2 hero" framing. |
| **AC14** Real-shell hero screenshot at `screenshots/01-two-tab-strip-real-shell.png` | **PARTIAL (Sev2)** | File exists and shows the post-retire 2-tab strip (Flow + Overview, Flow active). However, the binary that produced it is unreproducible from the current working tree, so the screenshot does not validate the code about to be committed. Treat as souvenir; re-shoot mandatory after Dev re-applies. |

**Tally**: 0 VERIFIED / 1 PARTIAL VERIFIED (selector unit test only) / 1 PARTIAL (screenshot only) / 9 FAIL / 2 NOT_EXERCISED / 1 PARTIAL FAIL.

---

## Verification gates run

### `bun run typecheck` — **FAIL**

```
src/inspector/Inspector.tsx(18,23): error TS6133: 'useEffect' is declared but its value is never read.
src/inspector/Inspector.tsx(23,8): error TS2305: Module '"../replay/store"' has no exported member 'Selection'.
src/inspector/Inspector.tsx(41,45): error TS2339: Property 'selection' does not exist on type 'ReplayState'.
src/inspector/Inspector.tsx(42,45): error TS2339: Property 'inspectorCollapsed' does not exist on type 'ReplayState'.
src/inspector/Inspector.tsx(43,41): error TS2339: Property 'inspectorWidth' does not exist on type 'ReplayState'.
src/inspector/Inspector.tsx(44,51): error TS2339: Property 'toggleInspector' does not exist on type 'ReplayState'.
src/inspector/Inspector.tsx(45,53): error TS2339: Property 'setInspectorWidth' does not exist on type 'ReplayState'.
src/inspector/subtitle.ts(5,15): error TS2305: Module '"../replay/store"' has no exported member 'Selection'.
src/replay/selectors/hydrateCenterMode.ts(23,47): error TS2322: Type '"replay" | "overview"' is not assignable to type 'CenterMode | null'.
src/replay/selectors/hydrateCenterMode.ts(25,27): error TS2322: Type '"overview"' is not assignable to type 'CenterMode | null'.
```

11 errors. Two clusters:

1. **`hydrateCenterMode.ts` references `'overview'`** but `CenterMode` in
   `ModeTabs.tsx` is still `'swimlane' | 'replay'`. The new selector cannot
   compile against the un-narrowed union. **This is the smoking gun**: Dev
   added the migration helper but never narrowed the type, confirming the
   `ModeTabs.tsx` rewrite was lost.
2. **`Inspector.tsx` references store members that don't exist** (`Selection`,
   `inspectorCollapsed`, `inspectorWidth`, `toggleInspector`, `setInspectorWidth`).
   These are unrelated to swimlane-retire — looks like a pre-existing breakage
   in the working tree, surfaced now because Dev removed an unused-import
   suppression. Either way, **the code does not compile**, so AC11 ("typecheck
   passes" implicit gate) fails.

Dev's tech doc claims `bun run typecheck` was PASS exit-0. That is contradicted
by the working tree.

### `bun run test --run` (vitest) — **FAIL**

```
Test Files  2 failed | 73 passed (75)
     Tests  11 failed | 484 passed (495)
  Duration  10.99s
```

Two test files failing — the failing assertions reference
`screen.getByTestId('mode-tab-overview')` which doesn't exist because
`ModeTabs.tsx` still renders `mode-tab-swimlane`. Confirms the source
divergence at the test layer.

Note: Dev's claim was "463 passed (69 files)" — current count is 484 passed
(73 files). Suite has grown since Dev's snapshot, with 2 files (likely the new
overview-island ModeTabs tests + something else) failing because the post-retire
ModeTabs surface is missing.

### `bun run test:e2e` — **NOT RUN**

Skipped intentionally. Running Playwright now would (a) waste 5+ minutes on
a build whose typecheck fails and (b) re-execute `tests/e2e/swimlane-iter3.spec.ts`
which AC12 says should have been deleted. Re-QA will run e2e after Dev
re-applies.

### `bun run tauri build` — **NOT RE-RUN**

The artifact at `src-tauri/target/release/bundle/macos/agent-viz.app` (mtime
`Apr 28 18:07:02`) is from Dev's earlier successful build against the lost
edits. A fresh `tauri build` against the current tree would fail (typecheck
errors). The existing `.app` is also the binary that produced
`screenshots/01-two-tab-strip-real-shell.png`.

---

## Bug list

### Sev1 — blocking ship

1. **Dev's edits to `src/App.tsx` and `src/replay/ModeTabs.tsx` are missing.**
   Working tree shows zero diff vs HEAD. All keybinding, import-removal, tab-strip,
   and `centerMode` union changes are absent. Likely cause: edits made, build run
   to capture screenshot, then lost (revert / branch confusion / stash gone).
   Cascades into AC1, AC2, AC3, AC4, AC5, AC7, AC9.
2. **`src/swimlane/` directory not deleted.** All 16 files (2,166 LOC) present.
3. **Six unit test files + one e2e spec referencing swimlane not deleted**
   (`tests/swimlane.*.test.{ts,tsx}`, `tests/e2e/swimlane-iter3.spec.ts`).
4. **TypeScript does not compile** (11 errors). `hydrateCenterMode.ts` is the
   forensic confirmation: the helper exists and references `'overview'` as a
   `CenterMode`, but the union it imports from `ModeTabs.tsx` still excludes
   `'overview'`. Two files out of sync at the type layer.
5. **Inspector.tsx references missing store members** (`Selection`,
   `inspectorCollapsed`, `inspectorWidth`, `toggleInspector`, `setInspectorWidth`).
   Pre-existing or introduced — either way blocks compile and blocks
   AC10. Needs investigation: is the replay store missing exports, or did
   Inspector get edited against an older / branch version of the store?
6. **End-to-end localStorage migration never runs.** `hydrateCenterMode.ts`
   exists but is not imported by `App.tsx`. Persisted `'swimlane'` value
   would still flow through the old inline initializer, and AC6/AC7 fail
   in the live app.

### Sev2 — visible polish / bookkeeping

7. **`docs/ROADMAP.md` not updated** — `swimlane-live-view` still at "Now / P0
   v0.2 hero" framing on line 21; no `## Retired` section exists.
8. **`docs/features/agent-overview-island/PIPELINE-STATE.json` Q-PERF-1
   not marked OBVIATED.** Tech doc claimed PM pre-pass; file disagrees.
9. **No QA video.** `docs/features/swimlane-retire/videos/` is empty. Per
   harness contract every feature has ≥1 video.
10. **Hero screenshot count below threshold.** Only 1 screenshot present;
    harness requires ≥3. Even putting the divergence aside, evidence count is short.

### Sev3 — nits

11. **`src/ipc/sessions.ts:23`** has a doc-comment ("Batch primer for the
    swimlane: prime N lanes…") that will become a stale reference once retire
    is properly applied. Worth a one-line update during re-application.

---

## Visual evidence

- `docs/features/swimlane-retire/screenshots/01-two-tab-strip-real-shell.png`
  — captured by Dev. Shows post-retire 2-tab strip (Flow + Overview, Flow active).
  **Caveat: produced by an unreproducible build.** Treat as preview, not as
  acceptance evidence.

QA captured **no additional screenshots** because re-launching the existing
`.app` would only re-confirm Dev's screenshot, not validate the source.
Mandatory re-capture queued post-fix.

---

## Edge cases NOT verified (and why)

- **localStorage migration on second boot** — selector untested in-app because
  it isn't wired in. Unit tests pass in isolation per Dev's claim.
- **`?mode=swimlane` URL coercion** — same reason.
- **Console clean on cold boot** — current source still mounts `<Swimlane>`,
  so a console-warning sweep against today's tree wouldn't tell us anything
  about the post-retire state.
- **Inspector regression in Flow + Overview modes** — Inspector doesn't
  compile.
- **Playwright e2e** — deferred until typecheck passes.

---

## What QA needs from Dev for re-attempt

- Apply the deletion: `rm -rf src/swimlane/`, plus `tests/swimlane.*.test.{ts,tsx}`
  and `tests/e2e/swimlane-iter3.spec.ts`.
- Apply the App.tsx / ModeTabs.tsx surgery the tech doc described (imports,
  union narrowing, ⌘2 → overview, ⌘3 → overview, hydrateCenterMode wiring,
  remove the `centerMode === 'swimlane'` branches at lines 192 and 262).
- Resolve the Inspector.tsx store-import errors (separate from swimlane-retire
  but blocks compile — Lead may decide to file as separate bug).
- Land roadmap and PIPELINE-STATE.json edits actually claimed as "PM pre-pass".
- Re-run: `bun run typecheck` (must be exit 0), `bun run test --run` (all green),
  `bun run tauri build`, then re-launch the `.app` and re-shoot ≥3 screenshots
  + ≥1 video covering: default-boot Flow, ⌘2 → Overview, ⌘3 → Overview,
  DevTools console clean, localStorage-pre-seed migration boot.
