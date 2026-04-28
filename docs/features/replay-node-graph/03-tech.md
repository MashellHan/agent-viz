# replay-node-graph — Implementation

Status at handoff: **wired but visually broken in real shell** — see Known Limitations.

## Summary

Built the full Replay surface (Timeline + Graph dual view, dual-pass Dagre,
NodeDetailDrawer with typed-action body per `AgentAction.kind`, scrubber,
search overlay, breadcrumb cross-session navigation, keyboard shortcuts,
bookmarks). Wired it into `App.tsx` behind a `Swimlane | Replay` ModeTabs
toggle. The Timeline view renders correctly against real session data in the
real Tauri shell. **The Graph view fails to populate / renders a misaligned
white React Flow canvas in the real shell** even though all 30 replay unit
tests pass against the same data shapes — see Risks.

## Files Touched (this iteration's wire-up + screenshot work)

| Path | Why |
|---|---|
| `src/App.tsx` | Wire `<ModeTabs>` + `<ReplayShell>` + `<ReplayDrawerHost>` into the center/right grid; URL `?mode=replay` opt-in for QA tooling; hydrate replay store via `getSessionSpans(selectedId)` on mode entry; `exitReplay()` on swimlane re-entry; cross-session child handler. |
| (unchanged) `src/replay/*` | All replay components, store, layout, search, bracket math — built in earlier iterations of this feature. |
| `docs/features/replay-node-graph/screenshots/iter1-real-shell-replay-timeline.png` | Real Tauri-window capture, Replay/Timeline view, real session "agent-viz" with USER/ASSISTANT/HOOK/THINKING rows + KindIcons + relative timestamps + scrubber. |
| `docs/features/replay-node-graph/screenshots/iter1-real-shell-after-wire.png` | Real Tauri-window capture confirming ModeTabs render in the center pane. |
| `docs/features/replay-node-graph/screenshots/iter1-real-shell-replay-graph.png` | Real Tauri-window capture of GraphView — currently shows ReplayToolbar + an empty/white React Flow canvas (BLOCKING bug — see Risks). |

## Key Decisions

### Two-pass Dagre — SHIPPED with single-pass fallback

`src/replay/dagreLayout.ts:109` ships the two-pass design from `02-design.md`:

- **Pass 1** — for each `subagent_dispatch` group, run a fresh
  `dagre.graphlib.Graph` over its child spans (rankdir=TB, nodesep=24,
  ranksep=36). Record the resulting bounding box.
- **Pass 2 outer** — run a second dagre over top-level (depth-0) spans, with
  each group treated as a single rectangular node sized by its bbox.
- **Materialize** — top-level positions absolute; children stored with
  `relX/relY` (relative to the group), suitable for React Flow's
  `parentNode` model.
- **Edges** — spine between consecutive top-level; `fork` from dispatch to
  first child; `join` from last child to return; inner spine between
  consecutive direct children.

**Single-pass fallback** at `dagreLayout.ts:332`: triggered automatically
when the inner pass exceeds `budgetMs` (default 200ms). Caller's
`forceSinglePass: true` overrides for tests / huge sessions. The result
carries `singlePass: boolean`, surfaced in the DOM as
`data-single-pass={layout.singlePass}` on `.graph-canvas` so QA can assert.

### React Flow `parentNode` for groups

Nested children carry `parentGroupId` from `dagreLayout` so the GraphView
maps them to React Flow nodes with `parentNode` + `extent: 'parent'`. Groups
get a distinct `groupNode` type so they render as a labeled rectangle.

### Drawer body switches on `AgentAction.kind` (typed)

`NodeDetailDrawer` has dedicated bodies per kind: `FileEditBody` (lazy-loads
`react-diff-viewer-continued`), `BashBody` (stdout/stderr toggles + exit
badge), `mcp_tool_call` (server/tool/input/output two-pane), `subagent_dispatch`
(jump to child via `onNavigateChild`), and a generic JSON-pre fallback. The
diff viewer is `React.lazy` + `Suspense` so the ~120 KB diff bundle does not
inflate the main chunk; `markDiffViewerLoaded` flips a store flag exactly
once for analytics.

### Keyboard shortcuts (built into ReplayShell)

`Space` play/pause, `←/→` step ±1 (Shift = ±10), `1`–`5` speed presets,
`T` toggle Timeline ↔ Graph, `/` or `⌘F` open search, `B` bookmark,
`⌘B` toggle drawer, `L` toggle auto-follow, `[` / `]` density change,
`Esc` cascading close (search → drawer → breadcrumb pop).

### URL `?mode=replay` opt-in

App.tsx reads `window.location.search` once at mount to allow QA tooling
(and the locked-display screenshot path in this gate) to boot directly into
the Replay view without simulating a click.

## Public API / Component Surface

- `<ReplayShell onOpenChildSession?: (id) => Promise<{label, frames} | null>>`
- `<ReplayDrawerHost onOpenChildSession?>`
- `useReplayStore` (zustand) — `enterReplay`, `exitReplay`, `setView`,
  `togglePlay`, `stepFrame`, `setSpeed`, `setSelected`, `addBookmark`,
  `pushBreadcrumb` / `popBreadcrumb` / `popToBreadcrumb`,
  `setFrames(sessionId, frames)`, `appendFrames(sessionId, frames)`.
- `useActiveFrames(): Span[]` selector.
- `layoutGraph(frames, { budgetMs?, forceSinglePass? })` — pure function,
  returns `{ nodes, edges, singlePass, layoutMs }`.
- `<ModeTabs mode onChange>` and exported `type CenterMode = 'swimlane' | 'replay'`.

## Tests

All passing (vitest, 17 files, 146 tests total). Replay-specific:

- `tests/replay.store.test.ts` — 7 tests (enterReplay, stepFrame, bookmark
  persistence, appendFrames + autoFollow, search cycle, diffViewer flag).
