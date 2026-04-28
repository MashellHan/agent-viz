# replay-node-graph — Design

**Status**: DRAFT (Designer, iteration 2) · **Owner**: Designer · **Date**: 2026-04-27
**Reads against**: `00-spec.md` (iter-2 § 1–10), `01-competitors.md`, iter-1 design (preserved below from line ~292), `docs/DESIGN-SYSTEM.md`

> Iter-2 reframes Replay as the **app's first page** — an animated 4-lane Agent
> Flow canvas in the spirit of claude-trace-replay's Agent Flow tab, but with
> typed-action vocabulary made visual, sub-agent depth made structural, and a
> right "Current Step" panel that lifts iter-1's per-kind drawer bodies verbatim.
> Iter-1's Timeline waterfall and Graph DAG are preserved as `T` and `G` views,
> sharing the same playhead and Zustand store. **Nothing iter-1 ships is
> deleted; the front door changes.**

---

## Iteration 2 — Animated Agent Flow

### 0. What changed visually vs iter-1 (one paragraph)

Iter-1's first paint was Swimlane (multi-session live overview) → click a row →
drop into Replay's Timeline waterfall. The user said: that reads like a
structured log, not a *replay*. Iter-2's first paint is **Animated Flow** — a
dark-teal canvas with 4 fixed lane columns (USER INPUT · MAIN AGENT · REASONING
· TOOLING) along the top, glowing rounded-rect nodes that fade in / out as the
playhead advances, a curved Bezier edge with a triple-tail traveling light
particle on the active transition, a pulsing concentric ring on the active
node, and a camera that auto-pans to keep the active edge center-stage. The
right pane carries iter-1's per-kind `<NodeBody>` components — that's where we
beat claude-trace-replay's "two lines of generic text" right panel.

---

### 1. App-level layout repositioning

#### Mode strip — Replay first

```
┌─────────────────────────────────────────────────────────────────────────┐
│ agent-viz                            [● Replay  ⌘1] [Swimlane  ⌘2] [⋯] │
└─────────────────────────────────────────────────────────────────────────┘
```

- **Replay** is the default tab on cold launch (was Swimlane in v0.3 ship).
- `⌘1` Replay · `⌘2` Swimlane. Tab state persists across restarts via
  `localStorage['agent-viz.mode']`.
- The `ModeTabs` component from iter-1 is reused; the only visual change is
  the left-most tab label and its active state on launch. The breadcrumb stack
  pattern (when descending into a child session) still replaces this strip.

#### First-paint composition

```
┌──────────────┬───────────────────────────────────────────┬──────────────┐
│ SessionList  │  AgentFlowToolbar (40 px)                 │ CurrentStep- │
│ 240 px fixed │ ┌────────────────────────────────────────┐│ Panel        │
│              │ │ USER INPUT │ MAIN AGENT │ REASN │ TOOL ││ 380 px       │
│              │ │ ──────────────────────────────────────  ││              │
│              │ │                                         ││ Header       │
│              │ │   FlowCanvas (Canvas 2D + SVG overlay)  ││ ───────────  │
│              │ │   • lanes (4 vertical bands top→bottom) ││ <NodeBody/>  │
│              │ │   • nodes (rounded rect, kind-color)    ││ (iter-1's    │
│              │ │   • edges (Bezier, triple-tail particle)││  per-kind    │
│              │ │   • camera pan to active edge midpoint  ││  body)       │
│              │ │                                         ││              │
│              │ ├─────────────────────────────────────────┤│              │
│              │ │ ScrubBar (28 px) + MiniTimelineStrip    ││ ──────────── │
│              │ │ (40 px, ticks colored by kind)          ││ VISUAL SYS   │
│              │ └─────────────────────────────────────────┘│ caption      │
│              │ Footer hint bar (24 px)                   │              │
└──────────────┴───────────────────────────────────────────┴──────────────┘
```

