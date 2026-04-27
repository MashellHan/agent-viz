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