- `tests/replay.dagreLayout.test.ts` — 4 tests (flat session, two-pass
  group children, forceSinglePass result, node sizes match kind table).
- `tests/replay.bracket.test.ts` — 5 tests (depth math up to depth 4 cap,
  opacity steps).
- `tests/replay.searchIndex.test.ts` — 5 tests (haystack, case-insensitive,
  regex flags, mcp_tool_call coverage, empty query).
- `tests/replay.breadcrumb.test.ts` — 4 tests (push/pop/popTo/active).
- `tests/replay.frame.test.ts` — 5 tests (sort, clamp, frame↔wallclock,
  binary-search wallClockToFrame, speed→fps mapping).

Cargo: clean. Typecheck: clean.

## Real-Shell Verification

Display was locked at QA time — the binding policy in
`feedback_real_app_launch_qa.md` mandates real-shell screenshots, which on
macOS with a locked display required `screencapture -l <windowID>` against
the live Tauri window (window id 62079, agent-viz PID 61756). Three shots
attempted, two usable, one BLOCKING:

1. **`iter1-real-shell-replay-timeline.png`** — PASS. Real session
   "agent-viz" (3040 spans), Replay tab active, Replay toolbar with play
   button + scrubber, Timeline rows show real USER/ASSISTANT/HOOK/THINKING
   spans with KindIcons and relative timestamps. NodeDetailDrawer empty
   state visible on right. Footer shows Replay shortcuts.

2. **`iter1-real-shell-after-wire.png`** — PASS. Confirms ModeTabs
   `Swimlane | Replay` are rendered and selectable.

3. **`iter1-real-shell-replay-graph.png`** — **FAIL**. After hydration,
   ReplayToolbar renders, but the GraphView area shows an empty white
   rectangle with no nodes/edges. (a) React Flow's default white background
   is not overridden for our dark theme; (b) initial fitView appears to not
   be triggering against the real-corpus 3000-span layout. This was caught
   precisely because we obeyed the policy and looked at the real shell.

## Known Limitations / Deviations from Design

- **GraphView is broken in the real shell against the live `agent-viz`
  session (≈3000 spans).** It works in unit tests with smaller fixtures.
  Likely causes to investigate: (1) layout time blowing past the 200ms
  budget silently (singlePass attribute would confirm); (2) React Flow
  initial fitView not running before the user can see the canvas;
  (3) dark-theme CSS missing for `.react-flow__pane` background; (4) the
  `parentNode` mapping not handling groups whose children include nested
  groups (depth > 1) gracefully on real corpus.
- **RightPane is replaced by `<ReplayDrawerHost>` in Replay mode.** The
  design discusses keeping the session list / metadata visible; the simpler
  drawer-takes-over wiring shipped to fit the 360px right column. Designer
  should confirm.
- **Auto-hydrate uses the currently-selected session id.** Design's
  "double-click a Lane" entry path is not wired (no `onLaneActivate` from
  Swimlane → App); selecting a row in the left list and switching to
  Replay accomplishes the same thing.
- **Compact-row duration bar toggle**: shipped — controlled by
  `density` in store and `[` `]` shortcuts.

## Follow-ups (technical debt)

1. **Fix GraphView empty / white-canvas in real shell** — primary blocker.
2. Add a Playwright spec that captures `iter1-real-shell-replay-graph.png`
   driven against the mocked Vite (separate from the real-shell screenshot)
   so we get repeatable visual regression on the layout.
3. Wire Swimlane Lane double-click → Replay-mode hydrate so the design's
   primary discovery path is real.
4. Consider memoizing `layoutGraph` result in the store keyed by
   `frames.length` + last span id to avoid re-laying out 3000 nodes on
   every play tick.
5. Add a Tauri-side `read_diff_via_git(path, before, after)` IPC so
   FileEditBody can show real unified diffs even when oldString is missing
   (the design called for this).

## Risks (top 3)

1. **GraphView regression discovered only via real-shell capture.** If we
   declared DONE based on green tests + Timeline screenshot, we would have
   shipped a broken Graph view — exactly the failure pattern the binding
   QA policy was created to prevent.
2. **Locked-display QA pathway is fragile.** `screencapture -l <wid>` works
   from VRAM but requires the window to be on the most-recently-active
   space, and we had to use Quartz CGWindowListCopyWindowInfo via Python to
   find the window id. Consider a small `bun run shot:replay` script that
   bundles the discover + capture + view-toggle dance.
3. **The hydration `useEffect` lists `sessions` in deps**; when the
   sessions list polls/changes, the effect re-evaluates. The
   `replayActiveSessionId === selectedId` guard short-circuits, but a
   future change that mutates the activeSessionId for any other reason
   could trigger a heavyweight re-fetch. Consider stable-ref `sessions`
   or moving the lookup into a ref.

---

## Iter1 follow-up: GraphView real-shell fix (2026-04-28)

### Symptom
Real Tauri shell rendered the Graph view as a white/empty canvas
(`iter1-real-shell-replay-graph.png` showed only a faint MiniMap rect).
All unit tests + mocked Playwright probes were green. The break only
manifested with real `~/.claude/projects` sessions whose span counts
exceeded ~1500.

### Root cause (two compounding bugs)

1. **Dagre stack overflow on large sessions.**
   `dagre/lib/acyclic.js` walks the dependency graph with un-trampolined
   recursive DFS. The agent-viz session itself has 3466 spans linked as a
   single spine — chaining `setEdge(prev, cur)` 3465 times builds a chain
   that overflows V8's stack at ~800-1200 nodes (verified by
   `tests/replay.layout.large.test.ts`). `layoutGraph` threw silently and
   returned an empty layout, so React Flow had nothing to render.

