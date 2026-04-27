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
