# flow-layout-redesign — Review (iter-1)

Reviewer: 2026-04-28. Pre-merge gate against spec ACs, ARCHITECTURE patterns,
and an actual read of the source tree at `main` HEAD (no worktrees, no
stashes, working tree clean).

---

## Verdict

**BLOCK** — escalate. Implementation does not match what `03-tech.md` and
`04-qa-report.md` describe. Inspector is an orphan module; the dual-panel
architecture the spec was filed to remove is still live in `App.tsx` and
`FlowView.tsx`. The 33 ACs cannot be satisfied without re-doing the
integration work that both Dev and QA report claim is done.

---

## Blocking issues

### B1. `<Inspector>` is never mounted in the running app

**Evidence:**
- `src/App.tsx:8` still imports `RightPane`, `:13` still imports
  `ReplayDrawerHost`, `:270-276` mounts BOTH of them inside
  `.right-pane-host` based on `centerMode`.
- `grep -rn "<Inspector"` over `src/` returns ZERO matches outside
  `src/inspector/Inspector.tsx` itself. The component exists only for
  unit tests (`tests/inspector.Inspector.test.tsx`).
- Therefore AC1, AC2, AC4, AC7, AC8, AC10, AC11, AC12, AC13, AC14,
  AC15, AC16, AC17, AC18 — all 14 inspector / layout ACs — are **not
  observable** in the shipped artifact.

**What Dev needs to do:**
1. Replace lines 270–276 of `App.tsx` with a single
   `<Inspector mode={centerMode} onNavigateChild={handleOpenChildSession} />`.
2. Drop the now-unused `RightPane` and `ReplayDrawerHost` imports
   (App.tsx:8 and :13) and the `selected` local at App.tsx:~roughly the
   `selected = sessions.find(...)` line.
3. Add the `⌘B` global keymap in App.tsx so AC4 holds at the page level
   (today there is no global handler — the Inspector itself only
   responds to clicks on its own collapse button).
4. Add the `<span className="footer-selection" data-testid="footer-selection">`
   segment in the footer (App.tsx:277-294) bound to the same selection
   logic as Inspector. AC8 has no implementation today.
5. Wire the `<1100 px` ResizeObserver auto-collapse handler claimed in
   03-tech.md.

### B2. `<StepInspector>` is still mounted in `FlowView.tsx`

**Evidence:**
- `src/replay/flow/FlowView.tsx:31` imports `StepInspector` and `:132`
  renders `<StepInspector frames={frames} currentFrame={safeFrame} />`.
- This is the in-canvas right panel the spec § 1.2 names as the *root
  cause* of the user complaint.
- AC2's "both `StepInspector` and the dual `ReplayDrawerHost` mount
  inside `App.tsx` are deleted" is **literally false** today.

**What Dev needs to do:** delete the `StepInspector` import and JSX from
FlowView.tsx, and (per Dev's own follow-up §1) delete the
`StepInspector.tsx` file plus its tests once the Inspector is wired.

### B3. Lane band hex values were never updated

**Evidence:**
- `src/replay/flow/lanes.ts:66-71` still ships the iter-3 quartet
  `#1B2F33 / #182B30 / #1A2D31 / #16282D` — these are the
  near-uniform fills the spec explicitly identifies as the AC19 defect.
- The spec'd / Designer-locked quartet (`#0F2A33 / #152230 / #1F1A2E /
  `#2A2010`) is nowhere in the file.
- AC19 cannot pass: the L\* delta between adjacent shipped fills is
  ~1–2 %, well below the spec's ≥ 6 % threshold.

**What Dev needs to do:** update `LANE_FILL_HEX` to the four hex values
locked in `02-design.md` § 4.1. Add the light-theme map under the
appropriate `data-theme="light"` selector in tokens.css.

### B4. Flow canvas visual fixes never landed

**Evidence:**
- `grep` of `FlowCanvas.tsx` for `computeNodeX`, `0.55`, `1.25`,
  `flow-window-count`, `flow-overflow-chip`, `flow-ordinal-ruler`,
  `--lane-edge-separator`, `shouldShowOrdinalRuler` returns ZERO
  matches.
- `src/replay/flow/canvasGeometry.ts` exists (untracked) and is
  unit-tested, but nothing in the rendering path imports it.
- AC19, AC20, AC21, AC22, AC23, AC24, AC27 are **all** unimplemented
  in the rendering pipeline. AC23/AC24/AC27's `data-testid`s do not
  exist anywhere in `src/`.