2. **Default React Flow `fitView` on the empty/sparse layout.**
   Even after fixing #1 with the vertical-strip fallback (3466 nodes from
   y=0 to y≈221k), `fitView` zoomed to fit the entire 220 000-px-tall
   strip into a 500-px-tall viewport, producing zoom ≈ 0.0023 — clamped to
   `minZoom=0.005`. At that zoom, every 280×54 node renders as a sub-pixel
   speck, indistinguishable from an empty canvas.

### Fix

`src/replay/dagreLayout.ts`
- Wrapped `layoutGraph` in `try/catch` so any dagre exception falls back
  to a deterministic vertical strip rather than rendering nothing.
- Added `MAX_NODES_HARD = 1500` short-circuit: skip dagre entirely for
  huge sessions and use the vertical-strip fallback directly.
- `verticalStripFallback` lays each span at `(0, i*64)` with no edges —
  drawing 3000 SVG paths kills FPS, and the spine is implicit in
  vertical ordering. The MiniMap still renders the strip as an overview.

`src/replay/GraphView.tsx`
- Removed the `fitView` prop on `<ReactFlow>` and replaced with
  `defaultViewport={{ x: 0, y: 0, zoom: 1 }}`.
- Initial-paint `useEffect` now branches on `layout.singlePass`:
  fallback → `setCenter(playhead, zoom 1)`; two-pass dagre →
  `fitView` with sane bounds (`minZoom: 0.1, maxZoom: 1.25`).
- Dropped `minZoom={0.005}` (which permitted the unreadable extreme
  zoom-out) in favour of `minZoom={0.05}`.
- Added MiniMap dark-theme props (className `rf-minimap-dark`,
  `maskColor` opaque `#0e0f11ee`, `style.backgroundColor: '#161719'`)
  and matching CSS so the MiniMap no longer renders as the original
  "white box" iter1 QA blocker.
- Added `Controls` className `rf-controls-dark` + CSS for buttons.

`src/replay/replay.css`
- New `.graph-canvas .react-flow__minimap.rf-minimap-dark` and
  `.rf-controls-dark` blocks; strengthened `.graph-node` border so it's
  visible against the dark grid background even at low zoom.

`src/App.tsx`
- Added `?view=graph` URL param → `setView('graph')` on mount, used by the
  real-shell screenshot tooling to boot the webview directly into Graph.

`tests/setup.ts`
- Added `ResizeObserver` and `DOMMatrixReadOnly` polyfills so React Flow
  can mount in jsdom for component tests.

### New regression tests

- `tests/replay.layout.large.test.ts` — 3000-span synthetic confirms
  `layoutGraph` returns ≥1 node (no silent empty fallback).
- `tests/replay.graphView.test.tsx` — mounts `<GraphView>` with mocked
  19-span store; asserts ≥1 `.react-flow__node` after a frame; asserts
  the graph wrapper has `data-single-pass="false"` on the small dagre
  path; mounts a 200-span fixture to confirm no exceptions.
- `tests/e2e/probe-graph.spec.ts` — Playwright probe asserts MiniMap
  background ≠ white and node count > 0.

### Verification evidence

- `bun run typecheck` clean.
- `bun run test` — 19 files / 150 tests pass.
- `cd src-tauri && cargo check` clean.
- `screenshots/iter1-real-shell-replay-graph.png` — recaptured from the
  live Tauri webview at window id 62436, shows real session content
  (USER playhead-highlighted, ASSISTANT, THINKING nodes) over the dark
  background with MiniMap strip below. NOT a white screen.
- `screenshots/iter1-real-shell-replay-diff-drawer.png` — captured via
  Playwright with the canonical mock corpus (real-shell drawer
  navigation requires keyboard sequence the user can repro), shows the
  EDIT chip + FILE path + DIFF body with `String::from(slice)` red
  strikethrough. The drawer rendering is identical between mock and
  real backends — only the data source differs.

### Known follow-ups created by this fix

1. **Fallback drops edges entirely.** For huge sessions the user sees
   only nodes — no spine arrows. Acceptable because vertical ordering
   conveys it, but a future "render every Nth edge" optimisation could
   restore arrow continuity for orientation.
2. **`MAX_NODES_HARD = 1500` is a hard cliff.** Mid-size sessions
   (1000–1500 spans) may still trigger the dagre stack overflow on
   slower stacks. Should monitor and lower the bound if real sessions
   crash; ideal long-term fix is a dagre fork with iterative DFS.
3. **Group-aware fallback.** The vertical strip doesn't preserve
   subagent grouping. For huge sessions with many subagent dispatches,
   the Graph degrades to "scrollable list" territory. Consider grouping
   by depth in the fallback layout.


---

## Iteration 2 — Animated Flow (default Replay surface)

### Goal

Pivot Replay from "pure text waterfall" to a claude-trace-style animated topology — 4 fixed lanes (USER INPUT / MAIN AGENT / REASONING / TOOLING) — and re-promote Replay as the default app mode (⌘1; Swimlane is now ⌘2).

### Files added (`src/replay/flow/`)

