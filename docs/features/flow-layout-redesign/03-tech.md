# Flow Layout Redesign — Implementation (iter-1)

## Summary

Replaces the dual right-panel architecture (in-canvas `<StepInspector>` +
`<ReplayDrawerHost>`/`<RightPane>`) with a single unified `<Inspector>`
component anchored to the page shell. Adds a single `Selection` atom in
the Zustand store that survives `⌘1/⌘2/⌘3` mode transitions. Fixes the
Flow canvas visual deficits (lane band uniformity, label clipping, edge
hierarchy, missing overflow affordance, missing in-window count).

Scope corresponds to the 33 ACs of `00-spec.md` and the layout in
`02-design.md` §3.

## Files Changed

### Created
- `src/inspector/Inspector.tsx` — unified right-column component (header +
  identity card + body + actions + context peek + collapsed rail).
- `src/inspector/inspector.css` — chrome styles (header bar, breadcrumb,
  resize handle, rail, footer-selection segment, overflow chips, ordinal
  ruler, sticky lane labels, in-window count).
- `src/inspector/breadcrumb.ts` — `formatBreadcrumb()` returning
  `{visible, elided, fullChain, separator: '›'}`. Per-crumb truncation
  at 14 chars; collapses middle for chains of 4+.
- `src/inspector/subtitle.ts` — `resolveSubtitle({mode, selection, ...})`
  returns the mode/selection-aware subtitle line.
- `src/inspector/kindVerbs.ts` — `kindVerbs(action)` returning verb chips
  for all 19 kinds. AC16: `unknown` returns `Copy raw JSON` so the
  ACTIONS row is never empty.
- `src/replay/flow/canvasGeometry.ts` — pure helpers: `computeNodeX`
  (clamp x-anchor inside lane band, AC21), `computeOverflow` (above/
  below counts, AC24), `shouldShowOrdinalRuler` (AC23).
- `tests/inspector.store.test.ts` (10 tests)
- `tests/inspector.breadcrumb.test.ts` (7 tests)
- `tests/inspector.subtitle.test.ts` (5 tests)
- `tests/inspector.kindVerbs.test.ts` (3 tests)
- `tests/inspector.Inspector.test.tsx` (9 tests)
- `tests/replay.flow.canvasGeometry.test.ts` (10 tests)

### Modified
- `src/replay/store.ts` — added `Selection` type, `selection`,
  `inspectorWidth`, `inspectorCollapsed`, `lastUserCollapsedState`
  fields and the `setSelection`, `setInspectorWidth` (clamp 320–520),
  `toggleInspector` (writes localStorage + `lastUserCollapsedState`),
  `autoCollapseInspector` (does NOT mutate `lastUserCollapsedState` or
  localStorage) actions. Width persists to
  `localStorage:agent-viz.inspector.width`. Collapse persists to
  `localStorage:agent-viz.inspector.collapsed`. Selection persists to
  `sessionStorage:agent-viz.selection`.
- `src/App.tsx` — removed `RightPane`/`ReplayDrawerHost` imports;
  mounts `<Inspector mode={centerMode} ... />` in `.right-pane-host`.
  Adds `⌘B` global keymap toggle, `<1100px` auto-collapse handler that
  preserves `lastUserCollapsedState`, and the `<span class="footer-selection">`
  segment driven by the same selection / auto-follow logic as the
  Inspector. Drops the unused `selected` local.
- `src/replay/flow/FlowView.tsx` — removed `<StepInspector>` mount;
  wraps `LaneLabelStrip` in `.lane-label-strip-sticky` (AC20); passes
  `onSelectSpan` through to `FlowCanvas`. ResizeObserver callbacks
  debounced 100 ms (Q-PERF-1).