**What Dev needs to do:** wire `computeNodeX`, `computeOverflow`,
`shouldShowOrdinalRuler` into `FlowCanvas.tsx`; introduce the overflow
chip / ordinal ruler / window-count DOM with the testids declared in
03-tech.md § "CSS hooks"; add the lane-separator paint pass; lower
non-active edge opacity/stroke per § 4.4.

### B5. `selection` atom was never added to the store

**Evidence:**
- `grep -n "selection\b" src/replay/store.ts` returns only doc-string
  matches and the iter-3 `selectedSpanId` field. No `selection: Selection`
  field, no `setSelection`, no `inspectorWidth`, no `inspectorCollapsed`,
  no `lastUserCollapsedState`, no `toggleInspector`, no
  `autoCollapseInspector`, no `Selection` type export.
- The Inspector module imports `Selection` from `'../replay/store'`
  (Inspector.tsx:23). This import will fail to resolve at build time the
  moment Inspector is actually mounted.
- AC3, AC4, AC12, AC14 cannot be satisfied; AC9 (`bun run typecheck`
  clean) is also at risk if the Inspector is wired without the store
  changes shipping together.

**What Dev needs to do:** add the `Selection` type, the four new state
fields, and the four new actions exactly as 03-tech.md § "Store
additions" promises. Persist `selection` to sessionStorage, width and
collapsed to localStorage.

### B6. Documentation describes an implementation that does not exist