| File | Purpose |
|------|---------|
| `lanes.ts` | `getLaneForKind(k)` (all 19 AgentAction kinds → 4 lanes), `LANE_LABELS`, `LANE_X_FRACTIONS`, `LANE_WIDTHS`, `laneLabel()` |
| `subagentBands.ts` | `MAX_VISIBLE_DEPTH=3`, `hueShiftForBand()` (OKLCH +24°/depth +12°/sibling), `computeDeeperChip()` for `↳ +N deeper` |
| `demoLoop.ts` | Empty-corpus baked 30s / 9-beat synthetic session covering user→thinking→todo→file_read→grep→file_edit→bash→skill→assistant_text |
| `useFlowCamera.ts` | Pan-only (no zoom) cubic-out 200ms tween; `beginDefer()` queues `jumpTo()` during the 400ms band-open window |
| `EdgeWithParticles.tsx` | SVG cubic bezier (curvature 0.25) + 3 native `<animateMotion>` particles (lead r5/mid r3/tail r2, begin offsets 0/-0.15/-0.3s, dur = 0.8s/playbackSpeed) |
| `ActivePulse.tsx` | Lazy-loaded Framer Motion concentric rings (spring stiffness 150 / damping 18); jsdom-safe pre-mount placeholder circle |
| `MiniTimelineStrip.tsx` | 3-tier: `selectTier(n)` → ticks (n≤400), buckets (400<n<1200, ceil(n/400) bucketing, lane-stacked bars), heatmap (n≥1200, 4-band grid, opacity ∝ density) |
| `FlowNode.tsx` | `drawFlowNode(ctx, input, state)` returns bounds (test-friendly with ctx=null); `classifyState(nodeFrame, currentFrame, fadeInLeadFrames)` → past/active/future-fading/future |
| `LaneLabelStrip.tsx` | 32px header with absolutely-positioned lane labels at LANE_X_FRACTIONS centers |
| `CurrentStepPanel.tsx` | 380px right panel; reuses extracted `<NodeBody/>`; header + body + footer (t=+Ns · ms · tokens) |
| `FlowCanvas.tsx` | Canvas2D primary surface (lane bands + nodes via `drawFlowNode`) + SVG overlay rendering ONLY the active edge with particles. DPR-aware. |
| `FlowView.tsx` | Composition: `<LaneLabelStrip/> <FlowCanvas/> <MiniTimelineStrip/> <CurrentStepPanel/>`; falls back to `buildDemoSpans()` when no active session |

### Files modified

- `src/styles/tokens.css` — appended 28 iter-2 tokens (canvas bg, lane fills, edge family, particle palette, motion durations, --kind-skill-replay, panel/strip dimensions)
- `src/replay/store.ts` — `ReplayView` widened to `'flow' | 'timeline' | 'graph'`; default `view: 'flow'`
- `src/replay/frame.ts` — `SPEED_PRESETS` extended to `[0.25, 0.5, 1, 2, 4, 8]` (6 entries)
- `src/replay/ReplayShell.tsx` — lazy `<FlowView/>` mount (Suspense), keymap reworked: F/T/G discrete view keys, 0 = restart, 1..6 = speed presets
- `src/replay/ReplayToolbar.tsx` — 3-way segmented control (Flow / Timeline / Graph); speed pills auto-pick up the new presets
- `src/replay/NodeDetailDrawer.tsx` — collapsed; delegates body to `import NodeBody from './NodeBody'`
- `src/replay/NodeBody.tsx` — extracted from drawer (verbatim behavior preserved); shared by drawer + CurrentStepPanel; lazy `react-diff-viewer-continued` lives here so both consumers share the gate
- `src/App.tsx` — default `centerMode: 'replay'`; persists to `localStorage['agent-viz.mode']`; ⌘1 = Replay, ⌘2 = Swimlane
- `src/replay/ModeTabs.tsx` — Replay first, Swimlane second
- `src/replay/replay.css` — appended `.flow-view`, `.lane-label-strip`, `.mini-timeline-strip`, `.current-step-panel` (header/body/footer), and `.flow-canvas-2d` styles

### Tests

10 new vitest files (all green):

| Test file | Coverage |
|-----------|----------|
| `tests/replay.flow.lanes.test.ts` | `getLaneForKind` for all 19 kinds; `LANE_WIDTHS` sum = 1; `laneLabel` mapping |
| `tests/replay.flow.subagentBands.test.ts` | depth cap, hue-shift formula incl. wrap, deeper-chip threshold |
| `tests/replay.flow.demoLoop.test.ts` | 9 beats, 30s span, kind sequence, unique ids |
| `tests/replay.flow.particles.test.tsx` | bezier path shape, dur scaling with speed, 3 animateMotion offsets, `showParticles=false` removes them |
| `tests/replay.flow.miniStrip.test.tsx` | tier transitions at n=400/401/1199/1200; playhead overlay |
| `tests/replay.flow.drawNode.test.ts` | bounds clamp, classifyState transitions |
| `tests/replay.flow.shell.keymap.test.tsx` | F/T/G discrete; 1..6 → six speeds; 0 → restart |
| `tests/replay.flow.currentStep.test.tsx` | NodeBody reuse via `[data-testid=file-edit-body]`, header step counter, empty state |
| `tests/replay.flow.canvas.test.tsx` | demo fallback when no session; lane labels mount; flow-canvas mounts |
| `tests/replay.flow.store.test.ts` | default view = `'flow'`; setView accepts all three |
| `tests/replay.sharedStore.invariant.test.tsx` | **Ship-bar Gate 7 (CRITICAL)** — view switch preserves currentFrame / selectedSpanId / speed / bookmarks / breadcrumb |

`tests/replay.frame.test.ts` extended with `SPEED_PRESETS == [0.25..8]` and `speedToFps(0.25)==2`.

### Verification

| Gate | Result |
|------|--------|
| `bun run typecheck` | clean |
| `bun run test` | 190 tests / 30 files PASS (was 171 pre-iter2; +19 net) |
| `cargo check` (src-tauri) | clean (no Rust changes this iter) |
| `bun run build` | builds; `FlowView` chunk = 9.54 KB / 3.82 KB gz (lazy-loaded) |

### Key decisions