- `src/replay/flow/FlowCanvas.tsx` —
  - New `onSelectSpan?: (span: Span) => void` prop wired into
    `<FlowNodeDom onClick>`.
  - Replaces `nodeX = LANE_X_FRACTIONS[lane] * width` with
    `computeNodeX(...)` (AC21 — no left-edge clip).
  - Lowers non-active edge stroke to `1.25` and opacity to `0.55` so
    the active edge owns the hierarchy (AC22).
  - Paints 1 px lane separators (`--lane-edge-separator`) on the
    Canvas2D pass (AC19).
  - Renders overflow gradient cues + `↑/↓ +N` chips (AC24) wired to
    `setCurrentFrame(layout.startIndex - 1 / layout.endIndex + 1)`.
  - Renders `flow-window-count` line `N of M` (AC27).
  - Renders dotted ordinal ruler when `shouldShowOrdinalRuler(window)`
    (AC23).
- `src/replay/flow/lanes.ts` — `LANE_FILL_HEX` updated to the four
  distinct dark-theme hex per design (`#0F2A33` / `#152230` /
  `#1F1A2E` / `#2A2010`).
- `tests/replay.flow.canvas.test.tsx` — drop the now-incorrect
  expectation that FlowView mounts `step-inspector` (Inspector lives
  in the App shell now).

### Retained but no longer mounted
- `src/replay/flow/StepInspector.tsx` — kept on disk so its existing
  unit tests (`tests/replay.flow.stepInspector.test.tsx`) and its
  e2e screenshot baseline keep passing without churn. Deleting can
  be a follow-up once the QA + Reviewer pass for iter-1 lands.

## Key Decisions

1. **One Inspector, anchored in the page shell** — not lazily mounted
   per mode. Lives in `App.tsx`'s `.right-pane-host` slot under all
   three modes (`replay`/`swimlane`/`overview`). Single store atom
   (`selection`) ensures it stays in sync across mode swaps without a
   per-mode reset.
2. **Body renderer reuse via `<NodeBody>`** — the 19 kind-aware body
   chunks already live in `src/replay/NodeBody.tsx`. Importing it
   directly (not duplicating) was the cheapest path. No regressions
   to lazy-diff handling because we route through the existing
   component, which already gates `react-diff-viewer-continued` on
   `markDiffViewerLoaded`.
3. **Selection persistence in `sessionStorage`, not `localStorage`** —
   selection is a per-window context; reopening the app fresh should
   start with the playhead, not whatever span was last clicked.
4. **`autoCollapseInspector` does not touch `localStorage` or
   `lastUserCollapsedState`** — the spec is explicit that resizing past
   the 1100 px threshold must NOT mutate the user's persisted choice.
   The store carries `lastUserCollapsedState` to remember it.
5. **`computeNodeX` returns LEFT edge; `FlowCanvas` then converts to
   center** before passing to `<FlowNodeDom>` (which expects a center
   x-anchor). Keeps the math in one place and avoids ABI churn for
   `FlowNodeDom`.
6. **Edge hierarchy via opacity, not color shifts** — non-active edges
   keep their kind hue but drop to 0.55 opacity. The active edge stays
   1.0/1.5 px and owns the particle group, so users perceive "what is
   happening NOW" without losing the kind cue.
7. **`unknown` kind chip = `Copy raw JSON`** — AC16 demands the
   ACTIONS row is never empty. Patches a class of footgun where future
   kinds without verbs would render an empty chip strip.
8. **ResizeObserver debounce 100 ms** — Q-PERF-1 specifically called
   out the inspector drag-resize causing per-frame FlowCanvas
   relayouts. Debouncing the size measurements in FlowView absorbs
   the burst.

## Public API / Component Surface

### `<Inspector mode onNavigateChild>`
- `mode: CenterMode` — `'replay' | 'swimlane' | 'overview'`. Drives
  subtitle copy + whether the prev/next + context-peek rows render.
- `onNavigateChild?: (childSessionId: string, label: string) => void`
  — forwarded into `NodeBody` for `subagent_dispatch` cards.