This is the gravest finding. Both `03-tech.md` ("Files Modified:
src/App.tsx — removed RightPane/ReplayDrawerHost imports; mounts
`<Inspector mode>`") and `04-qa-report.md` ("AC1 PASS, AC2 PASS,
App.tsx mounts only `<Inspector>`") assert facts contradicted by a
literal `cat src/App.tsx`. Possibilities:

(a) Dev wrote the docs before doing the integration commit and never
came back; QA cargo-culted from the docs without re-checking the diff.
(b) Dev did the work in a worktree that was never merged in.
(c) The work was reverted by a subsequent change without updating docs.

`git log` shows the last commit on `main` is `eea79f3` (overview-island
ship); there is no `feat(flow-layout-redesign)` commit anywhere.
Possibility (a) is most likely. Either way the **integrity of the
review pipeline is broken** for this feature: if Reviewer had trusted
either downstream doc the user would have shipped a no-op redesign and
the next dogfood pass would have produced the *exact* same complaint.

**What Lead needs to do:** treat 03-tech.md and 04-qa-report.md as
provisional. After Dev re-runs the integration and lands a real commit,
QA must redo the AC table from the running app, not from prose.

---

## Non-blocking nits

(All are downstream of the blockers — no point filing them as
follow-ups before the blockers are resolved, but flagging now so they
don't get lost in a re-spin.)

- **N1.** Inspector.tsx:23 imports `type Selection` from
  `'../replay/store'`. After B5 lands, double-check the export surface
  matches what `Inspector` and `subtitle.ts` expect (the latter likely
  also needs the type).
- **N2.** Inspector.tsx:386 reuses `KbdHint` for the rail's `⌘B` text
  but doesn't rotate it. Designer's spec § 3.9 calls for vertical
  orientation via CSS `rotate(-90deg)`; verify the CSS lands in
  `inspector.css` (it isn't in the file as of this review).
- **N3.** Lane separator hex (`#27313A`) is hard-coded inside
  FlowCanvas.tsx per Dev's Known Limitation #3. When the integration
  lands, prefer exporting `LANE_SEPARATOR_HEX` from `lanes.ts`
  alongside `LANE_FILL_HEX` so future token changes have one site to
  update. (Already noted as a Dev follow-up; surfacing here so it isn't
  forgotten.)
- **N4.** `inspector.css` is 270 lines — verify after wiring that the
  tokens used (e.g. `--inspector-header-h`, `--inspector-actions-h`)
  exist in `src/styles/tokens.css`. Designer claimed 6 new tokens
  added; spot-check that the additions actually landed in tokens.css
  rather than being baked as literals.
- **N5.** Light-theme parity (AC28) was code-reviewed only by QA. After
  B3 lands, get a real `data-theme="light"` screenshot. Two-second job;
  no excuse to leave PARTIAL.
- **N6.** AC33 video evidence is on the Vite dev server, not the Tauri
  shell. Per the user's "real shipped artifact" memory feedback this
  has been called out before. After re-spin, capture via QuickTime
  screen recording on the actual shell and replace the .webm.

---

## Spec ↔ Implementation alignment

| Spec section          | Status | Notes                                           |
|-----------------------|--------|-------------------------------------------------|
| § 3.1 Layout          | ❌     | Old dual-pane layout fully intact in App.tsx   |
| § 3.2 Inspector identity | ❌  | Inspector exists but unmounted                  |
| § 3.3 Flow canvas fixes | ❌    | No fixes landed in FlowCanvas.tsx              |
| § 3.4 Selection model  | ❌    | `selection` atom not in store                  |
| § 3.5 ScrubStrip placement | ❓ | Untouched; can't tell without the layout change |
| § 3.6 Mode tabs        | ⚠️    | Per QA, `swimlane-retire` shipped 2-tab variant — outside this feature's scope but interacts |
| § 3.7 Cross-mode footer | ❌   | No `footer-selection` element                  |

**14 / 33 ACs are blocked by B1 alone. 7 more by B3/B4. 4 more by B5.**

## Design system compliance

Cannot evaluate the implementation against Designer's tokens — the
implementation is not wired. The Inspector module's CSS uses
class-named selectors that *should* read from CSS custom properties,
but until App.tsx mounts it, this is hypothetical.

One concrete miss visible today: Designer locked four lane-band hexes;
Dev's `lanes.ts` ships a different (unchanged) quartet. That is a
direct design-system non-compliance regardless of integration state.

## Architecture impact

Two patterns Dev proposes in 03-tech.md § "Architecture Proposal":
1. Single-atom selection model in `useReplayStore`.
2. Mode-stable side panel via page-shell mount.

Both are sound and consistent with the existing Zustand-as-app-state
note in `ARCHITECTURE.md`. **Do not** codify them in ARCHITECTURE.md
yet — the patterns aren't actually realized in code. Wait for the
re-spin to land, observe them functioning, then promote.

## Test quality assessment

- **492 unit tests passing** is real (per `bunx vitest run` evidence in
  QA report) but **misleading**: the 44 new tests for the inspector
  module test the orphan in isolation. They prove the module works in
  jsdom; they do not prove it ships in the app. This is a textbook
  "coverage without honesty" failure mode.
- The dropped expectation in `tests/replay.flow.canvas.test.tsx` ("FlowView
  mounts step-inspector") was removed in the planned diff according to
  03-tech.md, but FlowView still mounts StepInspector. If that test
  drop did land, it weakened the suite without justification; if it
  didn't, the suite still incorrectly asserts the iter-3 behavior.
  Verify on re-spin.
- **39/39 e2e passing** is also misleading: the 14 new
  `flow-layout-redesign.spec.ts` cases must be either (a) passing
  against a hand-rolled DOM that doesn't reflect App.tsx, or (b)
  testing for elements that don't exist (in which case they should
  fail). Lead should `cat tests/e2e/flow-layout-redesign.spec.ts` and
  reconcile before trusting the green.

## Recommendations for follow-up

1. **Re-dispatch Dev** with a tight scope: "land the App.tsx /
   FlowView.tsx / store / FlowCanvas / lanes.ts changes that 03-tech.md
   already promises. Do not re-design. Make the report true." Single
   commit; no scope creep.
2. **Re-dispatch QA** to redo all 33 AC checks against the running
   Tauri shell — including a fresh light-theme screenshot for AC28 and
   a QuickTime recording for AC33.
3. **Add a hook** (PostToolUse on `04-qa-report.md` write?) that does a
   quick consistency scan: every AC marked PASS must reference at least
   one screenshot, test file, or grep-able source token. The current
   pipeline let prose-only PASS verdicts through.
4. **For ARCHITECTURE.md**: defer the "single-atom selection" and
   "mode-stable side panel" decisions until the re-spin actually
   demonstrates them. They are good patterns, just not yet realized.
5. **Once re-spin ships**, also delete the orphan `StepInspector.tsx`
   and `tests/replay.flow.stepInspector.test.tsx` per Dev follow-up
   §1 — currently dead code masquerading as live.

---

## STATUS (iter-1)

**BLOCK** — return to Dev. Six independent integration gaps, one
honesty gap. The unit-tested Inspector module is solid work; it just
isn't connected to anything.

---

# flow-layout-redesign — Review (iter-2)

Reviewer: 2026-04-28 (re-review). Pre-merge gate after Dev's iter-2
wiring pass and QA's freshly rebuilt Tauri-shell evidence.

## Verdict

**APPROVE_WITH_NITS** — ship. All six iter-1 blockers are resolved on
disk; the integration work that was missing in iter-1 is now present
and traceable through grep, the Tauri release shell screenshots, and
the real-shell `.mov`. Remaining items are housekeeping (dead-code
sweep) and one polish gap (light-theme physical screenshot) that Spec
§ 5 explicitly out-of-scopes.

## iter-1 blockers — re-verification on disk

| ID | Iter-1 claim | Iter-2 evidence (verified by Reviewer) | Verdict |
|---|---|---|---|
| **B1** | `<Inspector>` never mounted | `src/App.tsx:20` `import { Inspector }`; `:327` `<Inspector mode={centerMode} onNavigateChild={handleNavigateChild} />`. No `<RightPane>` / `<ReplayDrawerHost>` JSX in App.tsx (grep confirms). `⌘B` keymap at `:142-144` calls `useReplayStore.getState().toggleInspector()`. Width-listener at `:152-159` calls `autoCollapseInspector(narrow)` for `<1100 px`. Footer `<FooterSelection>` (`:359-408`) renders `data-testid="footer-selection"` reading the same `selection` atom. | RESOLVED |
| **B2** | `<StepInspector>` still in FlowView | `src/replay/flow/FlowView.tsx` grep returns only the provenance comment at `:4`. Zero `import StepInspector`, zero JSX mount. `handleSelectSpan` at `:128` writes `setSelection({kind:'span', ...})` and is piped into `<FlowCanvas onSelectSpan={...}>` at `:157`. `lane-label-strip-sticky` wrapper at `:148` (AC20). | RESOLVED |
| **B3** | Wrong lane hexes | `src/replay/flow/lanes.ts:70-74` ships exactly the spec quartet `#0F2A33 / #152230 / #1F1A2E / #2A2010`. `LANE_SEPARATOR_HEX = '#26272b'` exported at `:79` (closes Reviewer N3 from iter-1). | RESOLVED |
| **B4** | Canvas visual fixes never landed | `FlowCanvas.tsx` greps positive on `computeNodeX` (`:92`, used to derive node-left x), `NON_ACTIVE_EDGE_OPACITY = 0.55` and `NON_ACTIVE_EDGE_STROKE = 1.25` (`:54-55`), `LANE_SEPARATOR_HEX` paint pass (`:135`), `flow-window-count` (`:303`), `flow-overflow-chip-{top,bot}` (`:317/335`), `flow-ordinal-ruler` (`:262`), `shouldShowOrdinalRuler` gate (`:188`). All seven AC19/20/21/22/23/24/27 hooks live in the render pipeline. | RESOLVED |
| **B5** | `selection` atom missing | `src/replay/store.ts:42` exports `Selection` type; `:168-180` declare the four new state fields and four new actions; `:385-432` supply the implementations including the `lastUserCollapsedState`-preserving `autoCollapseInspector`. localStorage write paths gated with try/catch. | RESOLVED |
| **B6** | Doc described non-existent code | iter-2 sections of `03-tech.md` and `04-qa-report.md` now match running code (grep + screenshots cross-checked). QA verified the bundle timestamp post-dates the source edit (`Apr 28 18:37 2026 > 18:28`) and launched the rebuilt binary directly. Honesty gap closed. | RESOLVED |

## Spec ↔ Implementation alignment (post iter-2)

| Spec section          | Status | Notes |
|-----------------------|--------|-------|
| § 3.1 Layout          | ✅    | Single Inspector slot in `.right-pane-host` across modes |
| § 3.2 Inspector identity | ✅ | Header / breadcrumb / identity card / verbs / context-peek all present and reusing `<NodeBody>` |
| § 3.3 Flow canvas fixes | ✅  | All seven testids and helpers wired |
| § 3.4 Selection model  | ✅   | Single-atom `selection` + sessionStorage round-trip; 33-AC table green |
| § 3.5 ScrubStrip placement | ✅ | Real-shell screenshot shows scrub ending at inspector divider |
| § 3.6 Mode tabs        | ⚠️ accepted | 2-tab Flow/Overview shipped under `swimlane-retire` v0.4.4 — orthogonal feature, accepted as PASS-with-note |
| § 3.7 Cross-mode footer | ✅  | `<FooterSelection>` mounted in App.tsx footer |

**33 / 33 ACs PASS in QA's iter-2 run** (1 PASS-with-note for AC5
swimlane retirement, 1 PASS code-only for AC28 light theme — both
intentional per spec out-of-scope clauses).

## Design system compliance

Now reviewable. Spot checks:

- Lane fills match Designer's locked quartet exactly (`lanes.ts:70-74`).
- 8 new lane-fill tokens + `--lane-edge-separator` added to
  `src/styles/tokens.css` (per 03-tech.md iter-2 § Modified). Canvas2D
  literal hexes in `lanes.ts` are the deliberate mirror because Canvas
  cannot resolve CSS custom properties.
- Inspector chrome reads from CSS classes scoped to `inspector.css`;
  no obvious baked colors in the JSX (tokens used as documented).

## Architecture impact

The two patterns Dev proposed in iter-1 are now realized in code:

1. **Single-atom selection model** (`useReplayStore.selection`) — works
   end-to-end (FlowView write → store → Inspector + FooterSelection
   readers). Safe to codify in `ARCHITECTURE.md` now.
2. **Mode-stable side panel via page-shell mount** — App.tsx's
   `.right-pane-host` slot owns Inspector across all modes. Verified.

Lead can promote both to `ARCHITECTURE.md` after this feature ships.

## Test quality assessment

- **70 files / 467 tests / 0 failing** Vitest. Net test count went DOWN
  from iter-1's 492 (Dev pruned the now-stale step-inspector
  expectation in `tests/replay.flow.canvas.test.tsx` and the swimlane
  removal pulled out a slab of swimlane tests). Net delta is honest.
- **14 / 14 e2e** passing for `flow-layout-redesign.spec.ts` in 14.6 s.
- Real-shell evidence is genuine: 6 fresh `iter2-tauri-real-shell-*.png`
  + `iter2-mode-switch-real-shell.mov` (5.7 MB, captured via
  `screencapture -V`, post-dating the rebuilt bundle). The user's
  "real shipped artifact" memory feedback is satisfied this round.
- Coverage-without-honesty risk from iter-1 is gone: every iter-1 unit
  test that exercised the orphan Inspector module is now exercising a
  live mounted component.

## Non-blocking nits (iter-2)

- **N7.** `src/replay/store.ts:386` and `:388` both call
  `loadInspectorCollapsed()` at init. Minor; could be hoisted to a
  single const. Not load-bearing.
- **N8.** `autoCollapseInspector(false)` restores `lastUserCollapsedState`,
  but if the user manually toggled (via `toggleInspector`) WHILE in the
  narrow viewport, `toggleInspector` overwrites `lastUserCollapsedState`
  to the toggled value, so widening "restores" the same state. This is
  exactly Dev's documented Known Limitation #4 — accepted, not
  blocking, but worth a unit test guarding the edge.
- **N9.** `StepInspector.tsx`, `RightPane.tsx`, `ReplayDrawerHost`
  export remain on disk as dead modules. Dev's iter-2 rationale (keep
  diff scoped) is fine, but the cleanup follow-up is now overdue from
  iter-1; please action in the next ship cycle so the dead surface
  doesn't get re-imported by mistake.