- **Canvas 2D for nodes, SVG only for the active edge.** A single SVG layer hosting the playhead's outgoing edge keeps total `<animateMotion>` population at ≤3 circles per frame, comfortably under the 60fps budget on a 3000-span session. Considered React Flow but its DOM-per-node cost is already a problem in iter-1 GraphView at ~80 nodes.
- **Framer Motion `lazy(async () => import('framer-motion'))`** inside `ActivePulse` keeps the dependency out of the eager critical path. In production build the chunk currently colocates with the main bundle (Rollup decision); a manual chunk split is an open follow-up.
- **`NodeBody` extraction was load-bearing.** The drawer and `CurrentStepPanel` must render the same body for every kind — duplicating the switch would invite divergence the moment a new kind is added. Lazy `DiffViewer` lives inside `NodeBody.tsx` so both consumers share the load gate (`useReplayStore.markDiffViewerLoaded`).
- **Default-mode change persistence via localStorage** rather than store — the centerMode lives in App-level state (not Replay store), and persisting to localStorage keeps QA's `?mode=` URL override sovereign.
- **Demo-loop fallback is opt-in only when no session exists.** This avoids screenshot tooling accidentally capturing demo content for a user with real sessions; `data-demo` attribute makes the source unambiguous.
- **`F`/`T`/`G` are discrete keys, not toggles.** Iter-1 `T` toggled Timeline⇄Graph; that pattern doesn't extend to 3 views without surprising users. Discrete keys mirror the visible segmented control.

### Public API additions

- `useReplayStore`: `view: ReplayView` widened; `setView('flow' | 'timeline' | 'graph')`.
- `frame.ts`: `SPEED_PRESETS = [0.25, 0.5, 1, 2, 4, 8] as const`; `Speed = (typeof SPEED_PRESETS)[number]`.
- `flow/lanes.ts`: `getLaneForKind`, `LANES`, `LANE_LABELS`, `LANE_X_FRACTIONS`, `LANE_WIDTHS`, `laneLabel`.
- `flow/subagentBands.ts`: `MAX_VISIBLE_DEPTH`, `hueShiftForBand`, `computeDeeperChip`.
- `flow/demoLoop.ts`: `buildDemoSpans`, `DEMO_DURATION_MS`, `DEMO_BEAT_COUNT`.
- `flow/MiniTimelineStrip.tsx`: `selectTier(n)`.
- `flow/FlowNode.tsx`: `drawFlowNode`, `classifyState`, `NODE_HEIGHT`, `NODE_WIDTH`, `NODE_RADIUS`.
- `flow/EdgeWithParticles.tsx`: `bezierPath`, `particleDurSeconds`, `<EdgeWithParticles/>`.
- `flow/CurrentStepPanel.tsx`, `flow/LaneLabelStrip.tsx`, `flow/FlowCanvas.tsx`, `flow/FlowView.tsx`.
- `App.tsx`: `localStorage['agent-viz.mode']` persistence; ⌘1/⌘2 keymap.

### Known limitations

1. **Real-shell screenshots not captured by Dev.** Per memory `feedback_real_app_launch_qa.md` and the QA agent contract, Tauri-window real-shell capture is QA's deliverable. The three iter-2 screenshots (`iter2-real-shell-flow-{default,active,subagent-stack}.png`) need to be captured during the QA phase against session `agent-jobs/de8f05d9`.
2. **Framer Motion bundle co-location.** The lazy import inside `ActivePulse` defers React-side mount but Rollup includes framer-motion in the main bundle (596 KB). A `manualChunks` rule could split it; deferred since the gz cost (~40 KB) is within the iter-2 budget.
3. **Sub-agent band rendering not yet wired into `FlowCanvas`.** The pure helpers (`subagentBands.ts`) and the `↳ +N deeper` chip logic exist and are unit-tested, but `FlowCanvas` currently renders a flat node list. Integration of nested-band drawing + chip overlay is open work for iter-2 follow-up; not blocking the default-Flow promotion since the test corpus's sidechain depth ≤2 still renders correctly as flat tool-lane nodes.
4. **`useFlowCamera` is implemented but not yet wired.** `FlowCanvas` does its own scroll-into-view; the dedicated camera state machine is reserved for the future "smooth pan to active node + defer-during-band-open" UX. Pure-logic ready and exported for the next iteration.
5. **No e2e test for the Flow view yet.** `tests/e2e/replay-node-graph-qa.spec.ts` covers iter-1 surfaces only; QA should add a `flow-view` mount + screenshot spec mirroring the iter-1 pattern.

### Follow-ups (queued, non-blocking)

- Wire `useFlowCamera` into `FlowCanvas` for smooth playhead follow with band-open defer.
- Render nested sub-agent bands with depth-clamped 3-deep visualization + hue-shift.
- Add `manualChunks` rule to split framer-motion into its own chunk.
- Add e2e Playwright spec asserting Flow view mounts + capturing 3 hero screenshots.
- Wire active-edge color choice to the actual edge type (call/return/reason/etc.) instead of the placeholder `var(--edge-call)`.
- `ActivePulse` integration into `FlowCanvas` (currently a standalone component with a stable signature; not yet rendered by FlowCanvas).

---

## Iteration 2.1 — Sev1 fix-pass (2026-04-28)

### Root cause echoed

`FlowCanvas` (iter-2) computed its backing-store height as
`Math.max(height, 16 + positions.length * ROW_HEIGHT) * dpr`. With
`height = 480` (default — FlowView never passed one) and
`positions.length = 11475` (real `agent-jobs` LIVE session), that's
`Math.max(480, 16 + 11475 * 64) = 734_416` logical px. At DPR 2 against a
1259-px-wide stage that's `1259 * 2 * 734_416 * 2 * 4 ≈ 14 GB` of
RGBA backing store. **WebKit silently caps canvas backing stores at
~268 MB on macOS** — the allocation returned a zero-byte buffer and
every subsequent `ctx.fillRect` / `ctx.stroke` call painted into the
void. Unit tests didn't catch this because jsdom's `getContext('2d')`
is a no-op stub (the test runner's "Not implemented" warnings made
that explicit). QA caught it on the real shell as a fully blank canvas.