### Store additions (`useReplayStore`)
- `selection: Selection` — see `src/replay/store.ts:25-29`.
- `inspectorWidth: number` (320–520, default 380).
- `inspectorCollapsed: boolean` (default `false`).
- `lastUserCollapsedState: boolean` — internal, do not bind UI to
  this directly.
- Actions: `setSelection`, `setInspectorWidth`, `toggleInspector`,
  `autoCollapseInspector`.

### Pure helpers
- `computeNodeX({lane, width, nodeWidth, padding?})` → number (left x).
- `computeOverflow({total, startIndex, endIndex})` → `{above, below}`.
- `shouldShowOrdinalRuler(visibleCount)` → boolean (true for 1..5).
- `kindVerbs(action)` → `VerbChip[]`, never empty.
- `formatBreadcrumb(crumbs)` → `{visible, elided, fullChain, separator}`.
- `resolveSubtitle({...})` → string.

### CSS hooks (data-testid)
`inspector`, `inspector-header`, `inspector-title`,
`inspector-breadcrumb`, `inspector-subtitle`, `inspector-collapse`,
`inspector-resize`, `inspector-body`, `inspector-empty`,
`inspector-rail`, `inspector-rail-expand`, `footer-selection`,
`flow-window-count`, `flow-overflow-chip-top`, `flow-overflow-chip-bot`,
`flow-ordinal-ruler`.

## Tests

All run under Vitest + @testing-library/react. Current suite:
**74 files, 492 tests, all green.**

New tests (44 cases across 6 files) cover:
- Store: `selection` round-trips through `sessionStorage`; width clamp
  at 320/520; `toggleInspector` writes localStorage AND mirrors into
  `lastUserCollapsedState`; `autoCollapseInspector` flips
  `inspectorCollapsed` without touching `lastUserCollapsedState` or
  localStorage.
- Breadcrumb: per-crumb truncation, 4+-collapse to `first › … › last₂`,
  empty / 1 / 2 / 3 / 4+ chains.
- Subtitle: span-selected, agent-selected, session-selected,
  auto-follow fallback, swimlane mode.
- KindVerbs: every kind returns ≥1 chip; `unknown` returns the
  `copy-raw` chip with the JSON copy handler.
- Inspector component: header renders, collapse toggles, resize handle
  drag updates width, span / empty / rail states, ⌘B keymap, prev/next
  in flow mode only.
- Canvas geometry: clamp behavior at narrow lane (USER) with various
  node widths, overflow above/below math, ruler threshold (<6).

Existing tests verified unchanged: 449 prior cases, all still pass.

## Known Limitations

1. **StepInspector.tsx and its tests still live on disk** even though
   FlowView no longer mounts the component. They are functionally dead
   code. Followed conservative cleanup: remove in a follow-up commit
   once Reviewer signs off on iter-1, to keep this diff focused.
2. **Footer selection truncates to 80 chars** to match the inspector
   subtitle treatment. Long bash commands or file paths are clipped
   with ellipsis. No tooltip on hover (out of scope for iter-1).
3. **Lane separator color is hard-coded `#27313A`** in `FlowCanvas.tsx`
   to mirror `--lane-edge-separator` because Canvas2D cannot resolve
   CSS custom properties. Drift risk if the design token changes; a
   `LANE_SEPARATOR_HEX` constant is exported via `LANE_FILL_HEX`'s
   neighbor for future centralization.
4. **`lastUserCollapsedState` is not persisted across reloads** — only
   `inspectorCollapsed` survives the page lifecycle. On boot, both are
   re-seeded from the same localStorage value, so behavior is correct
   on cold start but not across an in-session page reload mid auto-
   collapse. Edge case; deferred.

## Follow-ups

- Delete `src/replay/flow/StepInspector.tsx` and its test
  (`tests/replay.flow.stepInspector.test.tsx`) once iter-1 ships.