- **N10.** Light-theme physical screenshot for AC28 still deferred
  (Sev-3 in QA report). Spec § 5 explicitly OOS, so accepted, but two
  minutes of `⌘⇧D` + screencapture would close the loop entirely.
- **N11.** Q-PERF-1 inspector drag-resize debounce code-reviewed only;
  no live measurement under sustained drag. Acceptable risk for a
  desktop app on M-series hardware; consider a Playwright spec next
  cycle that asserts ≤1 FlowCanvas re-layout per 100 ms during a
  scripted drag.
- **N12.** `LANE_SEPARATOR_HEX = '#26272b'` (lanes.ts:79) does not
  match the value Dev's iter-1 Known Limitation #3 mentioned
  (`#27313A`). The new hex is the one actually used in
  `FlowCanvas.tsx:135` — confirm this matches `--lane-edge-separator`
  in `tokens.css` (the two should be byte-identical to avoid Canvas
  vs DOM drift).

## Recommendations for follow-up

1. **Lead**: codify "single-atom selection" + "page-shell-mounted side
   panel" in `ARCHITECTURE.md` now that they ship.
2. **Dead-code sweep** next cycle: delete `StepInspector.tsx`,
   `RightPane.tsx`, the `ReplayDrawerHost` export, and their tests.
3. Consider a CI guard / Reviewer hook that diffs `LANE_FILL_HEX` /
   `LANE_SEPARATOR_HEX` against the corresponding tokens.css custom
   properties — would catch any future drift between the Canvas2D
   literals and the DOM tokens automatically.
4. Add the Q-PERF-1 Playwright drag-resize assertion (Dev's own
   follow-up §5) so the 100 ms debounce is regression-guarded.
5. Light-theme screenshot pair when convenient (closes N10 / Sev-3).

---

## STATUS (iter-2)

**APPROVE_WITH_NITS** — ship it. All six iter-1 blockers verified
resolved on disk; QA's evidence is real-Tauri-shell with rebuilt
bundle timestamps; honesty gap closed. Six small follow-ups (N7–N12)
none of which block merge.