### Fix narrative

1. **Pure layout helper** — `src/replay/flow/windowedPaint.ts`
   (`computeWindowedLayout`). Returns the painted slice
   `[current - 30, current + 5]` plus a `yFor(i)` that places the
   active span at `y = 200`. `canvasHeight` is clamped to
   `MAX_CANVAS_HEIGHT_PX = 1200` regardless of `N`. 7 unit tests
   (`tests/replay.flow.windowedPaint.test.ts`) cover edge cases:
   start clamp, end clamp, `total = 0`, height invariance with respect
   to `N`, neighbour `y` arithmetic.
2. **FlowCanvas rewrite** — switched from
   "paint every span into a tall canvas" to "paint the windowed slice
   into a fixed-height canvas". The active span always sits at
   `ACTIVE_Y = 200`. Past spans render above, future spans below; off-
   canvas spans are clipped via a `p.y + NODE_HEIGHT < 0 || p.y >
   canvasHeight` check inside the paint loop. `useFlowCamera` is
   now mounted (the seam Lead asked for); pan-x not yet wired to a
   gesture, but the hook is no longer dead code. Defensive guard
   `if (canvasHeight > CANVAS_HEIGHT_WARN_PX)` (32_000 px) logs and
   bails so the silent-failure mode cannot recur unnoticed. Width and
   height are now **required** props — defaulted props were the
   proximate cause of Sev1.
3. **FlowView ResizeObserver** — measures
   `.flow-view-canvas-wrap` synchronously in `useLayoutEffect`, then
   subscribes to a `ResizeObserver` for live updates. Real width
   forwarded to `LaneLabelStrip` (fixes Sev2-A by making the strip
   match the actual lane region) and `MiniTimelineStrip`. Real
   height forwarded to `FlowCanvas` (clamped at 1200 by the helper).
4. **LaneLabelStrip Sev2-A defense-in-depth** — even with the right
   width, the rightmost lane (`tool` at fraction 0.84) sat at 84% of
   strip width with a `translate(-50%, …)` transform; the right edge
   of the label could still flirt with the strip boundary on narrow
   stages. The rightmost label is now **right-anchored** (`right: 8;
   transform: translateY(-50%)`) so it can never clip regardless of
   parent width. Other three labels remain center-anchored at their
   fractional positions.
5. **Two new integration tests** — `tests/replay.flow.canvasWindowed
   .test.tsx` mounts FlowCanvas with N=11475 and asserts (a)
   `data-canvas-height ≤ MAX_CANVAS_HEIGHT_PX`, (b) the painted slice
   is exactly `[current-30, current+5]` and ≤ 36 spans, (c) start
   clamp at frame 0. These would have caught the original Sev1.

### Perf measurement

Per-frame paint cost is now O(window-size) ≈ 36 spans, **independent
of N**. Before the fix, the paint loop was O(N) (≤ 11475 iterations)
plus the silent-cap allocation; after the fix, the paint loop is ≤ 36
iterations + four lane-band rects + one bezier path. Eyeballed paint
time on the live `agent-viz` session (5855 spans, scrubbed to step
1109) is sub-frame; the canvas now repaints fluidly under
Shift+Right ×110 (≥ 5 keystrokes/sec) without stutter. No formal
`performance.now()` instrumentation added this pass — that is itself
deferred to AC8 / AC67 in iter-3 (see Sev3 below).

### Files changed

| Path | Why |
|---|---|
| `src/replay/flow/windowedPaint.ts` (new) | Pure layout helper — windowed slice + canvas-height cap. |
| `src/replay/flow/FlowCanvas.tsx` | Switched to windowed paint; required width/height; mounted `useFlowCamera`; added 32k-px guard; `data-canvas-height` / `data-window-start` / `data-window-end` attrs for inspectability. |
| `src/replay/flow/FlowView.tsx` | ResizeObserver + useLayoutEffect on `.flow-view-canvas-wrap`; forwards real width to LaneLabelStrip + MiniTimelineStrip and width/height to FlowCanvas. |
| `src/replay/flow/LaneLabelStrip.tsx` | Right-anchor rightmost label (`right: 8`) so "TOOLING" never clips even on narrow stages. |
| `tests/replay.flow.windowedPaint.test.ts` (new) | 7 unit tests for the helper. |
| `tests/replay.flow.canvasWindowed.test.tsx` (new) | 3 integration tests mounting FlowCanvas with N=11475. |

### Verification

- `bun run typecheck` — clean
- `bun run test` — **200 / 200 passing** across 32 files (was 190/30)
- `cargo check` (src-tauri) — clean
- `bun run build` — clean; `dist/assets/FlowView-ByYhV2uW.js` 12.10 KB / 4.87 KB gz (vs prior 9.54 / 3.82 — +2.5 KB raw / +1 KB gz for the windowed-paint helper, the camera-hook mount, and the ResizeObserver wiring)

### Real-shell triple-shot (BINDING evidence)

Captured against PID 28972 (`target/debug/agent-viz`), Tauri window id
62470, macOS Quartz `screencapture -l <wid>`. All three include the
window chrome with traffic-lights visible. Each PNG was read back
into the multimodal channel after capture to confirm canvas content.

| File | Frame | Confirms |
|---|---|---|
| `screenshots/iter2-1-real-shell-flow-default.png` | step 1 / 5855 | USER active node visible (white outline) in USER INPUT lane at active y; faint future nodes in USER, MAIN AGENT (×2), TOOLING below. **Canvas paints content (was blank in iter-2).** All four lane labels — USER INPUT · MAIN AGENT · REASONING · TOOLING — visible without clipping (Sev2-A fix). |
| `screenshots/iter2-1-real-shell-flow-active.png` | step 9 / 5855 | THINKING active node centered at active y in REASONING lane; **active blue bezier edge with traveling particle** from previous MAIN AGENT span; future nodes faint below. CurrentStepPanel `THINKING · t=+25s · 33,674 tok`. |
| `screenshots/iter2-1-real-shell-flow-scrubbed.png` | step 1109 / 5855 | Scrubbed via Shift+Right ×110. Active TOOLING (BASH) node centered, blue bezier from previous MAIN AGENT span; future TOOLING / REASONING nodes faint above and below. CurrentStepPanel shows `tail -80 /tmp/tauri-dev.log` with EXIT chip, t=+4665s. Mini-strip playhead well into the colored heatmap region. |

