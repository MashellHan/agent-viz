# flow-layout-redesign — v0.4.3 / iter-1

> Holistic redesign of the Flow page (the app's default surface). Fixes visual
> primitives, kills the duplicate right panel, and gives the right column ONE
> coherent identity that survives across all three top-level modes.
>
> Written by PM 2026-04-28 in response to user dogfood feedback (verbatim, in
> Chinese): "修复现在[Image #5] flow里面的问题 可视化问题,要整体设计当前页面的
> 布局 ,包括右侧的pannel 不知道干嘛用的." Translation: fix Flow's visualization
> bugs, redesign the whole page layout, and clarify the right panel — the user
> cannot tell what it is for.
>
> No image was attached this turn. The "[Image #5]" reference is to an earlier
> conversation we cannot see. PM worked from the current Tauri-shell screenshot
> at `docs/features/replay-node-graph/screenshots/iter3-qa-real-shell-default.png`
> (the latest shipped state) and from a direct read of FlowView, FlowCanvas,
> ReplayShell, RightPane, and App.tsx.

---

## 1. Problem

The Flow tab is the **default landing surface** of agent-viz (per
`replay-node-graph` iter-2 decision: ⌘1 Replay > Flow). It is therefore the
3-second trust test for the entire product. On the current iter-3 build that
test fails for three independent reasons.

### 1.1 Flow canvas visual primitives are broken on real data

Reading the current iter-3 real-Tauri-shell screenshot of a 1,609-span session
against `src/replay/flow/FlowCanvas.tsx` and `FlowView.tsx`:

- **Lane bands are nearly invisible.** `LANE_FILL_HEX` paints 4 vertical
  washes onto a `<canvas>` at z=0, but in `iter3-qa-real-shell-default.png`
  the bands read as one near-uniform dark rectangle. The user cannot perceive
  the four-lane structure (USER INPUT / MAIN AGENT / REASONING / TOOLING)
  without reading the lane label header — the visual affordance is missing.
- **Node labels are clipped** at the left edge of the USER INPUT lane. In the
  hero screenshot we see `…and-m…`, `the **…`, `sourc…` — three of the four
  visible nodes have truncated text. `FlowCanvas.tsx:189` clamps width to
  `Math.min(220, Math.max(120, p.laneWidth - 16))` and positions the node at
  `LANE_X_FRACTIONS[lane] * width` (lane *center*), so a node centered at the
  USER INPUT lane center bleeds off-screen on the left because half its width
  exceeds the lane center's x-coordinate.
- **TOOLING column is empty** in the visible window even though the session
  has tool calls; only USER + a single SKILL/TOOL pair render in the lower
  half. The windowed-paint algorithm (`computeWindowedLayout`) drops nodes
  outside the active window without giving the user any cue that "more spans
  exist below" — there is no scroll affordance, no count, no overflow glyph.
- **Connector edges are weak.** `EdgeWithParticles` only animates the *active*
  edge; all other edges render at `opacity: 0.35`. With only one edge ever
  active and the others being thin gray Bezier curves on a dark background,
  the chain reads as disconnected dots, not a flow.
- **Dead canvas space.** With 4–7 nodes on screen and a viewport that fits
  ~12 rows, the canvas paints mostly empty lane band against empty lane band.
  The user sees a mostly-blank page.

### 1.2 Two right panels collide

`src/App.tsx:331-337` mounts `<ReplayDrawerHost>` in `.right-pane-host` whenever
`centerMode === 'replay'`. Inside the center column, `FlowView.tsx:132` *also*
mounts `<StepInspector>` on the right edge of the canvas frame. The result, as
visible in the hero screenshot:

- A 380-px-wide titled "STEP INSPECTOR" card sits inside the center column,
  filled with the active step's command-message text.
- A SECOND, ~480-px-wide column to the right of that shows "Click any frame
  to inspect its node. Esc closes the drawer." — empty and explicit-purpose.

Two right panels claim the same conceptual slot. The user sees them
side-by-side and concludes (correctly) that the page is incoherent. This is
the root cause of "不知道干嘛用的" — the *purpose* is undermined by the
*duplication*, not by the label.

### 1.3 The right panel has no cross-mode identity

`src/App.tsx:331-337` swaps the right column based on mode:

- `centerMode === 'replay'`  → `<ReplayDrawerHost>` (span detail)
- `centerMode === 'swimlane'` → `<RightPane session={selected}>` (session metadata + virtualized span list)
- `centerMode === 'overview'`  → `<RightPane session={selected}>` (same)

The two components share zero design vocabulary. A user moving between
modes sees a different right column each time, with no continuity of selection
state. There is no answer to "I just clicked this thing in the canvas; show me
its details on the right" that holds across modes.

---

## 2. User & Use Case

**Persona:** Power dogfooder reviewing their own Claude Code sessions
(historical or live), 1k–6k spans typical, often switching between
"watch this one session play out" and "scan all parallel sessions" within
the same minute. This is the only persona the current product is built for
and the only one PM is optimizing for in v0.4.x.

**Scenarios this redesign must cover:**

1. *Cold open* — user launches the app, the Flow tab is selected, the
   most-recent session is auto-selected. The user must understand within
   3 seconds: "this is one session of 1,609 steps, currently paused at
   step 1, and the right column will tell me about whatever step I focus
   on." Today the user instead sees a near-empty canvas, two right panels,
   and clipped labels.
2. *Scrub through a session* — user drags the scrub strip. Each scrub tick
   should update both the canvas (camera follows current step) AND the
   right column (whatever is selected updates in lockstep). Today the
   StepInspector inside FlowView updates; the outer ReplayDrawerHost stays
   empty until the user clicks a node.
3. *Pivot to swimlane and back* — user hits ⌘2 to scan parallel sessions,
   spots an interesting one, clicks it, ⌘1 back to Flow. Today the right
   column reverts to a different component (`RightPane`) on ⌘2 and back to
   `ReplayDrawerHost` on ⌘1, breaking spatial continuity.
4. *Click any node to inspect* — clicking a node should populate the right
   column with full detail (input, output, kind-specific renderers, copy
   buttons) without disturbing playback. Today this works only inside
   ReplayDrawerHost; the StepInspector is auto-following only.

---

## 3. Proposed Behavior

### 3.1 Layout (top-level, all three modes)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ ┌───────────┬───────────────────────────────────────────────┬──────────────┐ │
│ │ left-pane │  center-pane (mode-specific)                  │  inspector   │ │
│ │           │  ┌─ ModeTabs (⌘1 Replay │ ⌘2 Swim │ ⌘3 Over) ┐│  (single,    │ │
│ │ Sessions  │  │  ⌘1 Replay variant:                       ││   unified,   │ │
│ │  (active/ │  │   ┌── ReplayToolbar ──────────────────┐   ││   identity-  │ │
│ │   idle/   │  │   ├── ScrubStrip (full width) ────────┤   ││   stable     │ │
│ │   ended)  │  │   ├── lane labels (header) ───────────┤   ││   across     │ │
│ │           │  │   └── FlowCanvas (lane bands+nodes)   │   ││   all 3      │ │
│ │           │  │  ⌘2 Swimlane variant:                 │   ││   modes)     │ │
│ │           │  │   └── Swimlane                        │   ││              │ │
│ │           │  │  ⌘3 Overview variant:                 │   ││              │ │
│ │           │  │   └── AgentIsland / Overview          │   ││              │ │
│ │           │  └───────────────────────────────────────┘   ││              │ │
│ └───────────┴───────────────────────────────────────────────┴──────────────┘ │
│                                  Footer                                      │
└──────────────────────────────────────────────────────────────────────────────┘
```

Key constraints:

- The inspector lives in the page shell (`App.tsx`'s `.right-pane-host`),
  NOT inside `FlowView`. We delete `<StepInspector>` from `FlowView.tsx` and
  delete `<ReplayDrawerHost>` from `App.tsx`. Replace both with one
  `<Inspector>` component.
- The inspector is the SAME React component in all three modes. Its content
  is driven by a single store atom: "what is currently selected." Selection
  source rotates by mode (Flow node, Swimlane lane, Overview agent card)
  but the inspector's chrome (header, body slots, action row) never changes.
- Inspector default width: 380 px. Resizable by drag-handle (320–520 range).
  Collapsible to a 32-px rail showing only the kind icon of the current
  selection (toggle: ⌘B). Collapse state persists per device.

### 3.2 Inspector identity

Rename "Step Inspector" → simply **"Inspector"** with a contextual subtitle:

- Flow mode + a span selected → subtitle "Step 5 of 1,609 · SKILL"
- Flow mode + nothing selected → subtitle "Auto-following · step 5"
  (always shows current frame, never empty)
- Swimlane mode + a session selected → subtitle "Session · agent-viz"
- Overview mode + an agent card selected → subtitle "Agent · main"
- Nothing selected anywhere → subtitle "Pick anything to inspect" with a
  short illustrated empty state, NOT a wall of text

The inspector body is composed of slots, in this order:

1. **Header card** (kind-tinted, 1 line): icon + kind + ordinal (Flow mode) /
   session name (Swimlane) / agent role (Overview)
2. **One-line summary** (truncates at the right edge with hover tooltip)
3. **Primary content** — kind-aware renderer:
   - text (USER, ASSISTANT, SYSTEM): markdown-rendered, scrollable
   - tool_call / mcp_tool_call / skill_invoke: input args (JSON) + result
   - file_edit / file_write: unified diff (existing
     `react-diff-viewer-continued` from replay-node-graph)
   - thinking: collapsible reasoning block
   - subagent_dispatch: compact card linking to the child session (existing
     cross-session-nav handler from ReplayShell stays intact)
4. **Actions row** — 2–4 verb buttons, kind-appropriate: Copy text,
   Copy as JSON, Open in Finder (file_*), Open child session (subagent_*),
   Bookmark
5. **Context peek** — prev step / next step one-line summaries with arrow
   buttons that move the playhead by ±1 (Flow mode only)

### 3.3 Flow canvas visual fixes

These are the MUST-FIX items that resolve § 1.1.

- **Lane bands made visible.** Switch from `LANE_FILL_HEX` (currently four
  near-identical dark fills) to a tint scale where adjacent lanes differ
  by ≥6% perceptual luminance, with a 1-px inner-edge separator at the
  lane boundary in `--surface-3`. Light theme uses warm-tinted bands
  (USER cool blue, MAIN warm gray, REASONING violet, TOOLING amber);
  dark theme uses the same hues at lower saturation. Designer locks
  exact hex in 02-design.md.
- **Lane labels on every render.** Move `LaneLabelStrip` from a separate
  28-px row above the canvas into a sticky in-canvas header (z=3, top: 0,
  background = lane band tint at 90% opacity). Always visible while the
  user scrolls.
- **Node labels never clip.** Compute node x-anchor as
  `clamp(lane_left + 8, lane_center − w/2, lane_right − w − 8)` instead
  of `lane_center − w/2`. Add a 4-px inner padding before truncation. If
  the label still overflows after truncation, append a "…" ellipsis and
  expose the full text on hover (200 ms tooltip).
- **Edges legible.** Render the entire chain at `opacity: 0.55` (up from
  0.35), stroke width 1.25 px (up from 1), color = blend of from/to
  kind colors. The active edge stays at 1.5 px + particles. Add a 1-px
  shadow under each edge for contrast on light theme.
- **Empty space gets a purpose.** When the visible window has < 6 nodes,
  the canvas shows a faint horizontal "ruler" of step ordinals at lane
  boundaries (0, 250, 500, …, 1609). Gives the user a sense of scale
  without crowding content.
- **Out-of-window cue.** Above-window and below-window are indicated by a
  4-px gradient band at the top/bottom of the canvas with the count
  ("+ 1,605 below") in t-meta type. Clickable to scroll-to-end.
- **Density is honest.** When > 200 nodes are in the window, switch to
  "compact" auto: node height 32 px, label-only (no summary). User can
  override with `[ / ]` keys (existing density toggle).

### 3.4 Selection model

One selection atom in `useReplayStore`:

```ts
type Selection =
  | { kind: 'span'; sessionId: string; spanId: string }
  | { kind: 'session'; sessionId: string }
  | { kind: 'agent'; sessionId: string; agentId: string }
  | null;
```

Mode-specific selection sources:

- Flow: clicking a node (or auto-follow tracking the current frame) sets
  `{ kind: 'span', spanId: ... }`
- Swimlane: clicking a lane sets `{ kind: 'session', sessionId: ... }`
- Overview: clicking an agent card sets `{ kind: 'agent', agentId: ... }`

**Selection survives mode switches.** ⌘2 from a Flow span selection keeps
the span's parent session highlighted in Swimlane; ⌘1 back restores the
span selection (auto-follow resumes if user had it on). Persists in
sessionStorage under `agent-viz.selection`.

Auto-follow toggle (existing `L` key): when on, Flow's selection is the
current frame; turning it off freezes selection on whatever was clicked.

### 3.5 ScrubStrip placement

Iter-3 already moved the scrub strip to the top. Keep that. But:

- Make it span the full width of the **center column only** (not the
  inspector). Today it spans both, which makes the page feel like one
  giant horizontal stripe even when the inspector is collapsed.
- Add tick marks every 100 steps + a current-step pill that floats above
  the cursor on hover.

### 3.6 Mode tabs

Today: `<ModeTabs>` shows "Replay | Swimlane" only. Overview (⌘3) was added
in `agent-overview-island` but is not surfaced in the tab strip on the
shipped build (the screenshot confirms this regression). Restore Overview
as a third tab. Order: Flow (⌘1) | Swimlane (⌘2) | Overview (⌘3). Rename
"Replay" → "Flow" everywhere user-visible (the tab, the toolbar, keyboard
hints in the footer); the `centerMode` enum value can stay `'replay'` for
code stability.

### 3.7 Cross-mode footer

The footer (App.tsx:338-355) currently lists keyboard shortcuts for the
active mode. Keep mode-specific hints, but add an always-visible
"Selection: <one-line>" segment so the user always sees what the inspector
will show.

---

## 4. Acceptance Criteria

> All ACs must be verified on a real Tauri shell launch against a session
> with ≥ 1,000 spans (per the QA-discipline rule established in
> `replay-node-graph` iter-3). Playwright/jsdom is supplementary only.

### 4.1 Layout (10)

- [ ] AC1. There is exactly one right column on every mode (Flow / Swimlane / Overview). No two-panel collision is observable on any frame.
- [ ] AC2. The right column is rendered by ONE component file (`<Inspector>`); both `StepInspector` and the dual `ReplayDrawerHost` mount inside `App.tsx` are deleted.
- [ ] AC3. Inspector default width is 380 px; user can drag-resize 320–520 and the value persists per device under `agent-viz.inspector.width`.
- [ ] AC4. ⌘B toggles inspector collapse; collapsed state shows a 32-px rail with the kind icon of the current selection; persists under `agent-viz.inspector.collapsed`.
- [ ] AC5. ModeTabs shows three tabs in order: Flow, Swimlane, Overview. The shipped build's missing Overview tab is restored.
- [ ] AC6. Keyboard ⌘1 / ⌘2 / ⌘3 switch tabs without disturbing inspector selection.
- [ ] AC7. The Flow scrub strip spans only the center column (not under the inspector). Inspector collapse → expand does not change the scrub strip's pixel range.
- [ ] AC8. Footer shows a "Selection: …" one-line segment that updates in lockstep with the inspector header.
- [ ] AC9. The page still passes the existing Playwright e2e suite (no regressions in `tests/e2e/`).
- [ ] AC10. On cold open with no session selected, inspector reads "Pick anything to inspect" with the illustrated empty state. Not blank.

### 4.2 Inspector identity (8)

- [ ] AC11. Inspector header shows kind icon + kind label + contextual subtitle as specified in § 3.2 for each (mode, selection) pair.
- [ ] AC12. Selection survives ⌘1 ↔ ⌘2 ↔ ⌘3. Specifically: select span S in Flow → ⌘2 → parent session of S is highlighted in Swimlane → ⌘1 → S is re-selected. Persists in sessionStorage under `agent-viz.selection`.
- [ ] AC13. Auto-follow ON (Flow): inspector tracks the current frame on every scrub / play tick within 16 ms of the camera moving.
- [ ] AC14. Auto-follow OFF (Flow): clicking a node freezes inspector selection until the user clicks elsewhere or toggles auto-follow back on.
- [ ] AC15. Inspector body uses kind-aware renderer per § 3.2 step 3. Specifically: file_edit shows a unified diff via `react-diff-viewer-continued`; subagent_dispatch shows the cross-session-nav button; thinking is a collapsible block.
- [ ] AC16. Actions row shows 2–4 verb buttons appropriate to the current selection's kind. Always includes Copy text. Never empty.
- [ ] AC17. Context peek (Flow only) shows prev/next step one-line summaries with ← → buttons that move the playhead by ±1.
- [ ] AC18. Inspector content updates without flicker on rapid scrub (no white flash, no layout shift).

### 4.3 Flow canvas visual fixes (12)

- [ ] AC19. The four lane bands are perceptually distinguishable on both light and dark themes. Visual baseline screenshot shows ≥ 6% luminance delta between adjacent bands at lane center.
- [ ] AC20. Lane labels are sticky (always visible) at the top of the canvas while the user scrolls inside the lane area.
- [ ] AC21. No node label clips at the canvas left edge on a 1-lane-wide first column. Validated by capturing a session whose first 5 spans land in USER INPUT.
- [ ] AC22. All edges in the visible window are legible (opacity ≥ 0.55, stroke ≥ 1.25 px). Active edge remains distinguishable from non-active.
- [ ] AC23. When < 6 nodes are in the visible window, an ordinal ruler is rendered at lane boundaries (0, 250, 500, ..., total).
- [ ] AC24. Above-window and below-window cues with overflow counts ("+1,605 below") are visible whenever there are spans outside the painted window. Click → scroll-to-end.
- [ ] AC25. Density "compact" auto-engages when > 200 nodes are in the window. Manual `[ / ]` overrides remain functional.
- [ ] AC26. Lane labels read: USER INPUT, MAIN AGENT, REASONING, TOOLING (unchanged). No truncation.
- [ ] AC27. The canvas paints an in-window node count and a total span count somewhere visible (proposed: above the scrub strip).
- [ ] AC28. Light theme + dark theme parity verified by side-by-side screenshots; no theme paints lane bands as one uniform color.
- [ ] AC29. Node hit-area is ≥ the visible card; the user does not have to click on text to select.
- [ ] AC30. The iter-3 windowed-paint Sev1 fix (MAX_CANVAS_HEIGHT_PX cap) is preserved; a console.warn fires if a regression pushes canvas height past CANVAS_HEIGHT_WARN_PX.

### 4.4 QA evidence (3, codifies real-shell discipline)

- [ ] AC31. Real-Tauri-shell screenshot at cold open against a ≥ 1,000-span session shows a single right column, lane bands distinguishable, no clipped labels.
- [ ] AC32. Real-Tauri-shell screenshot mid-scrub on the same session shows inspector content matching the current frame and footer "Selection:" line matching the inspector header.
- [ ] AC33. Real-Tauri-shell screen recording (≥ 8 s) shows ⌘1 → click span → ⌘2 → ⌘3 → ⌘1 with selection surviving every transition.

---

## 5. Out of Scope

Deferred items, with rationale:

- **Sticky picture-in-picture mini-map of all 4 lanes always visible.** Cherry-pick proposed in CEO review § "10x check" but adds a fifth UI region. Defer to a follow-up if AC19–AC24 prove insufficient.
- **Resizable left sidebar (Sessions list).** Out of scope — only redesigning the center + right slots.
- **Keyboard-only navigation of the inspector body.** Tab traversal works; full vim-style nav is a separate accessibility feature.
- **Inspector tabs (Span Info / Logs / Profiles à la Datadog).** Single-body suffices for our 19-kind taxonomy; revisit when `catalog-skills-mcp` adds asset-level metadata.
- **Light-theme polish pass.** Lock dark theme as the canonical first; light theme must merely not break (AC28).
- **Animations on inspector content swap.** A simple opacity transition is enough; no shared-element morph.
- **Mobile / responsive layout.** The product is a macOS Tauri shell; not a use case.
- **Reverting to single-mode (collapsing Flow / Timeline / Graph).** The mode toggle stays inside Flow (`F / T / G`); no top-level collapse.
- **Replacing canvas-based rendering with React Flow / D3.** That's a bigger architectural decision; iter-3 already chose layered Canvas+SVG+DOM and that stack is fine for the visual fixes here.

---

## 6. Open Questions

(All filed in `OPEN-QUESTIONS.md`; copied here for visibility.)

- Q-DESIGN-1: Exact lane band hex on light + dark themes (must yield ≥ 6% luminance delta between adjacent bands and read as four distinct surfaces, not as a faint stripe pattern). Designer owns; locks in 02-design.md.
- Q-DESIGN-2: Inspector empty-state illustration (currently no asset; one mushroom-grade illustration would be enough — Designer to spec or punt to a unicode glyph).
- Q-DESIGN-3: Should the inspector header card show the kind color as a left bar, a top bar, or a tinted background? Iter-3 chose tinted background; revisit if the new lane band tints conflict.
- Q-DEV-1: Where does the unified `<Inspector>` component live? Proposed: `src/inspector/Inspector.tsx` with `src/inspector/store.ts` for the selection atom. Dev confirms.
- Q-DEV-2: How do we migrate the existing `NodeDetailDrawer` body renderers (which are kind-aware) into `<Inspector>`'s body slots without duplicating code? Proposed: extract the body renderers into `src/inspector/bodies/<kind>.tsx` and have both NodeDetailDrawer (legacy, deletable) and Inspector consume them. Dev confirms during 03-tech.md.
- Q-DEV-3: Selection persistence: sessionStorage vs an in-memory store atom only? Spec says sessionStorage to survive Tauri webview reloads on dev hot-reload, but if that interferes with the existing `agent-viz.selectedId` localStorage key, prefer in-memory.
- Q-PERF-1: Resizing the inspector should not re-layout the FlowCanvas every frame. Use a ResizeObserver-debounced (100 ms) re-measure. Dev confirms in 03-tech.md.

---

## 7. Priority

**P0 — v0.4.3 hotfix on top of the shipped v0.4.2 (`agent-overview-island`).**

Reasoning:
- The Flow tab is the app's *default surface*. A broken default surface
  fails the 3-second trust test for every new session and every dogfood
  user. This is upstream of every other v0.4.x feature's perceived
  quality.
- The user's verbatim feedback ("不知道干嘛用的") names a specific UX
  failure the existing roadmap items do not address; only this feature
  fixes it.
- All three problems (visual primitives, panel collision, panel identity)
  are observed in the SAME shipped binary the user just dogfooded.
- Cost is bounded: M complexity. Reuses the existing data plane, the
  existing kind-aware renderers from NodeDetailDrawer, the existing
  store. No new IPC, no new parser work.

Sequencing: runs in parallel with the other v0.4.x items in the Now
slice (`replay-node-graph` iter-3, `session-agent-detail`,
`agent-overview-island`). The unified `<Inspector>` directly enables
those features by giving them one right-column surface to write into
instead of three.