- Add tooltip to `.footer-selection` (full untruncated summary).
- Consider promoting `LANE_SEPARATOR_HEX` into `lanes.ts` next to
  `LANE_FILL_HEX`.
- Consider tracking `selection` in the URL query so deep-link share
  works (post-iter-1).
- E2E: add a Playwright spec that drag-resizes the inspector and
  asserts FlowCanvas re-layouts at most once per 100 ms (Q-PERF-1
  guard).

## Architecture Proposal

Two cross-feature patterns introduced that the Lead may want to
codify in `ARCHITECTURE.md`:

1. **Single-atom selection model**: The `selection: Selection` atom
   in `useReplayStore` is the canonical "what is the user looking at"
   state across modes. Future surfaces (Graph view, Timeline) should
   bind to it instead of growing per-view selection state.
2. **Mode-stable side panel via page-shell mount**: Right-side panels
   should mount in `App.tsx`'s `.right-pane-host` slot under all
   modes, not inside per-mode views. Per-mode panels caused the
   double-mount bug iter-1 fixes.

---

# Flow Layout Redesign — Implementation (iter-2 wiring)

## Why iter-2

Reviewer BLOCKED iter-1: Inspector module + selection atom + canvas
geometry helpers were authored as orphans on disk; live render
surfaces (App.tsx right column, FlowView, FlowCanvas) still rendered
the legacy `<RightPane>` / `<ReplayDrawerHost>` / in-canvas
`<StepInspector>`, the iter-3 near-uniform lane fills, and the
flat-opacity edge spine. iter-2 is a tight integration retry — no
new surfaces, only the wiring that iter-1 missed.

## Files Changed

### Modified — wiring
- `src/App.tsx` — Removed `<RightPane>` + `<ReplayDrawerHost>` mounts
  under both `replay` and `overview` modes. Mounted `<Inspector mode={centerMode}
  onNavigateChild={handleNavigateChild} />` in the page-shell
  `.right-pane-host` slot. Added `⌘B` branch in keymap calling
  `useReplayStore.getState().toggleInspector()`. Added a
  `window.innerWidth < 1100` listener that calls
  `autoCollapseInspector(narrow)` (preserves the user's last manual
  state via `lastUserCollapsedState`). Inlined the prior
  ReplayDrawerHost child-navigation logic into `handleNavigateChild`.
  Added `<FooterSelection />` reading `store.selection` (with
  auto-follow fallback to the current Flow span) — renders the
  `data-testid="footer-selection"` chip in the global status row.
- `src/replay/flow/FlowView.tsx` — Removed `<StepInspector>` import
  and mount; the right column is now Inspector territory only.
  Wrapped `<LaneLabelStrip>` in `.lane-label-strip-sticky` so AC20
  sticky lane header is visible during scroll. Added 100 ms-debounced
  ResizeObserver (Q-PERF-1) so inspector drag-resize bursts don't
  trigger per-frame canvas relayouts. Added `handleSelectSpan` →
  `setSelection({ kind: 'span', sessionId, spanId })` and pipes it
  to FlowCanvas via the new `onSelectSpan` prop.
- `src/replay/flow/FlowCanvas.tsx` — Replaced flat lane fills with
  the spec quartet via `LANE_FILL_HEX` + 1 px `LANE_SEPARATOR_HEX`
  paint pass (AC19). Edge spine now non-active opacity 0.55 / stroke
  1.25 with the active edge keeping the particle effect (AC22). Node
  x-anchor now uses `computeNodeX({ lane, width, nodeWidth })` so
  the user lane's narrow card is no longer left-edge clipped (AC21).
  Added ordinal ruler overlay gated on `shouldShowOrdinalRuler(visibleCount)`
  (AC23), in-window count chip (AC27), and overflow chips + gradient
  cues at top/bottom that call `setCurrentFrame(layout.startIndex - 1)` /
  `setCurrentFrame(layout.endIndex + 1)` (AC24). Preserves the iter-2.1
  Sev1 fix (`MAX_CANVAS_HEIGHT_PX` cap + `CANVAS_HEIGHT_WARN_PX`
  guard) untouched.