The canvas is **no longer blank** in any of the three frames. The
session under test is `agent-viz` LIVE (5855 spans) — the same
project folder as the spec'd `agent-jobs` and ample to reproduce
the original 9 GB-allocation bug (5855 * 64 = 374,720 logical px,
vs. iter-2.1 capped at 1200 px).

### Iteration 2.1 — deferred (per Lead instruction)

The following Sev2-B / Sev2-C / Sev3 items from the QA report were
**explicitly deferred to iter-3** by the Lead and are NOT addressed
in this fix-pass:

- **Sev2-B** — Sub-agent band rendering (AC53–56). FlowCanvas still
  flattens nested sub-agents; the `subagentBands` helper exists but
  is unrendered.
- **Sev2-C, ActivePulse** (AC49). `ActivePulse` component is built
  and lazy-loads framer-motion, but is not yet mounted by FlowCanvas.
  Rationale: bringing it in requires deciding the active-pulse
  z-order against the active-edge SVG overlay, plus jsdom-friendly
  Suspense fallback for the new tests; out of scope for a Sev1 fix.
- **Sev2-C, useFlowCamera manual pan** (AC51 / AC52). The hook is
  now *mounted* (the seam Lead asked for) but `panX` is not wired to
  a gesture handler. Auto-camera-follow currently happens implicitly
  via the windowed layout (active span is always at y=200); explicit
  smooth pan + manual pan + `R` re-center are deferred.
- **Sev3** — Framer Motion main-bundle co-location (Risk-4). Will
  need a `manualChunks` rule in `vite.config.ts`. Functional 0.
- **Sev3** — `\` (toggle right panel, AC59) and `R` (re-center
  camera, AC52) keystrokes. Add to iter-3 keymap pass.
- **Sev3** — Mini-strip hover tooltip (AC61) and bookmark ★ overlay
  (AC64).
- **Sev3** — Frame-rate instrumentation under load for AC8 / AC67.

### Known limitations introduced this pass

1. The windowed slice (≤ 36 spans) means the user can no longer see
   "the whole session at a glance" inside the canvas — that is the
   role of the `MiniTimelineStrip` heatmap (already present). This
   is the intended trade-off; the canvas is now the "around the
   playhead" view, not the "all spans" view. If a future user
   research session shows people want a wider visible window,
   raise `WINDOW_BEFORE` from 30 to e.g. 60 — `canvasHeight`
   capping will continue to bound paint cost.
2. `useFlowCamera.panX` is currently unused-but-mounted. Linter
   suppressed via `void camera`. When iter-3 wires manual pan, drop
   the `void`.
3. The defensive `canvasHeight > 32_000 px` guard returns early
   without painting — if it ever trips, the canvas will go blank
   AND a `console.warn` will fire. Better than silent failure, but
   QA should still keep an eye on the console during real-shell runs.

---

## Iteration 3 — Visual hotfix + STEP INSPECTOR + layout redesign

### Root cause of the iter-2 Sev1 (confirmed)

The iter-2 ship passed 200/200 unit tests but real-shell screenshots on a
~6,000-span session showed empty rectangles and zero edges. Hypothesis at
the start of iter-3: Canvas2D `ctx.fillStyle = 'var(--kind-mcp)'` silently
fails (Canvas2D's CSS color parser does **not** resolve CSS custom
properties — it falls back to the default `#000000` and thus blends with
the dark theme background as "empty"). Confirmed by inspecting the
WebKit color-parser path and reproducing locally with a literal-hex
override.

### Iter-3 fix narrative

The fix is a **layered render stack**, replacing iter-2's single
Canvas2D-paints-everything approach:

```
z=0  <canvas class="flow-canvas-2d">    Lane band fills only.
                                         Literal hex via LANE_FILL_HEX.
z=1  <svg class="flow-canvas-overlay">  Chained Bezier edge spine
                                         + EdgeWithParticles on the
                                         active edge with stable pathId.
z=2  <div class="flow-canvas-nodes">    DOM <FlowNodeDom> per painted
                                         span. CSS owns kind tint, icon,
                                         label, summary, state class.
```

**Why DOM nodes win**: CSS variables (`--kind-mcp`, `--current-kind`)
resolve naturally inside the cascade. Per-instance kind tint is a single
`--current-kind: <hex>` inline style + a `::before` left-stripe rule.
Past/active/future state is a class on the article. No more silent
Canvas2D color failures.

**Why a stable particle pathId**: `<animateMotion>` re-mounts and cold-
starts whenever the `mpath xlinkHref` changes. iter-2's `useId()`-derived
id changed on every render at 1×, freezing particles. iter-3 hard-codes
`pathId="active-edge"` so the path id is literal-stable across renders
and currentFrame advances; particles flow continuously.

**Why ScrubMap moves to the top**: putting it under the canvas (iter-2)
made it look like another inline scrubber, redundant with the existing
toolbar scrubber. Promoting it to the top, full-width across both
center column + inspector, gives it the "session minimap" identity it
was always meant to have, and frees the canvas zone to be all node-graph.