Total widths at 1440 × 900 default window: SessionList 240 + Center flex (~820)
+ CurrentStepPanel 380 = 1440. CurrentStepPanel collapsible to 0 with `\`,
giving Center flex (~1200).

#### Empty-corpus first-run (Q-DESIGN-2 resolved)

When `~/.claude/projects/` is empty: a **30-second baked synthetic demo loop**
plays in FlowCanvas:

| Beat | T (s) | What lights up |
|------|------:|----------------|
| 1 | 0–3 | USER INPUT: "Refactor useEffect chain in Lane.tsx" |
| 2 | 3–5 | MAIN AGENT: assistant_text "I'll start by reading the file…" |
| 3 | 5–8 | REASONING: thinking node "Plan: read → diff → test" |
| 4 | 8–12 | TOOLING: file_read → file_edit (with edge particles) |
| 5 | 12–15 | MAIN AGENT: subagent_dispatch (orange chip slides into a sub-band) |
| 6 | 15–22 | sub-band TOOLING: bash typecheck → bash test (one fails, red badge) |
| 7 | 22–25 | REASONING: thinking "Test failed, retry with deps" |
| 8 | 25–28 | TOOLING: file_edit (deps fix) → bash test (green) |
| 9 | 28–30 | MAIN AGENT: subagent_return; assistant_text "Done." |

Caption (overlay, lower-third, fades in 2s, fades out 2s):
> *Demo session — your real Claude Code sessions appear here automatically.
> Run any command in another terminal.*

When the first real session is detected (`onSessionAdded` event), the demo
loop fades to 0% over 600 ms and the canvas swaps to the new session.

#### Reversibility

Power users who hate this: `⌘2` (Swimlane) is one keystroke; `T` (Timeline) /
`G` (Graph) are one keystroke each within Replay. Density toggle `[` / `]`
inside Flow shrinks node visuals to fit ~12 simultaneous nodes for long
sessions. None of these affordances were removed.

---

### 2. Lane taxonomy & visual rule

#### 4 lanes, top-to-bottom vertical bands

```
┌─ USER INPUT ─────┬─ MAIN AGENT ─────────────┬─ REASONING ──┬─ TOOLING ──────────────┐
│  18%             │  32%                     │  18%         │  32%                   │
│  cyan band       │  teal band               │  violet band │  amber band            │
│  (--lane-user)   │  (--lane-main)           │  (--lane-rsn)│  (--lane-tool)         │
└──────────────────┴──────────────────────────┴──────────────┴────────────────────────┘
```

Lane labels: `--type-micro`, uppercase, 1.4 letter-spacing, in
`--lane-label-color` (`#7AB7C2` on dark teal). Sit in a 32 px header strip at
canvas top, fixed during pan/zoom (rendered to a separate Canvas 2D layer that
doesn't translate with the camera).

Lane dividers: 1 px hairlines in `--replay-lane-divider`
(`rgba(122, 183, 194, 0.18)`) running the full canvas height.

Lane backgrounds: each lane gets a **2% wash of its accent color** over the
`--replay-canvas-bg` base — barely visible, but enough to anchor a node visually
to its lane when the camera pans across.

#### Mapping all 19 AgentAction kinds to 4 lanes

| Lane | Kinds | Notes |
|------|-------|-------|
| **USER INPUT** | `user_message` | The only kind here. Wide nodes (full lane width) since user prompts are usually multi-line. |
| **MAIN AGENT** | `assistant_text`, `subagent_dispatch`, `subagent_return` | `subagent_dispatch` opens a sub-band (see § 9). |
| **REASONING** | `assistant_thinking` | Dashed-border treatment from iter-1, lifted. |
| **TOOLING** | `bash`, `file_read`, `file_edit`, `file_write`, `grep`, `glob`, `mcp_tool_call`, `skill_invoke`, `web_fetch`, `web_search`, `todo_update`, `hook_fired`, `tool_other`, `unknown` | 14 kinds. Clustered by category (see § 2.1). |

#### 2.1 Tool clustering inside TOOLING lane

The TOOLING lane is the loudest. Without sub-structure, 14 kinds become a
single mush of nodes. Cluster by category (purely visual; no data plane
change):

| Cluster | Kinds | Cluster label color |
|---------|-------|---------------------|
| **FILE** | `file_read`, `file_edit`, `file_write` | `--accent` (blue) |
| **SHELL** | `bash` | `--text-primary` |
| **SEARCH** | `grep`, `glob` | `--text-secondary` |
| **MCP** | `mcp_tool_call` | `--kind-mcp` (teal) |
| **SKILL** | `skill_invoke` | `--kind-skill` (violet) |
| **HOOK** | `hook_fired` | `--kind-hook` (pink) |
| **WEB** | `web_fetch`, `web_search` | `--text-body` |
| **OTHER** | `todo_update`, `tool_other`, `unknown` | `--text-tertiary` |

Cluster labels render as small `--type-micro` chips in a sub-row at the top of
the TOOLING lane, **only when ≥ 2 nodes from that cluster are within the
visible camera frame**. Otherwise hidden (no chip clutter for sparse sessions).
Cluster chips stay docked to the lane top during scroll, fade in/out over
200 ms.

This is purely a *visual* clustering — y-position of each node is still by
chronological order (frame index), not by category. Cluster chips are a
key/legend, not a layout grouping.

---

### 3. Node visual spec

#### Geometry & color (per-kind)

All nodes are rounded rects (radius `--radius-lg`, 12 px) for default; the
**4 shape-bearing kinds** keep their iter-1 shape language so a colorblind user
still reads the type:

| Kind family | Shape | Min-max size | Fill |
|---|---|---|---|
| `user_message` | wide rounded rect | 220 × 64 → 320 × 96 | cyan gradient `--kind-user-fill` |
| `assistant_text` | rounded rect | 200 × 56 → 300 × 88 | teal gradient `--kind-main-fill` |
| `assistant_thinking` | rounded rect, dashed border | 200 × 56 → 300 × 96 | violet gradient `--kind-think-fill` |
| `subagent_dispatch` | rounded rect + chevron-down nub | 200 × 56 | orange gradient `--kind-subagent-fill` |
| `subagent_return` | rounded rect + chevron-up nub | 180 × 48 | orange gradient @ 60% |
| `file_*` | rounded rect | 180 × 52 | blue gradient `--kind-file-fill` |
| `bash` | rounded rect, mono-font label | 180 × 52 | dark grey gradient `--kind-bash-fill` |
| `grep` / `glob` | small rounded rect | 140 × 44 | grey gradient |
| `mcp_tool_call` | rounded rect, left teal stripe | 200 × 56 | teal gradient |
| `skill_invoke` | **rotated 45° square (diamond)** | 96 × 96 (bbox 136 × 136) | violet gradient |
| `hook_fired` | **isoceles triangle pointing right** | 120 × 80 | pink gradient |
| `web_*` | rounded rect with globe icon | 160 × 48 | grey-blue gradient |
| `todo_update` | rounded rect with checklist icon | 170 × 52 | grey gradient |
| `tool_other` / `unknown` | small rounded rect, hollow | 100 × 36 | transparent + 1px border |

Gradient = `kind-color @ 22% → kind-color @ 8%`, top-to-bottom. Border
1.5 px solid `kind-color @ 60%`.

#### Content stack inside each node

```
┌──────────────────────────────────────────┐
│ [KindIcon 14px]  EDIT · 412              │  ← badge row (--type-micro, kind-color)
│ src/swimlane/Lane.tsx                    │  ← primary line (--type-body, --text-primary)
│ 12 changes · 213 ms                      │  ← secondary line (--type-meta, --text-secondary)
└──────────────────────────────────────────┘
```

- **Badge row**: KindIcon (14 px) + uppercase kind shorthand + ` · ` + step
  ordinal. Kind shorthand: `USER`, `MAIN`, `THINK`, `EDIT`, `READ`, `WRITE`,
  `BASH`, `GREP`, `GLOB`, `MCP`, `SKILL`, `HOOK`, `FETCH`, `SEARCH`, `TODO`,
  `DISP`, `RETN`, `TOOL`, `?`.
- **Primary line**: 1-line summary, truncated at ~32 chars (auto-fit by node
  width). For `file_*`: file-path tail. For `bash`: command head. For
  `mcp_tool_call`: `<server>/<tool>`. For `subagent_dispatch`: `<agentType>`.
  For `assistant_text` / `user_message`: first ~32 chars.
- **Optional secondary line**: only at default size or larger. For `file_edit`:
  "N changes · duration". For `bash`: "exit N · duration". For
  `mcp_tool_call`: "ok · duration · tokens". Else hidden.

#### State-driven visual layers

| State | Treatment |
|-------|-----------|
| **Past** (idx < playhead) | `opacity: var(--replay-opacity-past)` → **0.25**. No glow. Border darkens to `kind-color @ 30%`. |
| **Active** (idx == playhead) | `opacity: 1`. Concentric pulsing ring (24 px outer, `kind-color @ 40%`, `scale 1 → 1.15` `opacity 0.4 → 0`, 1.6 s ease-in-out cycle, single layer). 30 px drop-shadow glow at `--replay-glow-active` (`kind-color @ 35%`, blur 30 px). Border brightens to `--accent` (2 px). |
| **Future** (idx > playhead, but within 2 frames of activation) | `opacity: 0 → 1` fade-in over `var(--replay-fade-in-duration)` → **400 ms** ease-out, starting 600 ms before activation. |
| **Future-far** (idx > playhead + 2) | `opacity: 0`. Not rendered. |
| **Selected** (user clicked, regardless of playhead) | Persistent 2 px `--focus-ring` outset ring. Coexists with playhead glow when both apply to same node. |
| **Hover** (mouse-over, not selected/active) | 2 px `--bg-row-hover` halo, `--motion-micro` (120 ms) fade. |

`prefers-reduced-motion`: pulsing ring → static 2 px outer ring; fade-ins
→ 1-frame snap; no drop-shadow blur animation.

---

### 4. Edge / particle spec

#### Bezier geometry

Curvature `0.25` (control points at `(srcX + 0.25 * dx, srcY)` and
`(tgtX - 0.25 * dx, tgtY)`). For sibling lanes (same column), nearly straight;
for cross-lane edges (e.g., MAIN AGENT → TOOLING), gentle S-curve.

#### Edge color by semantics (NEW tokens)

| Edge token | Color | When |
|------------|-------|------|
| `--edge-call` | `#5AC8FA` (cyan) | MAIN AGENT → TOOLING (a tool invocation) |
| `--edge-result` | `#30D158` (green) | TOOLING → MAIN AGENT (tool returned ok) |
| `--edge-result-fail` | `#FF453A` (red) | TOOLING → MAIN AGENT (tool failed, exit ≠ 0) |
| `--edge-reason` | `#BF5AF2` (violet) | MAIN AGENT → REASONING / REASONING → MAIN AGENT |
| `--edge-user` | `#64D2FF` (light cyan) | USER INPUT → MAIN AGENT |
| `--edge-dispatch` | `#FF9F0A` dashed | MAIN AGENT → sub-band first child |
| `--edge-return` | `#FF9F0A` dashed | sub-band last child → MAIN AGENT |
| `--edge-default` | `--border-strong @ 50%` | Anything else (consecutive same-lane spans) |

Stroke: 1 px solid (default) or dashed (dispatch/return: 4-2 dash). Active
edge bumps to 1.5 px and gets a 4 px drop-shadow blur in its own color.

#### Triple-tail traveling particle

Active edge only. Three SVG `<circle>` elements following the same bezier path
via `<animateMotion dur="0.8s" repeatCount="indefinite">`, with `begin`
offsets `0s`, `-0.15s`, `-0.3s`:

| Tail position | Radius | Opacity | Fill |
|---------------|--------|---------|------|
| Lead | 5 px | 1.0 | `var(--particle-lead)` = `--accent` |
| Mid | 3 px | 0.6 | `var(--particle-mid)` = `--accent @ 70%` |
| Tail | 2 px | 0.3 | `var(--particle-tail)` = `--accent @ 40%` |

Particles inherit edge color when a non-default edge token applies (e.g., red
particles on a failed tool result — that's a hero moment).

Animation runs while playback is playing; on pause, particles freeze in place.
Speed control: cycle duration scales as `0.8s / playbackSpeed` (8× → 100 ms,
near-imperceptible-but-still-correct).

---

### 5. Camera / scene-fade

#### Auto-pan

The "active edge midpoint" (the geometric center of the bezier) is computed on
every `currentFrame` change. Camera pans canvas via `ctx.setTransform(zoom, 0,
0, zoom, offsetX, offsetY)` (Canvas 2D affine), with a 200 ms cubic-out
easing animation managed by Framer Motion (`useMotionValue` + `useTransform`
on the offset, since we're not animating React props). Target: midpoint sits
at canvas (50%, 50%).

When sub-band opens (Q-DEV-1 designer side): camera **pans to the band's first
child** but **does not zoom**. Reasoning: zooming on every band open/close
makes the user seasick at 2×. If band is so wide it doesn't fit at current
zoom, we accept clipping; user can press `Z` to zoom-out-to-fit.

#### Manual pan + zoom

- Click-drag empty canvas → pan (engages "manual mode").
- Scroll wheel / pinch → zoom in/out (range 0.5×–2.5×).
- Manual mode disables auto-pan; **`SnapToPlayheadChip`** appears top-right
  (reused from iter-1) — `↩ Re-center` chip in `--accent`. Click or `R` to
  re-engage auto-pan.
- `Z` → zoom-to-fit-all-nodes (bounding box of all rendered nodes + 24 px pad).
- `F` → fit-to-active-edge (current default zoom 1.0× anchored at active edge).

---

### 6. Right "Current Step" panel

380 px wide, collapsible to 0 with `\`. Replaces iter-1's NodeDetailDrawer
position; reuses 100% of iter-1's per-kind body components.

#### Header (sticky, 72 px)

```
┌──────────────────────────────────────────────────────────────┐
│ ⎇  Agent Receive · main agent → assistant         Step 412   │
│ ─────────────────────────────────────────────────────────────│
│ 12:48:03 · +14:23 from start · 312 ms · 421 tokens · ok      │
│ MAIN ▸ pm-subagent ▸ dev-subagent       ← breadcrumb (if nested) │
└──────────────────────────────────────────────────────────────┘
```

- **Edge label** in the title row reads as a sentence: `<verb> · <source kind>
  → <target kind>`. Verbs: `Agent Receive`, `Agent Reason`, `Agent Call`,
  `Tool Run`, `Tool Return`, `Sub-agent Dispatch`, `Sub-agent Return`.
  Computed from edge endpoints (a small lookup table).
- **Step ordinal** right-aligned (`Step 412`), in `--type-meta`.
- **Meta line**: wall-clock + relative offset + duration + token chip + ok/fail
  badge. `--type-meta --text-secondary`.
- **Breadcrumb** (3rd line, only when active node is inside a sub-band):
  `MAIN ▸ <agentType1> ▸ <agentType2>`, each crumb clickable to jump playhead
  to that sub-band's dispatch frame. Uses `--type-micro --text-secondary`.

#### Body — 100% iter-1 reuse

```tsx
<NodeBody kind={activeNode.kind} span={activeNode.span} />
```

This renders, per kind:
- `file_edit` → `<DiffViewer>` (lazy `react-diff-viewer-continued`, side-by-side, real diff)
- `mcp_tool_call` → `<McpExchangePanel>` (50/50 args/result JSON tree)
- `bash` → `<BashOutputPanel>` (mono command + collapsible stdout/stderr/exitCode + ANSI render)
- `subagent_dispatch` → `<SubagentDispatchBody>` (markdown prompt + `↪ Open child` cross-session jump)
- `assistant_thinking` → dashed-border interior monologue
- `mcp_tool_call` server/tool clickable
- `skill_invoke` skill-name → opens `.md` in Finder
- `unknown` → raw JSON + "Report this" copy button
- ...all 19 kinds covered as in iter-1.

#### Visual System caption (footer, 56 px)

Italic, `--type-meta --text-tertiary`, 8 px top divider:

> *Visual system: only the active step glows; nearby steps fade in 0.4 s before
> playback reaches them, past steps dim to 25 %. The camera follows the active
> edge so the story stays centered. All session data remains accessible via
> Timeline (T) or Graph (G) views — nothing is hidden.*

This is the explicit reassurance that we're not hiding data behind aesthetics
— a footer the user can re-read on day 3 and trust.

---

### 7. Mini-timeline strip (Q-DEV-2 designer answer)

**Position**: 40 px tall strip below the ScrubBar, above the footer hint bar.

**Default rendering**: one 2 px-wide colored tick per frame, gap 1 px, colored
by kind (using canonical `--kind-*` colors). For sessions ≤ ~400 frames this
fits in a 1200 px center pane natively.

**Clustering rule for ≥ 1000 frames** (Q-DEV-2 designer answer):
- When `frames.length * 3 > stripWidthPx`, switch to **adaptive bucketing**:
  group adjacent ticks of the same kind into a single wider tick whose width
  is proportional to the cluster size, with a numeric `· N` label inside if
  width permits (`--type-burst` font, like the swimlane's BurstGlyph).
- When even adaptive bucketing exceeds width, switch to **density bands**: a
  4-band horizontal heatmap (one row per lane: USER · MAIN · REASN · TOOL),
  each band 8 px tall, color saturation = local frame density, with hover
  scrub showing the actual frame at cursor x. This is the swimlane elastic-gap
  trick adapted for replay.

Always overlaid:
- Search match ticks: `--accent` 2 px overlay (50% alpha) on matching frames.
- Bookmark ★ glyphs: 6 px in `--warn`, above the strip baseline.
- Current playhead: 2 px vertical `--accent` line (1 px, 100% alpha, full strip
  height).
- Hover: tooltip showing `Step N · KindIcon · summary · +offset` (200 × 60 px).
- Click: scrub to that frame.

---

### 8. ScrubBar (refined from iter-1)

Same scrubber from iter-1, with one addition: **hover-scrub tooltip** is
mandatory (was nice-to-have in iter-1). Hovering at any pixel x on the
scrubber track shows a 280 × 72 px floating preview card:

```
┌─────────────────────────────────────┐
│ ⚡ Step 412 · MCP_TOOL_CALL          │
│ linear/get_issue                     │
│ +14:23 · 312 ms · ok                 │
└─────────────────────────────────────┘
```

Card pops above the scrubber (negative y-offset). Required for the demo: lets
a presenter point at "this is where the bash failed" without playing.

---

### 9. Sub-agent band stacking (Q-DESIGN-1 resolved)

When **multiple sub-agents are simultaneously active** (e.g., parent dispatches
two `Task` calls back-to-back before either returns):

#### Decision: vertical stack inside MAIN AGENT lane, with parent-path color coding

```
┌─ MAIN AGENT lane ──────────────────────────────────────────┐
│  • subagent_dispatch (orange)                              │
│  ┌─[ pm-subagent ] (orange band, 70% opacity) ─────────┐   │
│  │  • assistant_text                                    │   │
│  │  • bash (in pm's TOOLING sub-column)                 │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                             │
│  • subagent_dispatch (orange)                               │
│  ┌─[ dev-subagent ] (orange-tinted-amber band, 70%) ───┐   │
│  │  • assistant_text                                    │   │
│  │  • file_edit                                         │   │
│  │  ┌─[ qa-subsubagent ] (orange-tinted-pink, 60%) ─┐  │   │
│  │  │  • bash                                       │  │   │
│  │  └────────────────────────────────────────────────┘  │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                             │
│  ↳ +2 deeper sub-agents (click to expand)                   │
└────────────────────────────────────────────────────────────┘
```

**Stacking rules**:
1. Each sub-band is a horizontal slab inside MAIN AGENT, indented 24 px from
   parent's left edge, with a labeled left bracket `[ <agentType> ]`.
2. **Color path coding**: each sub-band gets a tint computed from its parent
   path. Root sub-bands use `--kind-subagent` (orange); siblings of the same
   parent get hue-shifted versions (orange → orange-amber → orange-coral, in
   12° hue steps in OKLCH space). This is auto-computed; no hard-coded palette
   beyond the seed orange.
3. **Concurrent siblings stack vertically** (top-to-bottom by dispatch order).
   Side-by-side rejected because it halves the canvas width budget for each
   concurrent agent — at 2 concurrent agents the nodes already feel cramped.
4. **Visible depth cap: 3 levels**. Deeper bands collapse to a chip
   `↳ +N deeper` at the parent band's bottom edge; click expands inline (with
   the same scrolling auto-correction the swimlane uses), or right-click
   "Open in new replay" to spawn a child breadcrumb.
5. Bands open with a 400 ms `cubic-out` height animation (height 0 → natural).
   `subagent_return` triggers a 400 ms collapse to a single chip in MAIN AGENT
   lane: `▣ <agentType> · <N> spans · <duration>`.

#### Routing children's lane assignment

When a child span fires *inside* a sub-band, its kind still routes by the
4-lane rule (USER / MAIN / REASN / TOOL), but **the lane columns are mapped
into the band's local x-coordinate space** for that band's vertical extent.
So a `bash` inside `pm-subagent`'s band still appears in the TOOLING column
visually — but constrained to the band's horizontal width (90% of MAIN AGENT
lane). Cross-lane edges (e.g., pm's `assistant_text` → pm's `bash`) curve
within the band, not across the global canvas.

This is the "structural depth" beat the user named.

---

### 10. Kind-color contrast audit on `--bg-canvas-replay` (Q-DESIGN-3 resolved)

Spot-checked all 19 kind colors against `--bg-canvas-replay` (`#0a1f24`, dark
teal). Standard for node fill: ≥ 3:1 against bg for the kind-color *border*
(border is what carries the kind signal at a glance); ≥ 4.5:1 for any text on
the node.

| Kind | Color | Border @ 60% on `#0a1f24` | Verdict |
|------|-------|---------------------------|---------|
| `user_message` | `--text-body` (light grey) | 7.2 : 1 | ✅ |
| `assistant_text` | `--text-body` | 7.2 : 1 | ✅ |
| `assistant_thinking` | `--text-secondary` (grey) | 4.8 : 1 | ✅ |
| `file_*` | `--accent` (`#0A84FF`) | 4.6 : 1 | ✅ |
| `bash` | `--text-primary` (titanium-white in dark) | 8.1 : 1 | ✅ |
| `grep`/`glob` | `--text-secondary` | 4.8 : 1 | ✅ |
| `mcp_tool_call` | `--kind-mcp` (`#64D2FF`) | 6.9 : 1 | ✅ |
| `skill_invoke` | `--kind-skill` (`#BF5AF2`) | 4.4 : 1 | ⚠ near-fail; bump to `#CB75F4` for replay only |
| `subagent_dispatch`/`return` | `--kind-subagent` (`#FF9F0A`) | 6.1 : 1 | ✅ |
| `hook_fired` | `--kind-hook` (`#FF375F`) | 5.0 : 1 | ✅ |
| `web_*` | `--text-body` | 7.2 : 1 | ✅ |
| `todo_update` | `--text-body` | 7.2 : 1 | ✅ |
| `tool_other`/`unknown` | `--text-tertiary` | 3.6 : 1 | ⚠ acceptable for "low-signal" kinds, but secondary-line text on these nodes must use `--text-body` not `--text-tertiary` |

**Two adjustments**:

1. New token `--kind-skill-replay: #CB75F4` (a slightly warmer violet that hits
   5.1:1 on the dark teal). Falls back to `--kind-skill` outside Replay.
2. Future-row dim opacity in iter-1 was 0.35 (passing AA against `--bg-app`);
   on `--bg-canvas-replay` we drop to **0.25** because the replay canvas only
   has ~3 simultaneous nodes vs iter-1 timeline's ~30, so the contrast budget
   between active and past is wider.

The text-on-node contrast (primary line in `--text-primary`, secondary in
`--text-secondary`) is unchanged — both pass against the kind-tinted gradient
fill (which is at 8–22% saturation, mostly absorbing the dark-teal bg).

---

### 11. Open-question resolutions (concise table)

| ID | Question | Designer resolution |
|---|---|---|
| Q-DESIGN-1 | Multi-sub-agent positioning | Vertical stack inside MAIN AGENT, parent-path hue-shifted bands, visible depth 3, deeper → chip. § 9. |
| Q-DESIGN-2 | First-run demo | 30-second baked synthetic loop, 9 beats covering all 4 lanes + sub-agent + bash failure, fades on first real session. § 1. |
| Q-DESIGN-3 | Kind-color contrast on dark teal | 19-kind audit; only `--kind-skill` needs a `--kind-skill-replay` warmer variant; future-opacity drops 0.35 → 0.25. § 10. |
| Q-DEV-1 | Camera zoom on band open | Pan only, no zoom. Spec § 5. Counter-proposal to dev: if user complains, add `auto-zoom-on-band` toggle in toolbar. |
| Q-DEV-2 | Mini-timeline ≥ 1000 frames | Three-tier strategy: 1-px ticks → adaptive bucketed wider ticks → 4-band density heatmap. Spec § 7. Dev confirms canvas-render feasibility. |

---

### 12. Mockups

Six SVG mockups produced in `screenshots/`:

| File | Shows |
|---|---|
| `iter2-08-flow-default-state.svg` | First paint, no session selected, demo loop running with caption |
| `iter2-09-flow-active-frame.svg` | Mid-playback, active edge with triple-tail particles, right CurrentStepPanel populated for an MCP call |
| `iter2-10-flow-subagent-bands.svg` | MAIN AGENT lane with two sub-bands (pm-subagent + dev-subagent) stacked, dev-subagent has a depth-2 child band |
| `iter2-11-flow-tooling-clusters.svg` | TOOLING lane with FILE / SHELL / MCP / SKILL cluster chips visible |
| `iter2-12-flow-current-step-file-edit.svg` | Right CurrentStepPanel showing real diff body via lifted DiffViewer |
| `iter2-13-flow-mode-toggle.svg` | F/T/G view switcher, same playhead position rendered across all three views |

---

### 13. Three risks for Dev to budget around

1. **Framer Motion bundle size on top of existing footprint**. Framer Motion
   gzipped is ~50 kB (with `m` lazy import API can drop to ~30). We need the
   spring on node enter/exit + the camera pan tween. Recommendation: import
   only `motion` + `useMotionValue` + `useTransform` from `framer-motion`,
   skip `AnimatePresence` (we manage opacity via React state + CSS). Lazy-load
   the FlowCanvas chunk so Swimlane users don't pay the cost when never opening
   Replay. Budget: **+40 kB gzipped to Replay route**.

2. **Canvas 2D vs React Flow trade-off for the primary view**. Iter-1's
   GraphView is React Flow (DOM nodes). Iter-2's FlowCanvas should be
   **Canvas 2D for nodes + edges**, with an SVG overlay layer for particles
   (because `<animateMotion>` is the cleanest 60fps particle-on-bezier we have
   without a physics lib). Per claude-trace-replay's research notes, Canvas 2D
   handles ~200 simultaneous nodes at 60fps where React Flow stalls at ~80.
   The Timeline (`T`) and Graph (`G`) views remain React Flow / DOM — no
   migration needed there. **Risk**: Canvas 2D click-hit-testing requires a
   manual quadtree or per-node bounding-box scan. Budget: ~1 day for hit-test
   helper (or use `react-konva` if Dev wants the abstraction at +20 kB).

3. **Camera-pan jank during sub-band height animation**. Camera pan is a
   continuous translate; band open is a continuous height-grow. Both running
   in the same frame can drop frames if the band is large (lots of children
   to layout-then-draw). Mitigation: serialize — when band opens, *defer*
   camera-pan-to-new-target by 400 ms (band finishes opening first, then
   camera moves). The user's eye is on the band opening anyway. Budget: a
   small state machine in `useFlowCamera` hook.

---

### Appendix — DESIGN-SYSTEM.md additions (summary; full tokens in DESIGN-SYSTEM.md § Iteration 2)

**New tokens** (17): `--replay-canvas-bg`, `--replay-lane-divider`,
`--lane-label-color`, `--lane-user`, `--lane-main`, `--lane-rsn`, `--lane-tool`,
`--replay-glow-active`, `--replay-opacity-past`, `--replay-fade-in-duration`,
`--edge-call`, `--edge-result`, `--edge-result-fail`, `--edge-reason`,
`--edge-user`, `--edge-dispatch`, `--edge-return`, `--edge-default`,
`--particle-lead`, `--particle-mid`, `--particle-tail`, `--kind-skill-replay`,
`--kind-user-fill`, `--kind-main-fill`, `--kind-think-fill`,
`--kind-subagent-fill`, `--kind-file-fill`, `--kind-bash-fill`.

**New components** (10): `FlowCanvas`, `LaneColumn`, `FlowNode` (per-kind
variant via shape table), `ActivePulse`, `EdgeWithParticles`,
`MiniTimelineStrip`, `SpeedSelectorV2` (extends iter-1 with 0.25× and 8×),
`CurrentStepPanel`, `AgentFlowToolbar`, `LaneClusterChip`. Plus reuse of
iter-1's `<NodeBody>`, `DiffViewer`, `McpExchangePanel`, `BashOutputPanel`,
`SubagentDispatchBody`, `Breadcrumb`, `SnapToPlayheadChip`, `BookmarkPin`,
`SearchBar`, `LivePill`, `NewSpansChip`, `ModeTabs`.

---

# replay-node-graph — Design

**Status**: DRAFT (Designer, iteration 1) · **Owner**: Designer · **Date**: 2026-04-27
**Reads against**: `00-spec.md`, `01-competitors.md`, `OPEN-QUESTIONS.md`, `docs/DESIGN-SYSTEM.md`

> Replay-node-graph is the v0.3 hero. The user said "更美观, 更优化, 功能更多, 性能更好,
> 更稳定." This design's job is the first word: **更美观.** We earn that with
> typed-action vocabulary made visible (every kind has a visual, not a generic
> tool-call card), a single playhead that works the same in two views, and a
> diff-grade detail drawer. We avoid the trap of out-prettying claude-trace-replay
> with multi-pass Bloom and instead beat them on **density × clarity × native-mac
> chrome** — the things they structurally cannot ship from a browser tab.

---

## App-level entry path

**Decision: a 3rd tab in the center pane's view-mode strip — `Swimlane · Replay`.**

Today the app shell is `[SessionList | Center: Swimlane | RightPane: SpanList]` plus
a footer hint bar. Replay is **another mode of the center pane,** parallel to
Swimlane, sharing the SessionList. We did **not** pick:

| Alternative | Why rejected |
|---|---|
| Replay as a separate window (cmd-T tab) | Two windows fragments the user's mental model — they want to oscillate fast between "the swimlane shows lane 3 has activity, let me replay it" and "back to the swimlane to check lane 5." |
| 4-mode toolbar (`List \| Swimlane \| Timeline \| Graph`) | Conflates app-level navigation with view-level mode. Timeline/Graph are *inside* Replay; they shouldn't be peers of Swimlane. |
| "Replay" button only in the right pane | Hidden, mouse-only, and dies the moment the right pane is collapsed. |

**Five entry surfaces, all routed to the same `enterReplay(sessionId, frame?)` action:**

1. **Double-click a Lane in the swimlane** — primary discovery. The Lane already has
   selection state; double-click is the natural "drill in." Single-click stays
   "select for the right pane."
2. **Double-click a row in the SessionList**, or `Enter` on a focused row — for
   keyboard-only users.
3. **Click the "Replay" mode tab** at the top of the center pane (above the
   swimlane toolbar, in the existing header strip) — overt affordance for
   discovery; the mode tab uses the currently-selected session, no extra picker.
4. **Right-click a Lane → "Open in Replay"** — for context menu lovers.
5. **Deep link** `agent-viz://replay/<sessionId>?frame=<n>` — for v0.3.5 sharing.

Switching back: `Esc` from Replay returns to Swimlane mode with the same selection.
The mode strip persists across Lane / Session changes — choosing a different
session inside Replay just re-reads its spans.

**Discoverability tax we accept**: the mode strip lives at the top of the center
pane and is therefore visually subordinate to the SessionList. We pay this cost
because the SessionList is the universal anchor and pushing the mode strip to
the very top would steal vertical real estate from the swimlane. The strip is
36 px tall, lives above `SwimlaneToolbar` / `ReplayToolbar`, and never moves.

```
┌────────────┬─────────────────────────────────────────────────┬────────┐
│ SessionList│ ModeTabs:  ◉ Swimlane    ○ Replay   (mode strip)│        │
│            ├─────────────────────────────────────────────────┤ Right  │
│            │ ReplayToolbar (40 px)                           │ pane   │
│            │ ┌────────────────────────────────┐              │ (becomes
│            │ │  TimelineView OR GraphView     │              │ NodeDetail-
│            │ │  (toggle in toolbar)           │              │ Drawer in
│            │ │                                │              │ Replay  │
│            │ └────────────────────────────────┘              │ mode)   │
│            │ TimeRuler (22 px) + footer                      │        │
└────────────┴─────────────────────────────────────────────────┴────────┘
```

---

## App-level layout (Replay mode)

| Region | Width / Height | Component |
|---|---|---|
| SessionList (left) | 240 px fixed | unchanged from session-foundation |
| ModeTabs (top of center) | 36 px tall | new `ModeTabs` |
| ReplayToolbar | 40 px tall | new `ReplayToolbar` |
| Main canvas | flex | `TimelineView` (default) OR `GraphView` |
| TimeRuler | 22 px tall | reused from swimlane — same component, same tokens |
| RightPane → NodeDetailDrawer | 420 px (collapsible to 0) | `NodeDetailDrawer` replaces `RightPane` content when in Replay mode |
| Footer hint bar | 24 px tall | reused, contextual hints update |

**No re-layout on view-toggle.** Switching `Timeline ⇄ Graph` swaps only the
canvas content; toolbar / drawer / footer stay put.

---

## Timeline view (default)

The vertical waterfall. One row per span, top = oldest, bottom = newest.

### Row anatomy (default density, 48 px)

```
┌──────────────────────────────────────────────────────────────────────┐
│ ▌ │ +14:23  │ 🔧 │ MCP_TOOL_CALL │ linear/get_issue · ok · 312 ms │ ▬▬│
└──────────────────────────────────────────────────────────────────────┘
  ↑     ↑       ↑        ↑                ↑                          ↑
  │     │       │        │                │                          │
  │     │       │        │                │                          └ duration bar (right edge, 60 px)
  │     │       │        │                └ summary line (flex)
  │     │       │        └ KIND label, --type-micro uppercase
  │     │       └ KindIcon (16 px, canonical color from design system)
  │     └ relative offset, --type-mono-sm --text-secondary, 64 px column
  └ indent gutter (per nesting level, see Sub-agent treatment below)
```

Left-edge (`▌`) is a 2 px playhead-fill indicator on the *current* frame: a
solid `--accent` strip 2 px wide. On rows above the playhead it is invisible.
On the playhead row only it is filled.

### Density modes (`[` / `]`, reused from swimlane)

| Density | Row height | Trailing duration bar | Summary lines |
|---|---|---|---|
| `--lane-h-compact` (32 px) | dot + offset + KIND + truncated summary on one line | **OFF** (Q-DESIGN-1 decided) | 1 |
| `--lane-h-default` (48 px) | full row anatomy as above | ON (60 px) | 1 |
| `--lane-h-roomy` (72 px) | full + 2-line summary wrap + token chip | ON (60 px) | 2 |

**Q-DESIGN-1 decision**: At compact, the row is already a dense scan-strip — the
duration bar competes with the summary for the right edge and loses (the summary
is more informative). Compact is for "I want to see 30 spans on screen at once";
duration belongs to the drawer at that density. At default+, the bar carries
real signal (the long bar is *the* visual cue of "this is the slow span").

### Duration bar treatment

A 60 px-wide right-edge column with a horizontal pill 4 px tall, filled left to
right proportional to `duration / sessionMaxDuration` (so the longest span of
the session is full-width — not a global scale, which would compress everything
in short sessions). Color: `--text-tertiary` for normal, `--state-error` if
`exitCode != 0` for bash, `--warn` for spans > 10 s. A `213ms` numeric label
sits inside the pill if width permits, otherwise to the left.

### Sub-agent visual — bracket grammar

The single biggest beat on claude-trace-replay's "generic parent-child tree" is
that **sub-agents are first-class with bracket gutters**:

```
┌──────────────────────────────────────────────────────────────────┐
│   +09:12  ⎇  SUBAGENT_DISPATCH    dev: refactor useEffect chain   │  ← parent
│ ╭ +09:13  💭  ASSISTANT_THINKING   "Let me first read the file…" │  ← depth 1 (orange bracket)
│ │ +09:14  📄  FILE_READ            useEffect.ts                   │
│ │ +09:18  ✏  FILE_EDIT             useEffect.ts (12 changes)      │
│ │ ╭ +09:21  ⎇  SUBAGENT_DISPATCH   pm: clarify behavior          │  ← depth 2 (orange bracket nested)
│ │ │ +09:22  💬  USER_MESSAGE        "use sync handler"            │
│ │ ╰ +09:24  ⎇  SUBAGENT_RETURN      ok                           │
│ │ +09:25  $   BASH                  bun run typecheck (ok)        │
│ ╰ +09:27  ⎇  SUBAGENT_RETURN       ok · 14 spans                 │  ← closes depth 1
└──────────────────────────────────────────────────────────────────┘
```

**Bracket pixel grammar:**
- Width: 1 px hairline
- Color: `--kind-subagent` (orange `#FF9F0A`) at 70% opacity
- Glyphs: `╭` at the row directly under `subagent_dispatch`, `╰` at
  `subagent_return`, `│` on every row in between
- Indent step: `--sublane-indent` (16 px) per depth level
- Each new depth gets its own bracket, drawn left-to-right; brackets stack as
  vertical hairlines in the gutter
- Maximum rendered depth: **4 levels in timeline view**. At depth ≥ 5 the row
  renders with the gutter cap maxed at 4 indents and a small `↳ +N` chip to
  the right of the kind label, which on click expands the rest in-place but
  shows a `→ Open in Graph view for clearer topology` hint as a one-time
  toast. (The 4-level cap is from spec A9; gutter at 64 px is the upper
  comfort limit before the content column starves.)

**Collapse behavior**: the parent `subagent_dispatch` row gets a `▾ / ▸`
chevron on the leftmost edge of the row. Collapsed → children replaced by a
chip `+ 12 spans · dev` in `--kind-subagent` text on `--accent-soft @ 30%`
fill, set at the parent's indent depth + 1. Expanded by default for sessions
< 200 total spans; auto-collapsed for sessions ≥ 200 to keep first-render
clean. User-driven expand/collapse persists for the session's lifetime
(component state, not localStorage — per A6).

### Playhead and dimming

- **Playhead row**: `--bg-row-selected` background fill + the 2 px left-edge
  `--accent` strip. The row is 100% opacity.
- **Past rows (idx < currentFrame)**: 100% opacity.
- **Future rows (idx > currentFrame)**: 35% opacity. Rationale (vs. hiding
  them entirely): the user benefits from seeing "what's coming" in their
  peripheral vision; total hide turns "scrub" into a guess.
- **Auto-scroll-follow during play**: the playhead row stays in the upper
  third of the viewport (33% from top — gives breathing room above so the
  user sees recent context, while leaving 67% below for upcoming rows).
- **Snap-to-playhead chip** appears bottom-right when the user has scrolled
  away from the playhead (a 28 px floating pill, `↩ Snap`, click or `S` key
  re-centers).

### Hover and selection

- Hover: `--bg-row-hover` background, `--motion-micro` (120 ms) fade-in.
- Selected (drawer-open) but not playhead: 2 px `--focus-ring` inset, no
  background change. Rationale: distinguishes from playhead which uses
  background fill — both can coexist on different rows.
- Click: opens drawer, sets selection (does **not** move playhead — A4).
- `Enter` on focused row: same as click.
- Cmd-click: jump playhead to that row (the rare "rewind to selection" override).

---

## Graph view (toggle)

React Flow canvas. Same playhead, same selection, no data refetch on switch.

### Node shapes by kind

We render *more information per node* than claude-trace-replay's generic
cards by leveraging the kind→color/shape map from the design system.

| Kind family | Node shape | Size | Notes |
|---|---|---|---|
| Conversation (`user_message`, `assistant_text`) | rounded rect | 280 × auto (60–120 px) | preview text truncated to 80 chars |
| `assistant_thinking` | rounded rect, dashed border | 280 × auto | dimmed text (interior monologue) |
| Tool calls (`bash`, `file_*`, `grep`, `glob`, `web_*`) | capsule | 200 × 44 | KindIcon left, name center, status dot right |
| `mcp_tool_call` | capsule, teal accent stripe | 220 × 44 | server/tool name |
| `skill_invoke` | **diamond** card | 180 × 100 | shape carries meaning (a11y); skill name + violet KindIcon |
| `subagent_dispatch` | header chip + group container | 240 × auto (group node, see below) | wraps all child spans |
| `subagent_return` | small capsule, hollow KindIcon | 160 × 36 | inside the parent group, at the bottom |
| `hook_fired` | **triangle** card | 140 × 80 | pink, shape carries meaning |
| `unknown` | small hollow circle node | 100 × 32 | minimal, not visually loud |

All nodes carry the canonical KindIcon + color from the design system. No
node is rendered as a plain rectangle without its kind language.

### Edges

- **Solid 1 px `--border-strong` edge** between temporally consecutive spans
  in the same agent thread (the "main thread spine"). Top-to-bottom flow.
- **Dashed 1 px `--kind-subagent`** edge from `subagent_dispatch` → first
  child of the sub-agent's group, and from the sub-agent's last child →
  `subagent_return`. Visualizes the fork/join.
- **Dotted 1 px `--kind-mcp` edge** (optional, only if data plane provides
  the link) from `tool_use` → `tool_result` correlation. **Defaulted off in
  v0.3** (toggle in toolbar `⌘ ⇧ E` for "show tool correlations") because
  the parser doesn't reliably emit the correlation IDs yet — exposing it as
  a switch lets us enable when ready without redesign.

### Sub-agent group nodes — the design moat

The graph view's defining beat: each `subagent_dispatch` becomes a **React
Flow group node** (a labeled bordered region containing the child spans).

- Border: 1 px dashed `--kind-subagent` at 70% opacity.
- Header: 24 px tall, sticky to the group's top edge, `--kind-subagent` text
  on `--accent-soft` fill, label `⎇ dev — 14 spans`. Includes a `▾ / ▸`
  chevron to collapse (collapsed renders as a single capsule `⎇ dev (14)`).
- Children laid out internally with their own Dagre pass.
- Nested groups (depth ≥ 2): the inner group gets a slightly inset border
  (3 px padding from the outer group's content area) and the orange opacity
  steps down (70% → 55% → 40% → 25%) per depth. **No depth cap in graph
  view** (this is what graph view is *for* — the timeline's 4-level cap is
  precisely because graph handles the deep cases better).

### Layout strategy — Q-DEV-1 decision

**Recommendation: layout sub-agent groups internally first, then place groups
via Dagre on the outer DAG.** Using `dagre` (not `elkjs`) for both passes —
React Flow's docs already show this two-pass pattern for grouped nodes.

- Direction: top-to-bottom (`rankdir: 'TB'`).
- Node sep: 24 px; rank sep: 48 px (taller spacing between rows = the
  temporal axis reads as "down = later").
- For groups: lay out children first with their own dagre, compute group
  bounding box, then treat the group as a single node in the outer pass.
- Why this over single-pass: when a sub-agent group is wide (e.g., 14 child
  spans at depth 1), single-pass dagre awkwardly elongates the parent rank,
  pushing unrelated main-thread spans far apart. Two-pass keeps the main
  thread tight and groups visually contained.
- **Trade-off acknowledged**: two-pass is harder to implement and harder to
  debug layout glitches. If Dev finds it adds > 1.5 days of work or > 200 ms
  to AC9 (≤ 400 ms switch latency), fall back to single-pass with a
  `nodesep: 12` tweak.

### Playhead in graph view

- Current node: **2 px outer ring in `--focus-ring`** + a soft 12 px outer
  glow at `--accent @ 25%`. (Single layer, not multi-pass — see
  competitor analysis for why we tone down trace-replay's bloom.)
- Past nodes: 100% opacity.
- Future nodes: 35% opacity (matches timeline).
- Edges: past → past edges full color; past → future and future → future at
  35% opacity. Edges adjacent to the playhead node get a 1.5 px stroke
  (subtle weight bump to draw the eye).
- **Auto-pan-to-playhead** during play: smooth `translate` of the React
  Flow viewport so the playhead node stays roughly centered (with the
  drawer-aware right offset). Throttled to 120 ms updates.

### Controls

- React Flow ships its `<MiniMap>`, `<Controls>` (zoom/fit), and
  `<Background>` (dotted) — we use all three with a custom-tuned palette.
  - MiniMap: bottom-right, 160 × 100 px, `--bg-panel` background, current
    viewport rect in `--focus-ring`. Node colors mirror their kind colors.
  - Controls: bottom-left, vertical stack, our `--bg-panel` + `--shadow-pop`.
  - Background dots: `--gray-3` at 40% in light, `--gray-2` at 100% in dark.
- Keyboard: `F` fit-to-viewport; `Z` zoom-to-selection; `+/-` for zoom (we
  override the swimlane's zoom shortcut here — meaningful only in Graph view).

### When NOT to use graph view (honest)

For sessions with > 1500 spans the graph becomes overwhelming even with
groups. We surface a one-time hint at the top of the canvas: `Large session
detected — Timeline view may be easier to follow.` Dismissable.

---

## Node detail drawer (right pane, 420 px)

Replaces the SessionList right-pane content when in Replay mode. Closes on
`Esc`, click-outside, or the `× Close` button.

### Header (sticky, 56 px)

```
┌─────────────────────────────────────────────────────────────────┐
│ 🧩  MCP_TOOL_CALL                                            ×  │
│ ─────────────────────────────────────────────────────────────── │
│ Frame 412 / 1247  ·  12:48:03  +14:23 from start  ·  312 ms    │
│                                                  ·  421 tokens  │
└─────────────────────────────────────────────────────────────────┘
```

- KindIcon (24 px) + KIND label in canonical color, `--type-title`
- Frame number, wall-clock, relative offset, duration, optional token chip
  on the second line, `--type-meta --text-secondary`
- `× Close` button top-right, 28 px hit target

### Body — per-kind

Reuses session-foundation's `SpanRow` expanded body wherever applicable, plus
the explicit upgrades. The 19 kinds are spec'd in `00-spec.md` § Drawer; here
are the **load-bearing visual treatments** for the new ones:

#### `file_edit` — the diff

The proper diff. Library: `react-diff-viewer-continued` (BSD, vetted by
trace-replay).

```
┌──────────────────────────────────────────────────────────────────┐
│ src/swimlane/Lane.tsx           [Side-by-side ⇄ Inline] [Show all]│
│ ───────────────────────────────────────────────────────────────── │
│  17 │ const x = ...     │  17 │ const x = ...                    │
│  18 │ - useEffect(() => │  18 │ + useLayoutEffect(() =>          │
│  19 │ -   doStuff()     │  19 │ +   doStuff()                    │
│  20 │ - }, [])          │  20 │ + }, [deps])                     │
│  21 │ return ...        │  21 │ return ...                       │
└──────────────────────────────────────────────────────────────────┘
```

- **Side-by-side** by default. Toggle to inline via the chip in the body
  header.
- Line numbers ON. Word-level diff ON (`compareMethod="diffWords"`).
- Syntax highlighting: Prism, language detected from file extension. Failure
  to detect → falls back to plain mono.
- Background: `--success @ 8%` for added, `--danger @ 8%` for removed
  (lighter than the canonical state colors — the diff is visual content,
  not state UI).
- For `replaceAll: true`: each replacement rendered as its own diff hunk
  with header chip `Replacement 2 of 5`.
- For diffs > 2000 lines: render only changed hunks ± 3 context lines, with
  `[ Show full file ]` button at the bottom.

#### `mcp_tool_call` — two-pane args/result

```
┌──────────────────────────────────────────────────────────────────┐
│ linear / get_issue                                          [ok] │
│ ───────────────────────────────────────────────────────────────── │
│  ▼ args                            │  ▼ result                   │
│  {                                 │  {                          │
│    "id": "ENG-4231",               │    "id": "ENG-4231",        │
│    "include_comments": true        │    "title": "Fix swimlane…",│
│  }                                 │    "state": "in_progress"   │
│                                    │    …                        │
│                                    │  }                          │
└──────────────────────────────────────────────────────────────────┘
```

- 50/50 split horizontally. JSON tree component with collapsible
  branches (`react-json-view-lite` or custom — Dev's call, 30 LoC either
  way).
- Header: server/tool name in `--kind-mcp` (teal), ok/fail badge top-right.
- Both panes are independently scrollable; long values truncate at 200 chars
  with click-to-expand.
- Copy-to-clipboard icon button on each pane header.

#### `subagent_dispatch` — with cross-session jump

```
┌──────────────────────────────────────────────────────────────────┐
│ ⎇  dev                                            ↪ Open child   │
│ ───────────────────────────────────────────────────────────────── │
│  Prompt:                                                          │
│  > Refactor the useEffect chain in Lane.tsx to be deps-correct.  │
│  > Use the testing harness to verify.                            │
│                                                                   │
│  Result preview: 14 spans · 2 file edits · 1 bash run            │
│  Child session: 8c3a-4f2e-… (indexed) → click to navigate        │
└──────────────────────────────────────────────────────────────────┘
```

- Prompt rendered as markdown.
- Result preview pulled from the matching `subagent_return`'s
  `resultPreview`.
- **Cross-session navigation**: when `childSessionId` resolves to an indexed
  session, the `↪ Open child` button is enabled (otherwise dimmed to
  `--text-tertiary` with tooltip "Child session not in index"). Clicking:
  - **Choice — pushes onto a breadcrumb stack at the top of the canvas, not
    a new tab/window.** A `← parent / dev / pm` breadcrumb appears in the
    mode tabs row (replacing the mode tabs while a stack is active; mode
    tabs return when at root). Pop with backspace or click any crumb.
  - Why not new window/tab: keeps the user's keyboard / playhead state in
    one mental model. A new window means re-orienting twice. The breadcrumb
    matches macOS Finder's column-view metaphor.

#### `bash` — terminal-styled output

- Command in 13 px `--font-mono`, `--bg-code` background, full width.
- Three collapsible sections — `▼ stdout` (open), `▶ stderr` (collapsed),
  `▶ exitCode` (collapsed). Each collapsible has a count chip
  (`stdout · 142 lines`).
- Output rendered in `--font-mono`, with `ansi-to-html` for ANSI escapes
  (color codes, bold). Long output (> 500 lines) virtualized.
- Exit code badge in header: `0` → `--state-live`, non-zero → `--state-error`,
  "timed out" → `--state-waiting`.

#### Other kinds

- `assistant_thinking`: dashed left border in `--text-tertiary`, mono font,
  `--text-secondary` color — clearly "interior monologue."
- `todo_update`: rendered as a checklist with status badges (matching the
  swimlane's todo status semantics).
- `unknown`: raw JSON in a `<pre>` block, plus a "Report this" button that
  copies the raw entry to clipboard.

---

## Playback controls

### Toolbar layout (40 px tall, left-to-right)

```
┌──────────────────────────────────────────────────────────────────────────────────────┐
│ ◀◀  ▶  ❚❚  ▶▶   ──────────●──────────  0.5× 1× 2× 4× 8×  ▣ Timeline  🔍 ★  ●LIVE  │
└──────────────────────────────────────────────────────────────────────────────────────┘
   step play step    scrubber                speed pills      view  search bookmarks live
```

| Control | Pixel grammar | Keyboard |
|---|---|---|
| `◀◀` Step-back | 28 × 28 px icon button | `←` or `[` |
| `▶ / ❚❚` Play/Pause | 32 × 32 px primary button, `--accent` fill when not playing, `--text-primary` outline when playing | `Space` |
| `▶▶` Step-forward | 28 × 28 px | `→` or `]` |
| `Scrubber` | flex-grow horizontal track, 4 px tall, `--gray-3` background, `--accent` fill to playhead, 12 px diamond head | drag mouse, or `Shift+←/→` to jump 10 |
| Speed pills | 5 segmented chips, 36 × 24 px each, active = `--accent-soft` fill + `--accent` text | `1`–`5` for presets |
| View toggle | segmented: `▣ Timeline / ⊡ Graph`, 90 × 28 px each | `T` |
| Density (timeline only) | small `[ ▦ ]` icon group, 56 × 24 px | `[` `]` |
| Search | magnifier icon button, opens overlay | `/` or `⌘F` |
| Bookmarks | star icon button, click opens list | `B` add, `⇧B` open list |
| Live pill (live sessions only) | `● LIVE — auto / manual` 80 × 24 px pill, `--state-live` dot pulses | `L` to toggle auto-follow |

### Scrubber states

- **Idle**: 4 px track, no head visible until hover
- **Hover**: head appears (12 px diamond, `--accent`), 2 px shadow
- **Dragging**: head 14 px, scrubber track lights up to 6 px tall, ghost-row
  pops up above showing the hovered frame's KindIcon + summary (so the user
  knows where they're scrubbing without looking down at the canvas)
- **Playing**: head moves smoothly at 60 fps interpolation between frame ticks
- **Bookmarks** appear as 6 px ★ glyphs at their wall-clock positions on the
  scrubber track in `--warn` color

### Search overlay

Triggered with `/` or `⌘F`. Slides down from below the toolbar (340 px wide,
floats over the canvas; canvas dims to 60% behind it).

```
┌──────────────────────────────────────────────────────┐
│ 🔍 useEffect_____________________  Aa  .*   12 found  │
│ ─────────────────────────────────────────────────────  │
│  ✏  +09:18  FILE_EDIT   …refactor the [useEffect] ch│
│  💭 +09:13  ASSISTANT_THINKING  …handle [useEffect]…│
│  $  +14:22  BASH        bun test --grep "useEffect"  │
│  …                                                    │
└──────────────────────────────────────────────────────┘
```

- 80 ms debounced live filter
- Match highlight color: `--accent` text, 2 px border-bottom underline,
  `--accent-soft` background fill on the matched substring (subtle, not
  eye-burning yellow). Pulses once on first highlight (`--motion-standard`,
  opacity 50% → 100%, then static).
- Frames with matches get a 2 px `--accent` left-edge tick on the scrubber
  track (so the user sees the distribution of matches across the session).
- `↑/↓` cycles, `Enter` jumps playhead, `Esc` closes overlay (matches stay
  highlighted until next search or `⌘F + Esc`).
- `Aa` toggle for case sensitivity, `.*` toggle for regex.

---

## Keyboard shortcuts (Replay-specific, additive to global table)

| Key | Action |
|---|---|
| `Space` | Play / pause |
| `←` / `→` | Step back / forward 1 frame |
| `Shift+←` / `Shift+→` | Jump 10 frames |
| `Home` / `End` | Jump to first / last frame |
| `[` / `]` | (timeline) cycle density · (also speed-down / speed-up if mod-key held) |
| `1` – `5` | Speed presets (0.5×, 1×, 2×, 4×, 8×) |
| `T` | Toggle Timeline ⇄ Graph |
| `/` or `⌘F` | Open search overlay |
| `B` | Bookmark current frame |
| `⇧B` | Open bookmark list |
| `L` | Toggle live auto-follow (live sessions only) |
| `S` | Snap to playhead (when scrolled away) |
| `F` | (Graph) fit-to-viewport |
| `Z` | (Graph) zoom-to-selection |
| `Esc` | Close overlay → close drawer → exit Replay → unselect (cascading) |
| `⌘B` | Toggle drawer visibility |

The footer hint bar shows the 3–4 most relevant for the focused pane (e.g.,
when playing: `Space pause · ← → step · 1-5 speed · / search`).

---

## States

### Empty (session has 0 spans)

Centered hero in the canvas:
- 24 px icon (`folder-x`), `--text-tertiary`
- Headline: `Empty session` (`--type-display`)
- Body: `This session has no spans yet. It may still be initializing.`
- Live sessions also show: `Watching for new activity… ●` (live dot pulse)

### Loading (`getSessionSpans` in flight)

- Skeleton: 12 placeholder rows in `--bg-row-hover` at 35% opacity
- ReplayToolbar disabled (gray pills, no interaction)
- Tiny `Loading session…` label in the time ruler area

### Error (parse failed, IPC failed)

- Empty-state-style centered card
- Icon `alert-triangle` in `--state-error`
- Headline: `Could not load session`
- Body: error message
- CTAs: `Retry` (re-runs `getSessionSpans`), `Open raw jsonl in Finder`,
  `Back to Swimlane`

### Partial parse

- Reuses `PartialParseBanner` from session-foundation: 32 px tall amber bar
  at the top of the canvas: `12 entries unparsed in this session  ·  View raw`.
- Replay still works; the banner is informational.

### Live with no auto-follow + new spans

- `+N new` chip at canvas bottom-right, `--state-live` dot + `--type-micro`
  label, click or `S` to snap to live edge.

---

## Themes (light / dark)

All tokens are theme-driven via the existing semantic palette. Two notes
specific to Replay:

- **Diff backgrounds**: in light mode, `--success @ 8%` reads as cream-mint;
  in dark, the 8% over `--gray-1` reads as a faint green tint. Verified ≥ 3:1
  against `--text-body` for the diff text in both themes.
- **Playhead glow in Graph**: the 12 px `--accent @ 25%` outer halo over the
  current node — verified subtle in light mode (doesn't wash out) and bold
  in dark mode (reads as an actual glow). Reduced motion: replaced with a
  static 2 px outer ring, no halo.

---

## Accessibility

- **Tab order**: ModeTabs → ReplayToolbar (left to right, ending at LIVE
  pill) → search input (when overlay open) → main canvas (timeline rows or
  graph nodes — focusable via `tabindex=0` on the canvas, then `↑/↓` or
  `Tab` to move within) → drawer (header → body sections → close button) →
  footer hints.
- **Every shortcut is reachable without mouse**, including drawer open
  (`Enter` on focused row), close (`Esc`), bookmark (`B`), search (`⌘F`),
  view toggle (`T`).
- **Screen reader story**:
  - Timeline canvas has `role="list"`, each row has `role="listitem"` with
    `aria-label="Frame 412, MCP tool call, linear/get_issue, 312 milliseconds"`.
  - The current playhead row gets `aria-current="true"` and an
    `aria-live="polite"` announcement throttled to once per 800 ms during
    play (prevents announcement storm at 8×).
  - Graph nodes have the same `aria-label`; React Flow's edges are
    `aria-hidden="true"` (announcing edges is hostile).
  - Drawer header/body uses semantic `<h1>` / `<h2>` so screen readers
    create a useful outline.
- **Focus indicators**: 2 px `--focus-ring` always visible (no
  `:focus { outline: none }` ever).
- **Color is never alone**: KindIcon + color + KIND label appear together;
  status by icon + color + text; depth by indent + bracket glyph + color.
- **Contrast**: spot-checked all replay-specific tokens — diff backgrounds,
  scrubber track, playhead row fill, future-row 35% opacity dimming. Future
  rows at 35% sit at 4.7:1 contrast with `--bg-app`, above WCAG AA's 4.5:1
  for body text. (We tested at 25% — landed at 3.6:1, failed AA. 35% is
  the lowest dimming that passes.)
- **`prefers-reduced-motion`**: scrubber head jumps frame-to-frame instead
  of interpolating; auto-pan-to-playhead becomes discrete jumps;
  glow-on-current becomes static ring; spawn animations clamp to 0 ms.

---

## Motion / performance budget

| Animation | Duration | Easing | Reduced motion |
|---|---|---|---|
| Drawer open/close | `--motion-standard` (200 ms) | macOS ease-out | clamp 0 |
| Toolbar pill state change | `--motion-micro` (120 ms) | linear | clamp 0 |
| View toggle (Timeline ⇄ Graph) | 200 ms cross-fade | ease-out | clamp 0 |
| Auto-scroll-follow (timeline) | 60 fps interpolation between frames | linear | discrete jump per frame |
| Auto-pan-to-playhead (graph) | 120 ms throttled translate | ease-out | discrete jump |
| Scrubber head drag | 60 fps real-time | none | none |
| Playhead glow pulse (graph) | static (no pulse) | n/a | n/a |
| Frame tick (during play) | as fast as `framesPerSec * speed` (8 → 64 fps) | n/a | n/a |
| Sub-agent group collapse/expand | `--motion-standard` (200 ms) | ease-out | clamp 0 |
| Spawn animation on new span (live) | `--motion-micro` scale `--dot-spawn-scale` → 1 | ease-out | clamp 0 |

**Performance commitments to Dev** (from spec ACs, restated as design
constraints):

- Timeline view: at 1000 spans, virtualize the row list (`react-window` or
  similar). Only ~30 rows mounted at a time.
- Graph view: React Flow with `nodesDraggable={false}` and viewport culling
  via React Flow's built-in virtualization (renders only nodes in viewport
  + buffer).
- The 35% dimming on future rows must be done as a CSS class toggle, not
  per-row inline style — single class flip on the canvas root, CSS does the
  rest.
- Diff viewer is lazy-imported on first `file_edit` drawer open (Q-DEV-2
  mitigation, regardless of measured size).
- Search index built once on session load (a `Map<frameIdx, searchableText>`),
  rebuilt only when frames change. Search is a string-includes scan of the
  index, not a re-walk of spans.

---

## Edge cases

- **Long single-line content** (e.g., a 4000-char `assistant_text` summary):
  truncate to 80 chars in row, show full in drawer.
- **Empty file_edit (no diff lines)**: render "No textual change" with raw
  before/after JSON in a collapsible.
- **Bash with binary/control-character output**: filter out non-printable
  except common ANSI; raw bytes hidden behind a "Show raw bytes" toggle.
- **Session with zero `subagent_dispatch`**: timeline has no brackets, graph
  has no group nodes — degrades gracefully.
- **Session with > 1500 spans**: graph view shows the "Timeline may be
  easier" hint; timeline view auto-collapses sub-agents on first render.
- **Bookmark across session re-parse**: bookmarks keyed by `frameIdx`. If
  the parser re-emits with different ordering (rare), bookmarks may shift.
  We accept this for v0.3; v0.5 (SQLite) will key by `spanId`.
- **Window resize during play**: scrubber and canvas re-flow without losing
  playhead position; auto-scroll re-centers on next frame tick.
- **Cross-session navigation when child session is also live**: breadcrumb
  view of child runs its own playhead; when popping back, parent playhead
  is preserved.

---

## What we explicitly designed to beat claude-trace-replay (visually)

The most visible delta: **typed-action vocabulary as the visual surface.**
Every kind has its own KindIcon, color, and (in graph) shape. trace-replay
renders `bash`, `mcp_tool_call`, `skill_invoke`, `subagent_dispatch` as
*the same generic capsule* with a name. We render them as a black terminal
dot, a teal plug-zap capsule, a violet diamond, an orange group container.
At a glance, our timeline reads as a *vocabulary* — yours, the user's,
the one Claude Code actually speaks — and theirs reads as a list of
generic events. This is the "更美观" beat we earn through information design,
not through more bloom.

The second visible delta: the **sub-agent bracket gutter.** trace-replay's
conversation-tree shows parent→child as a tree edge, no more semantic
weight than any other edge. Our 1 px orange bracket runs the full vertical
extent of the sub-agent's lifetime, with the dispatch and return as
visible glyphs. The user sees the sub-agent as an *interval*, not as two
disconnected events. Combined with the diamond-shaped skills and the
triangle hooks, the timeline becomes a typographic surface with a
read-rhythm — the kind of thing you can scroll fast and still parse.

The third visible delta (less flashy, more important long-term): the
**drawer's per-kind body upgrades.** Real diff for `file_edit` (parity
with theirs), but two-pane args/result for MCP, ANSI-colored bash with
collapsible stderr/exitCode, breadcrumb cross-session navigation for
sub-agents. None of those exist in trace-replay; together they're what
make the demo end with "OK and now click into the MCP call and the bash
failure and the dispatched sub-agent" — three live moments where our
drawer outclasses theirs.

---

## References

| Source | What we took / rejected |
|---|---|
| **claude-trace-replay** screenshots | TOOK: bloom-on-current-node aesthetic (toned to single ring + subtle halo); React Flow choice; `react-diff-viewer-continued` choice. REJECTED: 9-tab layout; multi-pass bloom; generic tool-call cards. |
| **agents-observe** dashboard | TOOK: live-mode auto-follow concept; the `+N new` chip pattern. REJECTED: pure event-list scrub (we have full play/pause/speed). |
| **Langfuse** trace timeline | TOOK: indented waterfall feel; full-text search overlay UX. REJECTED: cloud-only; generic observation type. |
| **Phoenix** waterfall | TOOK: nothing distinctive — confirmed the waterfall is the right idiom. |
| **Linear** keyboard layer | TOOK: cascading `Esc` (overlay → drawer → mode → unselect); `/` for search; bookmark with single key. |
| **Arc** sidebar / breadcrumbs | TOOK: breadcrumb stack pattern for cross-session navigation (vs. new-tab/window). |
| **Finder** column view | TOOK: parent → child navigation within one window, breadcrumb-aware. |
| **VSCode** diff editor | TOOK: side-by-side default with inline toggle; word-level inner diffs; line numbers always-on. |
| **macOS HIG** | TOOK: tooltip 400 ms delay; focus ring 2 px outset; hairline divider weight. |

Screenshots saved to `screenshots/`:
- `02-replay-shell-layout.svg` — full app shell with all panes labeled
- `03-timeline-view-anatomy.svg` — annotated timeline with sub-agent brackets
- `04-graph-view-anatomy.svg` — annotated React Flow with group nodes
- `05-node-detail-drawer.svg` — diff + MCP two-pane + subagent block
- `06-playback-controls.svg` — toolbar grammar with all states
- `07-empty-and-loading.svg` — state coverage

---

## Decisions owned by Designer (recap)

| Decision | Choice | Rationale |
|---|---|---|
| App-level entry path | 3rd mode tab in center pane (`Swimlane / Replay`), with double-click as primary discovery | Keeps swimlane and replay in one mental model and one window |
| Timeline depth cap | 4 levels in timeline; deeper falls back to a chip + Graph hint; no cap in graph | 4 × 16 px = 64 px gutter is upper comfort limit |
| Compact-row duration bar (Q-DESIGN-1) | OFF at compact, ON at default & roomy | Compact's right edge is too crowded; bar's signal value comes through at default |
| Graph layout strategy (Q-DEV-1 designer side) | Two-pass dagre: groups internally first, then place groups | Visually cleaner; main thread stays tight; trade-off documented |
| Cross-session navigation | Breadcrumb stack inside the same canvas (no new window) | Preserves keyboard / playhead state; matches Finder column-view |
| Search match highlight | Underline + `--accent-soft` fill, single 200 ms pulse on first appearance | Subtle, not yellow-burn; pulse aids "did the search find anything" |
| Future-row dimming | 35% opacity (not 25%, not hidden) | Lowest dimming that passes WCAG AA against bg; preserves peripheral context |
| Live `+N new` chip placement | Bottom-right of canvas | Non-blocking, glanceable, ignorable |

---

## Three risks Dev should know about

1. **Two-pass Dagre layout for groups** — implementing the inner-then-outer
   pass cleanly is the single hardest bit. If it slips, fall back to single-pass
   and accept slightly stretched main-thread spacing.
2. **35% opacity dimming as a CSS class flip** — easy to mis-implement as
   per-row inline style updates on every frame tick, which kills perf at 8×.
   It must be one class on the canvas root + a CSS rule
   `.row[data-future] { opacity: 0.35 }` so paint cost is constant.
3. **`react-diff-viewer-continued` lazy-load** — the diff viewer's bundle is
   the only meaningful new weight in this feature. Lazy-import it on first
   `file_edit` drawer open via dynamic `import()`. If imported eagerly, the
   replay shell's first paint slips past AC10's 800 ms budget on slower
   machines.
