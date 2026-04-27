# replay-node-graph

**Status**: DRAFT (PM, iteration 1) · **Priority**: P0 · **Target version**: v0.3 hero

> Single-session deep replay. Pick one session, hit play, watch what happened — frame
> by frame, with the full agent + sub-agent tree, every tool call, every file edit,
> every MCP exchange, every decision. Step / pause / speed / scrub. Click any node,
> see its content. Beats `claude-trace-replay` on typed-action fidelity, sub-agent
> depth, real diff rendering, search inside session, and native macOS — while
> sharing the v0.2 swimlane's data plane and dot vocabulary so the two views feel
> like the same product.

---

## Problem

PRD US-2, verbatim:

> 「这次 session 跑了 40 分钟，到底做了什么？让我从头看一遍」

What this looks like in practice today:

- The user finishes a Claude Code session that ran 40 minutes, dispatched 3 sub-agents,
  edited 12 files, and made 30 tool calls. They want to *understand the story* —
  what happened first, what triggered the sub-agent, where the bash command failed,
  why the agent re-read the same file 4 times, what the MCP server returned at minute 22.
- Their options:
  - `cat session.jsonl | jq` — text wall, no temporal feel, no semantics, sub-agent
    sidechain entries are interleaved with main thread entries and almost unreadable.
  - `claude-code-log` HTML report — a static page; no playback, no node graph, no
    ability to "scrub to minute 22 and pause."
  - `harrylettering/claude-trace-replay` — the closest analogue. Has Agent Flow
    animation, conversation tree, token charts. **It is the named bar to clear.**
    What it lacks: typed action vocabulary (it surfaces tool calls generically,
    not as `mcp_tool_call` / `skill_invoke` / `subagent_dispatch` first-class
    kinds), real unified diffs (it shows tool-call payloads but not red/green
    diff cards), search inside session, native desktop integration, and the
    same data plane as a live multi-session view.
  - `agents-observe` — strong on live; its replay is a scrub through the event
    list, not a step-debugger with play/pause/speed. No node-graph view.

The swimlane (v0.2) gives the user "who is busy across N sessions, right now."
Replay-node-graph gives them "what happened *inside* one session, end to end."
Without it, the v0.2 ship is half a product: we tell them which lane needs
attention but force them to `cat | jq` to understand why.

`session-foundation` already gives us the load-bearing pieces — `Span.parentId`
+ `isSidechain` (sub-agent tree), 19 typed `AgentAction` kinds, `getSessionSpans`
IPC. The replay view is the surface that turns that schema into a story. Without
this feature, the typing is invisible to the user.

This is the **v0.3 hero ship-bar.** "We added a node graph" is not enough; the
ship demo is the user opening their longest agent-viz session, hitting play, and
narrating the story to a viewer.

---

## User & Use Case

**Persona** — "Replay Ren". Senior IC who just wrapped a long Claude Code session
on a hairy refactor. The agent ran for 40 minutes, dispatched a `pm` sub-agent
to clarify scope, then a `dev` sub-agent that edited 12 files and ran the test
suite 3 times. Ren wants to know: where did the sub-agent go off-script? Which
file edit caused the test failure at minute 28? Did the MCP linear lookup at
minute 14 return what we expected? Same persona will use this feature for code
review of a teammate's session, for debugging "why did Claude burn 40k tokens
on this," and for showing a PM "look at what the agent actually did."

**Scenario in scope**:

> Ren clicks a row in the swimlane (or the session list). The window switches
> to **Replay mode** — a split view: timeline (waterfall) on the left, current-frame
> node detail on the right. The playhead sits at frame 0 (session start). Ren
> hits **space**: dots / spans light up in chronological order, the playhead
> advances along the time ruler, sub-agent rows expand inline as
> `subagent_dispatch` fires. Ren sees an orange node `subagent_dispatch → dev`
> at minute 9, and underneath it a nested row of dots; at minute 28, a `bash`
> dot lights up red (`exitCode: 1`). She presses **space** to pause, **←**
> to step back to the file_edit just before the bash failure, clicks the node —
> the right pane shows a real red/green unified diff. She hits **/** to search,
> types "useEffect", lands on a thinking block where Claude reasoned about it.
> She bookmarks frame 412 with **B** so she can come back. Total elapsed: ~3
> minutes to understand a 40-minute session.

**Scenarios explicitly out of scope** (preserved for later versions):

- Multi-session swimlane / live N-lane overview — that's v0.2 `swimlane-live-view`.
  Replay opens *from* a swimlane row click; it does not duplicate it.
- Cross-session aggregates (Skill heat, MCP frequency) — v0.4 `catalog`.
- Token-cost hotspot heatmap inside the timeline (per-turn red dots for spike
  detection) — v0.6 `insights-usage`. We expose token totals on a clicked node
  but no per-turn chart.
- Loop / spike anomaly badges that re-color frames — v0.5 `anomaly-detector`.
- Session A/B compare — v1.0 `session-compare`.
- AI retrospective ("why did this session take so long") — v1.0 `session-compare`.
- Export to HTML / markdown report — F8.7, v0.5+.

---

## Proposed Behavior

### Layout

```
┌──────────────┬───────────────────────────────────────────────────────────┐
│ Session list │  Replay canvas                                            │
│ (existing)   │  ┌─────────────────────────────────────────────────────┐  │
│ 240px        │  │  ReplayToolbar (40 px)                              │  │
│              │  │  ◀◀  ▶  ❚❚  ▶▶   ━━━━━●━━━━━  0.5× 1× 2× 4× 8×    │  │
│              │  │  view: ▣ Timeline | ⊡ Graph    🔍 search   ★ marks │  │
│              │  ├─────────────────────────────────────────────────────┤  │
│              │  │                                                     │  │
│              │  │  Primary view (Timeline OR Graph — toggle)         │  │
│              │  │  flex                                               │  │
│              │  │                                                     │  │
│              │  ├─────────────────────────────────────────────────────┤  │
│              │  │  TimeRuler (22 px) — playhead, ticks, "NOW" if live│  │
│              │  └─────────────────────────────────────────────────────┘  │
└──────────────┴───────────────────────────────────────────────────────────┘
                                                    │
                                ┌───────────────────┴──────────────────┐
                                │  NodeDetailDrawer (right, 420 px)    │
                                │  appears on first dot/node selection │
                                │  closes on Esc                       │
                                └──────────────────────────────────────┘
```

- Replay mode is entered from: (a) a session-list double-click, (b) a swimlane
  lane double-click, (c) `Enter` on a focused list/lane, (d) a deep-link
  `agent-viz://replay/<sessionId>?frame=<n>`.
- Replay mode replaces the swimlane center pane (via tab-bar above the canvas:
  `Swimlane · Replay`). The session list stays. The right-pane span list goes
  away in Replay mode — its job is taken over by the **NodeDetailDrawer**, which
  is more focused (one span at a time, expanded).

### Visual model — pick ONE primary visualization

#### Decision: **Option C — hybrid split, with a single view-mode toggle**

The user explicitly named two competitors with different visual idioms
(claude-trace-replay = node graph; agents-observe = swimlane scrub). We pick **C**:

> A single Replay canvas that defaults to a **vertical waterfall timeline** (the
> easy-first-read view) and toggles to a **node-graph DAG** (the power-user view)
> via the toolbar `▣ Timeline | ⊡ Graph` segmented control. **Both views share
> one playhead state, one selection state, one frame model, one detail drawer.**
> Switching is instantaneous (no data refetch); the playhead and selected node
> survive the switch.

Defense (vs the alternatives):

| Option | Why we rejected it as primary |
|--------|------------------------------|
| **A — Vertical waterfall only** | Reads great for tall sessions, but loses the DAG. With sub-agents and parallel tool fan-out, the parent → child relationship is the *story*; collapsing it to indent-only flattens what's interesting. claude-trace-replay's choice; we want better. |
| **B — Node graph DAG only** | Beautiful, but at 1000+ spans it requires zoom/pan that destroys "first 5 seconds of comprehension." User can't see "what was the 412th thing that happened" without searching. Bad first-read. |
| **C — Hybrid split (TWO panes side-by-side)** | Tempting, but at desktop widths the timeline pane shrinks to ~40% and the graph pane shrinks to ~60% — both views are sub-optimal. We'd ship a worse version of each. |
| **C′ — Hybrid via TOGGLE (chosen)** | Each view gets the full canvas. User picks based on task: timeline for "scan the story chronologically," graph for "show me the topology of sub-agents and tool calls." Shared playhead means the cost of switching is zero. |

Default view is **Timeline** because the user said "frame by frame, what happened" —
that's a chronological frame, and the waterfall maps to it 1:1.

#### View 1 — Timeline (default)

Vertical waterfall, top = oldest, bottom = newest, scroll = time travel.

- One row per span (height: `--lane-h-default` 48 px, density-toggleable to
  compact 32 px and roomy 72 px via `[` / `]`, reusing the swimlane density
  tokens).
- Each row is composed left-to-right:
  `[gutter: indent guides for sub-agent depth] [Dot: shape+color from canonical kind→color table] [time offset: "+00:14"] [single-line summary] [right-edge: duration bar]`.
- The **gutter indent** uses `--sublane-indent` (16 px per depth level), with a
  vertical bracket connecting `subagent_dispatch` → child rows → `subagent_return`
  in `--kind-subagent` color (reuse `SubLaneBracket` from swimlane).
- The **playhead** is a 1 px horizontal line in `--accent`, spanning the canvas
  width, at the y-position of the current frame's row. Rows above are full
  opacity; rows below are 35% opacity (dimmed, but still visible — see "frame
  model" below for why we don't hide them).
- Real-time scroll-follow: when playing, the playhead stays vertically centered
  (unless user has scrolled, then a `↩ Snap` floating button appears).
- Click a row → that row becomes the selected node, drawer opens on the right.
  Playhead does **not** move (selection ≠ playhead; user often inspects a past
  span without rewinding).
- Sub-agent rows: collapsible. The `subagent_dispatch` row has a `▸ / ▾` chevron;
  collapsed = children hidden behind a `+12 child spans` chip; expanded =
  children inline below with the bracket. Default: expanded.
- Density `[` toggles compact mode where rows shrink to one line and the
  duration bar disappears. `]` toggles roomy where the summary wraps to 2 lines.

#### View 2 — Graph (toggle)

React Flow DAG. Nodes are spans; edges are causal/parent links.

- **Nodes**:
  - Conversation spans (`user_message`, `assistant_text`, `assistant_thinking`)
    rendered as rounded rectangles with the message preview (truncated to 80
    chars). Width 280 px, height 60–120 px (auto by content).
  - Tool-call spans rendered as smaller capsule nodes (180 px × 40 px) with
    Lucide icon + tool name + status dot (green/red for ok/fail).
  - Sub-agent spans rendered as **group nodes** (React Flow's `parentNode` /
    `extent: 'parent'` mechanism): a labeled box that **contains** all child
    spans visually nested inside.
- **Edges**:
  - Solid 1 px `--border-strong` edge from each span to its temporal successor
    in the same agent thread (the "main thread spine").
  - Dashed 1 px `--kind-subagent` edge from `subagent_dispatch` to the first
    child span of its sub-agent.
  - Dashed 1 px `--kind-subagent` edge from the sub-agent's last child back to
    `subagent_return`.
  - No edges between unrelated tool calls — the graph is a tree, not a mesh.
- **Layout**: Dagre top-to-bottom (rank by timestamp). Default zoom fits
  vertically; user can zoom-to-fit (`F`), zoom-to-selection (`Z`), or scroll-zoom.
- **Playhead in graph**: the *current* node has a 2 px `--focus-ring` outer ring +
  a soft 12 px `--accent @ 25%` glow (Bloom-style, claude-trace-replay's
  signature, **but tasteful** — single layer, not the multi-pass bloom they use
  which is gorgeous on demo videos and miserable on macOS GPU after 5 minutes
  of replay). Past nodes are full opacity; future nodes are 35% opacity
  (matching timeline view).
- **Click a node**: same as timeline — selection moves, drawer opens, playhead
  unchanged.

The graph view is **not** the default because for sessions of 1000+ spans the
DAG is overwhelming as a first-read. But for a session with rich sub-agent
nesting (the 12-edit, 3-test-run dev sub-agent dispatched by a pm sub-agent),
the graph is the only view that shows the topology at a glance.

### Frame model — what does "current frame" mean?

**Frame N = the Nth span in this session, ordered by `(timestamp ASC, parentId
nullness ASC, id ASC)` — sub-agent spans interleaved with main thread spans by
their wall-clock timestamps, with the sidechain join already done by the parser.**

- Ordinal, not timestamp. Reasons:
  - Step-forward (`→`) means "advance one logical event," not "advance one
    millisecond." Ordinal makes step semantics obvious.
  - Two spans at the same `timestamp` (rare, but happens when sidechain
    fork-joins) need a deterministic ordering.
- The playhead is **inclusive** of frame N: rows 0..N are "lit" (full opacity);
  rows N+1..end are "future" (35% opacity).
- Scrubbing the time-ruler maps wall-clock back to ordinal (binary search over
  span timestamps). The visible cue stays ordinal-aligned (the playhead snaps
  to the nearest span row, not to a between-rows pixel position).
- `currentFrame` is global session state in a Zustand store
  (`useReplayStore`). Single source of truth for both views, the toolbar, the
  drawer, and keyboard handlers.
- For a **live session** (most-recent-activity within 30 s, per
  `deriveState`): `currentFrame` auto-advances to the latest span as it streams
  in. Toggling Pause (space) freezes; resuming snaps to current end. See
  "Live vs archive" below.

### Replay controls

#### Toolbar (40 px high)

Left-to-right:

| Control | Behavior | Keyboard |
|--------|---------|----------|
| `◀◀` Step-back | `currentFrame -= 1` (clamp to 0) | `←` or `[` |
| `▶ / ❚❚` Play/Pause | Toggle. Play emits frame ticks at `framesPerSec * speed`. | `space` |
| `▶▶` Step-forward | `currentFrame += 1` (clamp to last span) | `→` or `]` |
| `━━●━━` Scrubber | Wall-clock scrubber. Drag to set `currentFrame`. | drag mouse |
| Speed pills | `0.5× / 1× / 2× / 4× / 8×` segmented | `1`–`5` (1=0.5×, 2=1×, 3=2×, 4=4×, 5=8×) |
| View switcher | `▣ Timeline | ⊡ Graph` | `T` (toggle) |
| Density (timeline only) | inherited swimlane `[` `]` | `[` `]` |
| Search | Magnifier opens search overlay | `/` or `⌘ F` |
| Bookmarks | Bookmark icon opens bookmark list | `B` adds, `⇧ B` opens list |
| Live edge pill (live sessions only) | `● LIVE — auto` toggles auto-follow | `L` |
| Snap-to-playhead (when scrolled) | Floating chip when timeline is scrolled away from playhead | `S` |

#### Frames-per-second model

- 1× = **8 frames/sec** (one span every 125 ms). This is the *default replay
  cadence*, not the wall-clock playback. We do **not** play back at real-time
  wall-clock — a 40-min session at 1× would take 40 min to watch, which
  defeats the purpose. Other tools (claude-trace-replay) made the same call.
- The wall-clock time of each frame still shows in the timeline ruler and the
  drawer header; the playback rate is independent.
- 0.5× = 4 fps; 2× = 16 fps; 4× = 32 fps; 8× = 64 fps. AC: 8× on a 1000-span
  session does not drop frames (see Performance ACs).
- A future "real-time wall-clock playback" mode is deferred (would need
  per-frame variable timing); not in v0.3.

### Node detail drawer (right side, 420 px)

Opens when user clicks a node/row, or when `Enter` is pressed on the focused
frame. Closes on `Esc` or click-outside.

Header (sticky, 56 px):
- KindIcon (canonical color) + kind label (`mcp_tool_call`)
- Wall-clock timestamp + relative offset (`12:48:03 — +14:23 from start`)
- Frame number `Frame 412 / 1247`
- Duration if known
- Token usage chip if available
- `× Close` button

Body — per-kind content (uses `KindIcon` + canonical color throughout):

| Kind | What the drawer shows |
|------|-----------------------|
| `user_message` | Full text rendered as markdown |
| `assistant_text` | Full text rendered as markdown |
| `assistant_thinking` | Full text in `--font-mono` `--type-mono`, dimmed `--text-secondary`, with a dashed left border in `--text-tertiary` to mark it as interior |
| `file_read` | File path (clickable to open in Finder), offset/limit, bytes returned, optional preview snippet |
| `file_edit` | **Real unified diff** (see § Diff rendering below). File path header. `replaceAll` flag if true. |
| `file_write` | File path, bytes written, "(new file)" tag if write |
| `bash` | Command in `--font-mono` block. Description if present. Three collapsible sections: stdout, stderr, exitCode (color-coded — 0 green, non-zero red, "timed out" warning). Default: stdout open, others collapsed. |
| `grep` / `glob` | Pattern, path, match count |
| `todo_update` | Render the TodoItem list as a checklist with status badges |
| `web_fetch` | URL (clickable), ok status |
| `web_search` | Query, result count |
| `mcp_tool_call` | Two-pane: left = `args` JSON (collapsible tree, Monaco-lite syntax highlight), right = `result` JSON. Server + tool name in header. ok/fail badge. |
| `skill_invoke` | Skill name (clickable to open skill `.md` in Finder if path resolvable), args JSON |
| `subagent_dispatch` | `agentType`, full `prompt` rendered as markdown, `childSessionId` (clickable — opens that session in a new replay window if it exists in our index) |
| `subagent_return` | `parentSpanId` (clickable — jumps playhead back to the dispatch), ok/fail, `resultPreview` |
| `hook_fired` | `hookEvent` name, `payload` JSON |
| `tool_other` | `toolName`, `input` JSON, `output` JSON, ok/fail |
| `unknown` | `reason`, `rawType`, raw JSON expandable. Plus a "Report this" link that copies the raw entry to clipboard for parser bug reports. |

Three small reuses to call out:
- `file_edit`, `bash`, `mcp_tool_call`, `subagent_dispatch` already have
  expanded-body rendering in `SpanRow` (session-foundation right pane) — Dev
  reuses that code by extracting it into shared `<NodeBody kind={...} />`
  components. The drawer wraps them with the header chrome.
- The new bodies (the proper diff for `file_edit`, the two-pane MCP layout,
  the bash exit-code coloring) are upgrades, not from-scratch builds.

### Sub-agent tree treatment — **the #1 differentiator**

Three layers that all fall out of `Span.parentId` + `Span.isSidechain`:

1. **In timeline view** — sub-agent spans are inline-nested with indented gutter
   guides + a `SubLaneBracket` connector from `subagent_dispatch` down through
   the children to `subagent_return`. Collapsible at the parent. Default
   expanded. **Up to 4 levels of nesting** rendered with progressive indent
   (16 px / level); past 4, an info chip "deeper nesting available — open in
   Graph view" appears.
2. **In graph view** — sub-agent spans are React Flow group nodes (`parentNode`
   relation), drawn as a labeled box that visually contains the children.
   Click the group to collapse/expand.
3. **Cross-session navigation** — when a `subagent_dispatch` has a
   `childSessionId` AND that session exists in the index (sometimes Claude
   Code's Task tool creates a separate session file), the drawer's Dispatch
   detail offers an "Open child session in new replay window" action. This is
   the depth claude-trace-replay can't match (they don't have multi-session
   navigation; their world is one jsonl).

### Diff rendering for `file_edit` — concrete spec

Replace today's "two `<pre>` blocks" with a real diff:

- Library: **`react-diff-viewer-continued`** (BSD, ~30 kB, used by Sentry, Vercel).
  Already in claude-trace-replay's stack — known-good for our load.
- Side-by-side mode by default; toggle to inline via a chip in the drawer header.
- Line numbers on. Word-level diffs **on** (the lib's `compareMethod="diffWords"`).
  Syntax highlighting via Prism for the file's language (detected from extension).
- For `replaceAll: true`, render every replacement as separate diff hunks with
  a header chip "Replacement N of M".
- For very large diffs (> 2000 lines), render only the changed hunks ± 3 lines
  context (lib supports this); add a "Show full file" toggle.
- For `oldString`/`newString` mode (no pre-computed `diff` field), construct
  the unified diff client-side via `diff` package (MIT, ~10 kB).

### Search inside session

Trigger `/` or `⌘ F` → search overlay slides down from below the toolbar (340 px
wide, above the canvas).

- Live filter as you type. Debounced 80 ms.
- Searches **all readable text**: `assistant_text`, `assistant_thinking`,
  `user_message`, `bash.command`, `bash.stdout`, `bash.stderr`, `file_*.filePath`,
  `file_edit.diff`/`oldString`/`newString`, `mcp_tool_call.{args,result}`
  (JSON-stringified), `skill_invoke.skillName`, `subagent_dispatch.prompt`.
- Case-insensitive by default; `Aa` toggle for case-sensitive.
- Regex toggle `.*`.
- Results list inline in the overlay (max 50 visible, scrollable). Each result
  row: kind icon, frame number, 2-line snippet with match highlighted in
  `--accent-soft`.
- `Enter` jumps the playhead to that frame and selects it.
- `↑` / `↓` move through results.
- All matching frames in the timeline view get a `--accent` left-edge tick
  marker so the user can see "where in the session do my matches live."
- `Esc` closes overlay; matches stay highlighted in timeline until next
  search or `⌘ F + Esc`.

### Bookmarks / annotations

Trigger `B` while a frame is selected (or focused) → bookmarks the current
frame with an auto-generated label `[Frame 412] mcp_tool_call: linear/get_issue`.

- Bookmarks list opens via `⇧ B` or the toolbar star icon.
- Each bookmark is editable inline (label + optional 1-line note).
- Bookmarks render as ★ glyphs in the time ruler at their wall-clock x.
- Persistence: `localStorage` keyed `agent-viz.bookmarks.<sessionId>`. Per-session.
  No sync, no export in v0.3 (export is a v0.5 ask under F8.7).
- Right-click bookmark → "Jump here" / "Remove" / "Edit label."

This is the user's "interesting moment" mark — they explicitly named it as
nice-to-have v0.3.5; we ship it in v0.3 because it's ~40 LoC of state + a
glyph, and it's the kind of polish that compounds over time.

### Live vs archive — the boundary

Both modes share the same canvas. The differences:

| Aspect | Live (session has activity within 30 s) | Archive (older) |
|--------|------------------------------------------|------------------|
| New spans | Stream in via `onSessionUpdated`; appended to `frames` array | Static after initial load |
| Playhead default behavior | Auto-follows the latest frame ("ride along") | User-controlled |
| Toolbar pill | `● LIVE — auto` (green dot, 1.5s pulse) | (hidden) |
| `L` keystroke | Toggle auto-follow on/off | (no-op; live edge has no meaning) |
| Pause behavior | Freeze playhead; new spans still arrive in the data store but the playhead doesn't move; a `+N new` chip appears at the bottom of the canvas, click to snap to live | Pause is just pause |
| Free scrub | Allowed in both — scrubbing in live mode flips to "manual" (auto-follow off) and shows the chip |
| Status transition | When `lastActivityAt` ages past 30 s during a replay, the LIVE pill fades out, auto-follow turns off, the user is now in archive mode of what was live | n/a |

Implementation: a single boolean `isLive` derived from
`Date.now() - session.lastActivityAt < 30_000`, recomputed on every store
update. The view doesn't branch into separate components; it just hides the
LIVE pill and disables auto-follow when false.

### Selection vs playhead — a tension worth naming

These are **two different things**:

- **Playhead** = "where is replay paused / which frames are lit." Moves via
  play/step/scrub. There's exactly one.
- **Selection** = "which span is open in the drawer." Moves via click/Enter.
  There's exactly one. Independent of playhead.

Why separate: the user pauses at frame 412, then scrolls back to frame 50 and
clicks to inspect a `file_edit` from earlier — without losing their replay
position. When they hit `Enter` in the drawer body, they could rewind the
playhead to selection (a future "rewind to selection" affordance, deferred).
For v0.3, **selection follows clicks; playhead follows controls; they are
visually distinct (playhead = horizontal line; selection = filled row
background `--bg-row-selected`)**.

---

## Acceptance Criteria

Numbered, testable. QA verifies each.

### Open & first frame
1. Double-clicking a session row in the swimlane opens Replay mode for that
   session within **1000 ms** (P95, on the 90th-percentile session size in the
   user's local corpus). First frame visible (drawer can be closed).
2. Opening Replay mode preserves the session-list selection; pressing `Esc`
   from Replay closes the canvas back to Swimlane mode without losing
   selection.

### Frame model & controls
3. `space` toggles play/pause from any focusable element inside the canvas.
4. `←` / `→` step-back / step-forward by exactly 1 frame, clamped at 0 and
   `frames.length - 1`. `[` and `]` are aliases.
5. `1` / `2` / `3` / `4` / `5` set speed to `0.5× / 1× / 2× / 4× / 8×`. Speed
   change takes effect within next frame tick (≤125 ms at 1×).
6. Dragging the time-ruler scrubber updates `currentFrame` in real time; release
   leaves the playhead at the dropped position.
7. The currently-lit frame's row in the timeline view has a `--bg-row-selected`
   background; rows below are 35% opacity; rows above are 100% opacity.

### Performance
8. **Replay 1000-span session at 4× without dropping frames.** Measured via
   `performance.now()` per-tick — at 4× (32 fps) the inter-tick variance must be
   ≤ 6 ms (1.5× the 4 ms ideal jitter). Frame drops > 5% over a 30-second
   playback fail this AC.
9. Switching from Timeline to Graph view on a 1000-span session takes ≤ 400 ms
   (DAG layout + initial render).
10. Initial spans payload (≤ 1000 spans) deserialized + rendered ≤ 800 ms after
    `getSessionSpans` returns.

### Sub-agent tree
11. For a session with `subagent_dispatch` spans, the timeline view renders
    children with the bracket connector and indent. **Depends on
    session-foundation's parser sidechain-join landing tonight.** If the
    parser doesn't ship the join, this AC degrades to "sub-agent spans render
    with `isSidechain: true` flag visible in the drawer, but no inline tree."
    Spec assumes the join lands.
12. Collapsing a sub-agent at the parent hides all child rows and shows a
    `+N child spans` chip; expanding restores them. State persisted per-session
    in component state (not localStorage — v0.3 keeps it ephemeral).
13. In Graph view, sub-agents render as React Flow group nodes containing
    their children visually.
14. Up to 4 levels of nesting render correctly in timeline view.

### Drawer — every kind
15. **All 19 `AgentAction` kinds** render in the drawer with the per-kind body
    spec'd above. QA test fixture has at least one span of each kind from a
    real session corpus.
16. The drawer header shows kind icon, kind label, wall-clock timestamp,
    relative offset, frame number, duration (if available), and token usage
    chip (if available).
17. `unknown` kind shows a "Report this" link that copies the raw JSON to
    clipboard.

### Diff rendering
18. `file_edit` renders as a real unified diff (red/green) via
    `react-diff-viewer-continued`, **not** as two `<pre>` blocks. Side-by-side
    by default; toggle to inline works.
19. Word-level diff highlighting visible on lines with character-level changes.
20. Syntax highlighting (Prism) applies based on file extension (`.ts` →
    typescript, `.rs` → rust, `.py` → python, etc.).
21. For diffs > 2000 lines, only changed hunks ± 3 context lines render
    initially; "Show full file" toggle reveals the rest.

### Search
22. `/` or `⌘ F` opens search overlay; typing filters frames in ≤ 80 ms after
    last keystroke.
23. Search covers all readable fields enumerated in § Search above.
24. `Enter` in the search input jumps playhead to first match; `↑` / `↓`
    cycle. `Esc` closes overlay.
25. Matching frames get a `--accent` left-edge tick in the timeline ruler.
26. Case-insensitive by default; case-sensitive and regex toggles work.

### Bookmarks
27. `B` on a focused / selected frame creates a bookmark with auto-label.
28. Bookmarks render as ★ glyphs in the time ruler.
29. `⇧ B` opens bookmarks list; clicking a bookmark jumps the playhead.
30. Bookmarks persist across app restarts via `localStorage` keyed by sessionId.
31. Right-click a bookmark → context menu with "Jump here / Remove / Edit label."

### Live mode
32. For a session with activity within 30 s, the `● LIVE — auto` pill is
    visible; new spans streamed via `onSessionUpdated` advance the playhead
    automatically.
33. Pressing `L` toggles auto-follow off; the pill switches to `● LIVE —
    manual` and a `+N new` chip appears at canvas bottom when new spans
    arrive. Clicking the chip snaps to live edge.
34. When `lastActivityAt` ages past 30 s during a replay session, the LIVE pill
    fades out within 1 s, auto-follow turns off.

### View toggle
35. `▣ Timeline | ⊡ Graph` toolbar control switches view; current playhead
    and selected node survive the switch.
36. `T` keystroke toggles view.

### Demo readiness (the v0.3 ship-bar)
37. Open the user's longest agent-viz session (highest `spanCount`), hit
    `space` (1×), and the replay narrates a coherent story end to end:
    - playhead advances visibly through chronological spans
    - sub-agent dispatches expand and contract their bracket
    - file edits show real diffs when paused and clicked
    - the search overlay finds at least one match for "useEffect" or another
      common token in code-edit sessions
    - bookmark + return works
    No Sev1/Sev2 visual or interaction bugs during a 5-minute live demo.

### Accessibility
38. Tab order: toolbar → search → canvas → drawer (when open) → footer hints.
39. Every keyboard shortcut from the toolbar is reachable without mouse.
40. `prefers-reduced-motion`: the Bloom glow becomes a static 2 px outer ring;
    auto-scroll-follow becomes discrete jumps every frame instead of smooth
    interpolation.
41. The current playhead row is announced to screen readers via
    `aria-live="polite"` throttled to once per 800 ms during play.

---

## Out of Scope

Explicitly listed to prevent scope creep:

- Multi-session swimlane / multi-lane view (v0.2, already shipped).
- Cross-session aggregates over Skill / MCP / sub-agent — that's v0.4 catalog.
- Token-cost hotspot heatmap inside the timeline (per-turn red dots) — v0.6
  insights. Drawer shows token totals, but no per-turn chart.
- Loop / spike anomaly markers re-coloring frames — v0.5 anomaly-detector.
- Session A/B compare (side-by-side replay of two sessions) — v1.0
  session-compare.
- AI-generated retrospective ("why did this take 40 min") — v1.0
  session-compare.
- Export to HTML / markdown / video — F8.7, deferred.
- Real-time wall-clock playback (a 40-min session takes 40 min to watch) —
  deferred indefinitely; speed×fps model is what users actually want.
- Editing / annotating the source jsonl — agent-viz is observe-only forever.
- Branching playback ("what if we replay from frame 50 down a different
  branch") — Claude Code sessions are linear; no use case.

---

## Open Questions

(See `OPEN-QUESTIONS.md` for full assumptions log; this is the short list
Designer/Dev must answer.)

1. **Q-DESIGN-1** — In timeline view at compact density, do we still show the
   per-row duration bar, or only the dot? Defaulted to "no bar at compact"
   in this spec; Designer to confirm.
2. **Q-DEV-1** — React Flow's group-node layout: do we use Dagre on the entire
   DAG including groups, or layout groups internally and then place groups via
   Dagre? The latter is more visually clean but requires manual coordination.
   Designer + Dev huddle.
3. **Q-DEV-2** — `react-diff-viewer-continued` bundle size on top of our
   current 4 MB-ish footprint — measure and confirm acceptable. If > 100 kB
   gzipped, consider a lazy-loaded chunk loaded only when a `file_edit` drawer
   first opens.
4. **Q-PARSER** — Sidechain join in the parser tonight: is the join key
   `parentUuid` of the first sidechain entry → `uuid` of a main-thread
   `subagent_dispatch`-eligible span, or is there a separate sub-session
   correlator? Spec assumes parentUuid linkage; if the parser uses a different
   key, the AC11 sub-agent rendering depends on getting the right shape.
5. **Q-DEV-3** — When a session has a `childSessionId` on a `subagent_dispatch`,
   do we link by exact UUID match against `listSessions()`, or do we proactively
   subscribe to that child session's events too? v0.3 says: link by exact match
   only, no auto-subscribe.

---

## Priority

**P0**, v0.3 hero.

Reasoning:
- Named in the user's brief verbatim ("session 下面的 agents 和 sub agents,还有
  flow replay 像 claude-trace-replay 和 agents-observe 一样,但是要超越他们").
- Maps to PRD US-2 (the second of five named user stories).
- The v0.3 release without this is a half-product: swimlane shows you which
  lane needs attention, but you have no way to inspect what's inside.
- Roadmap currently has it as Next/P1; this spec promotes it to Now/P0 as the
  v0.3 hero (see ROADMAP update note).
- Strong dependency satisfied: session-foundation already gives the typed
  Span stream + the IPC. The only outstanding parser dep is the sub-agent
  sidechain join, which the user said is "landing tonight."
- Ship demo: open longest session, hit play, narrate. This is the kind of
  demo that compounds — every viewer "gets it" in 30 seconds.