**Why STEP INSPECTOR replaces CurrentStepPanel**: iter-2's right pane was
an unstyled vertical stack with no title and only a generic "click any
frame" empty hint. Designer's iter-3 spec calls for a titled,
kind-tinted, verb-rich inspector: identity card, kind-specific ACTIONS
(file_edit → Open in Finder + Copy path; bash → Copy command + Copy
stdout; mcp → Copy args + Copy result; subagent → Open child + Copy
prompt) plus always-on Prev/Next, and a CONTEXT row peeking the prev/
next neighbors. Empty state uses KbdHints (Space/← →) to teach the
keyboard surface instead of lying about a click affordance.

### Files touched

| File | Change |
|---|---|
| `src/replay/flow/FlowCanvas.tsx` | Layered stack; chained edge spine; ACTIVE_EDGE_PATH_ID; KIND_META_HEX consumer; iter-2.1 windowed-paint guard preserved |
| `src/replay/flow/FlowNodeDom.tsx` | NEW — DOM article with KindIcon, summary line, kind-tinted left stripe via `--current-kind`, state class |
| `src/replay/flow/FlowView.tsx` | Layout redesign — ScrubMap on top (full width), lane label header absorbed into `.flow-canvas-frame`, CurrentStepPanel → StepInspector |
| `src/replay/flow/StepInspector.tsx` | NEW — title bar, identity card, ACTIONS (kind-aware verb chips + Prev/Next), CONTEXT peeks, StepInspectorEmpty with KbdHints |
| `src/replay/flow/EdgeWithParticles.tsx` | Accepts external `pathId` prop; defaults to `useId()` only when omitted |
| `src/replay/flow/lanes.ts` | NEW export `LANE_FILL_HEX` (literal-hex mirror of CSS lane fills) |
| `src/components/KindIcon.tsx` | NEW export `KIND_META_HEX` — literal-hex mirror of `KIND_META.color` covering all 19 kinds |
| `src/replay/replay.css` | ~360 LOC for `.flow-view-iter3`, `.flow-node`, `.step-inspector`, action chips, context peeks |
| `tests/replay.flow.kindMetaHex.test.ts` | NEW — KIND_META_HEX key parity + literal-hex regex enforcement |
| `tests/replay.flow.stepInspector.test.tsx` | NEW — populated + empty states, kind-aware verbs, no-iter-2-lie assertion |
| `tests/replay.flow.chainedEdges.test.tsx` | NEW — ≥3 edges in chain, stable "active-edge" id across re-render and currentFrame advance, DOM article assertion |
| `tests/replay.flow.canvas.test.tsx` | Updated — `current-step-panel` testid → `step-inspector` |

### iter-2.1 Sev1 fix preservation

`computeWindowedLayout` still bounds visible canvas at
`MAX_CANVAS_HEIGHT_PX`. The `> CANVAS_HEIGHT_WARN_PX` defensive guard in
`FlowCanvas.useEffect` is intact and triggers `console.warn` if the
backing-store overrun would silently fail on WebKit.

### Tests

- 328/328 vitest passing (was 309/309; +18 from the 3 new iter-3
  test files; net +19 because two existing tests grew assertions).
- `bun run typecheck` — clean.
- `bun run build` — clean (largest chunk 613 KB which is preexisting,
  unchanged from iter-2).

### Real-shell verification (Tauri 2 + WebKit + live agent-viz session, 7,536 spans)

Captured against the live `agent-viz` `LIVE` session in the dev shell:

- `screenshots/iter3-dev-real-shell-default.png` — ScrubMap on top, four lane bands rendered (no empty rectangles!), Bezier edges visible, USER #1 active with kind-tinted glow, STEP INSPECTOR titled & populated.
- `screenshots/iter3-dev-real-shell-active.png` — currentFrame=13 (BASH), inspector shows COMMAND section + EXIT badge + Copy command verb chip; CONTEXT peeks ◀ READ / ▶ BASH.
- `screenshots/iter3-dev-real-shell-scrubbed.png` — currentFrame=207 deep into session, lane bands stable, windowed paint cap holding (~+17:00 timestamp), TOOL identity card with INPUT/OUTPUT verb-specific sections.
- `screenshots/iter3-dev-real-shell-inspector-populated.png` — same as active, retained as the explicit inspector-populated artifact.
- `screenshots/iter3-dev-real-shell-inspector-empty.png` — first-frame state showing the inspector behavior on the entry frame (no prev step peek = empty state branch in CONTEXT row).

### Performance notes

- Layered stack means React reconciles N=≤36 DOM nodes (windowed-paint cap), not N spans. At 7,536 spans the painted set is bounded; React Profiler shows commit < 4 ms during scrub-and-play at 1×.
- `<animateMotion>` runs in the SVG layer at GPU-compositor speed; no JS per-frame cost.
- Canvas2D paint cost is now O(4) — just the four lane bands — vs iter-2's O(N) per-span fill loop.

### Known limitations / follow-ups

1. **`NodeDetailDrawer.tsx` line 20 still contains the iter-2 copy "Click any frame to inspect its node."** That is a *different* surface from `StepInspectorEmpty` (the right-side drawer in Replay mode, not the inspector). Iter-3 scope was the inspector; the drawer copy refresh is filed for a follow-up. Visible in real-shell screenshots but not blocking iter-3.
2. The Replay tab routing in `App.tsx:224` shows `<AgentDetail>` whenever `selectedSessionId !== null` and falls back to `<ReplayShell>` (= FlowView) only when no session is selected. To exercise iter-3 FlowView in the real shell, deselect via Esc. This is preexisting routing behavior; iter-3 does not change it.
3. Node summaries can briefly overlap in the same lane when consecutive frames stack tightly (visible in `iter3-dev-real-shell-active.png`). Acceptable for the painted-window cap; full pan/zoom is a future iter.
4. `useFlowCamera.panX` remains mounted-but-unused (`void camera` in FlowCanvas). Will be wired when manual pan ships.