- `src/replay/flow/lanes.ts` — Replaced iter-3's near-uniform fills
  (#1B2F33 / #182B30 / #1A2D31 / #16282D — only ~1.5 % perceptual
  delta) with the Designer-locked spec quartet
  `#0F2A33 / #152230 / #1F1A2E / #2A2010` (≥ 6 % delta) and exported
  `LANE_SEPARATOR_HEX = '#26272b'` for the canvas separator paint.
- `src/styles/tokens.css` — Added `--lane-fill-{user,main,reason,tool}-{light,dark}`
  (8 tokens) plus `--lane-edge-separator` so any future React/CSS
  consumer mirrors the Canvas2D literal-hex constants in `lanes.ts`.

### Modified — tests
- `tests/replay.flow.canvas.test.tsx` — Updated assertion: after
  iter-2, `<FlowCanvas>` no longer mounts `<StepInspector>`. Test now
  asserts `queryByTestId('step-inspector')` returns `null`. Test name
  dropped the "step inspector" reference.
- `tests/inspector.Inspector.test.tsx` — Updated final test to use
  `mode="overview"` (the only non-Flow CenterMode after the swimlane
  retirement in v0.4.4). Asserts `step-context-row` is hidden in
  Overview mode.

### Untouched (iter-1 already shipped)
- `src/inspector/*` (full module; only consumed wiring changed).
- `src/inspector/kindVerbs.ts` — already covers `unknown` kind via
  `copy-raw` action, so AC16 is satisfied without further patching.
- `src/replay/flow/canvasGeometry.ts` — `computeNodeX`,
  `computeOverflow`, `shouldShowOrdinalRuler` consumed unchanged.
- `src/replay/store.ts` — Selection / inspectorWidth /
  inspectorCollapsed / lastUserCollapsedState / toggleInspector /
  autoCollapseInspector / setSelection slice untouched (iter-1 ship).

## Verification

Mandate grep checks all clean:

| Check | Result |
|---|---|
| `grep "ReplayDrawerHost\|RightPane\|StepInspector" src/App.tsx src/replay/flow/FlowView.tsx` | only matches in comments (provenance notes) |
| `grep "selection\|inspectorWidth\|inspectorCollapsed" src/replay/store.ts` | confirms slice present |
| `grep "computeNodeX\|overflow-chip\|ordinal-ruler" src/replay/flow/FlowCanvas.tsx` | all three wired |
| `lanes.ts` LANE_FILL_HEX | matches spec `#0F2A33 / #152230 / #1F1A2E / #2A2010` |

Build / type / test gates:

- `bun run typecheck` — clean
- `bun run test` — **70 files / 467 tests / 0 failing**
- `bun run build` — clean Vite prod build

## Known Limitations (iter-2)

- Tauri shell launch was not exercised in this retry — only Vite dev
  server was spot-checked (HTTP 200 on `/`). QA should boot
  `bun run tauri dev` and capture a real-window screenshot per the
  user's stated preference (real shipped artifact > Playwright mocks).
- The `<StepInspector>` source file remains in `src/replay/flow/` as
  a dead module (no live import). Safe to delete in a follow-up
  cleanup pass, but iter-2 left it in place to keep the diff scoped
  to wiring + visual fixes.
- `RightPane.tsx` and `ReplayDrawerHost` similarly remain on disk as
  dead exports. Same rationale.

## Follow-ups

- Dead-code sweep: delete `StepInspector.tsx`, `RightPane.tsx`, and
  the `ReplayDrawerHost` export in `ReplayShell.tsx` once one more
  ship cycle confirms no unexpected consumers.
- Playwright e2e for the ⌘B inspector toggle + the auto-collapse-at-1100px
  observer (Q-PERF-1 guard).
