# flow-live-activity — Design (v1)

> Designer subagent, 2026-04-28. Reuse mandate honored: this design is
> 80% composition of shipped components (`Badge`, `LivePill`, `KindIcon`,
> `KindFilterChip`, `FilesTouchedPanel`, `ActivityMiniStrip`,
> `Inspector`, `EmptyState`, `Tooltip`, `KbdHint`) plus a small new
> family for the per-agent live tile and the live-tail header bar.
> All Q-DESIGN-N from `00-spec.md` resolved inline below.

---

## 0. Decisions resolved up front (Q-DESIGN-1…5)

| Q | Decision | Rationale |
|---|---|---|
| Q-DESIGN-1 | Main agent always full-width; subagents in a horizontal swimlane row beneath. No 2-column even on wide windows. | The cockpit's mental model is "main on top, fan-out below"; swapping to 2-col under low subagent count breaks muscle memory between tabs and re-introduces an "is this layout state significant?" question. |
| Q-DESIGN-2 | **Bottom rail** for files ticker (40% viewport height max, default 220px, drag-resizable). | Validated against 13″ MBA (1440×900 effective): main card 140px + 1 row of subagent tiles 188px + ruler 22px + ticker 220px + chrome ~120px = ~690px → fits with margin. Right-column would compress tile width below the 280px we need for the token meter. |
| Q-DESIGN-3 | **Text-only** token meter (`42.1k → 8.3k`) + a thin context bar beneath. No sparkline. | PM hint accepted; sparkline lands with `insights-usage`. |
| Q-DESIGN-4 | LIVE badge: existing `Badge` component, `live` variant — `--state-live` (`--success` green) dot + 1.5s pulse + the literal text `LIVE`. **Color-blind safety** comes from a 4px square `█` glyph that pulses in tandem (shape carries the channel; text is the third). PAUSED swaps the dot to a static `--gray-5` square + literal text `PAUSED · T-12s`. | Triples the channel: motion + shape + text. Passes the §6 contract. |
| Q-DESIGN-5 | Exited-tile fade: 30s grace, last 5s ramps `opacity 1 → 0.4` linearly (not eased — eased curves draw the eye more). After 30s the tile collapses to a 24px "ended-strip" row at the bottom of the swimlane; click to re-expand for forensic inspection. Disable affordance: `⌘⇧E` toggles "freeze exited tiles" (persists in `localStorage['agent-viz.flow.freezeExited']`). | Linear fade is intentionally boring; the strip avoids deleting evidence. Discoverable via the `?` cheatsheet. |

Additional resolved choices:
- **+N-new chip**: `--accent` text on `--bg-panel`, 1px `--border-strong`, `--radius-pill`, 28px tall, label `+34 new ↩`. Sits 12px below the LIVE/PAUSED control. 200ms fade-in, holds 1.6s, 200ms fade-out (total 2s — matches AC10).
- **Currently-running vs completed-within-window** (color-blind safe): see § 4 below.

---

## 1. Live Flow shell — layout

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ ⌘1 Flow      ⌘2 Replay      ⌘3 Overview                            [theme] │  ← app tabs (existing)
├─────────────────────────────────────────────────────────────────────────────┤
│ <SessionHeader  reused from session-agent-detail>          [● LIVE] [Pause]│  ← 64 px
├─────────────────────────────────────────────────────────────────────────────┤
│ ┌─ MAIN AGENT ─────────────────────────────────────────────────────────┐   │
│ │  badge · running bash(cargo test --workspace)  · 4.2s                │   │  ← 140 px
│ │  opus-4 · 38.4k → 5.1k  ▕███████░░░░░░░░░░▏ 38k / 200k (19%)         │   │
│ └──────────────────────────────────────────────────────────────────────┘   │
│ ┌─SUBAGENTS────────────────────────────────────────────────[+2 new ↩]──┐   │
│ │  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ →                              │   │  ← 188 px
│ │  │ pm   │ │ dev  │ │ glob │ │ fade │   (horizontal scroll, snap)    │   │
│ │  └──────┘ └──────┘ └──────┘ └──────┘                                │   │
│ └──────────────────────────────────────────────────────────────────────┘   │
│ ┌─ ENDED (3) ──────────────────────────────────────────────────────────┐   │
│ │ designer · 12s ago    qa · 24s ago    reviewer · 28s ago             │   │  ← 24 px (collapsed)
│ └──────────────────────────────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────────────────────────┤
│ ▾ FILES TOUCHED (11)             [last-touched ▾] [count]            [⋯]    │  ← 36 px header
│   src/parser.rs           R E E E W            12   ·  2s ago        ↗      │
│   src-tauri/src/lib.rs    R E                  4    ·  6s ago        ↗      │  ← 220 px
│   tests/e2e/flow.spec.ts  R                    1    ·  18s ago       ↗      │  drag-resizable
│   …                                                                         │
└─────────────────────────────────────────────────────────────────────────────┘
                                                          [PerfHud reserved] ▢
```

PerfHud (when `?perf=hud`) sits at `right:8px; bottom:8px; z-index:9000`. The files ticker's bottom-right corner reserves a **96×56 px no-paint zone** (`padding-right:104px` on the last visible row) so a HUD pill never obscures the ticker's `↗` reveal-in-Finder icons. Verified against `--z-perf-hud` and the HUD's known footprint.

### 1.1 Inspector chrome stability (cross-feature)

Per the flow-layout-redesign mandate, Inspector chrome is **mode-stable**: same 380px right-pane drawer, same `<StepInspectorHeader>`, same kbd hints, regardless of whether the user opened it from a Flow tile, a files-ticker row, or an in-flight tool call. Only the **body slot** swaps (see § 5). No new Inspector wrapper — we extend `<NodeBody>` with three new kind-extensions.

---

## 2. Live header bar (LIVE / Pause / +N)

Right-aligned cluster, anchored top-right of the SessionHeader's row 1.

```
              ┌────────────┐ ┌─────────┐
              │ ● LIVE     │ │  Pause  │
              └────────────┘ └─────────┘
              28 px           28 px
```

**Component**: extend `<LivePill>` (shipped) with two new states:

| State | Visual | Text | Pulse | Shape glyph |
|---|---|---|---|---|
| `live-tailing` | `--state-live` filled bg, white text | `● LIVE` | dot pulses 1.5s | implicit (filled pill) |
| `paused` | `--bg-panel`, `--text-secondary` text, 1 px `--border-strong` | `▣ PAUSED · T-12s` | none | square glyph in front of text |
| `ended` | `--bg-panel`, `--text-tertiary` | `■ ENDED` | none | filled square |

The `▣` / `■` square glyph carries the third channel (color, motion, shape). Achromatic users see the shape change; reduced-motion users see the same shape change without the pulse.

**Pause button** (sibling): `<button>` 28px tall, `--type-micro`, label toggles `Pause` ↔ `Resume`. Spacebar shortcut shown via `<KbdHint>` in the footer hint bar. Click region 80×28 (HIG comfortable).

**+N-new chip** (`<NewSpansChip>` reused from replay-node-graph iter-1): drops in 12 px below the pill on Resume, 2s lifetime. On click, snaps to live (same handler as Resume's edge-attach).

---

## 3. Subagent fan-out visual — final answer

PM proposed swimlane row. **I'm keeping it.** Reasons:

1. **Real corpus check**: scanning the dogfood session corpus, fan-out depth is 1 (main → N subs), never 2. A DAG would degenerate to a star — visually noisy, no information gain over a row.
2. **Spawn order is the dominant temporal cue** users want; a row preserves it natively (left = old, right = new). A DAG hides this in node coordinates.
3. **Inspector already does drilldown**, so a tile click is a richer surface than any in-graph affordance we'd build.

Final: `<SubagentSwimlane>` — horizontal flex row, each child is a `<LiveAgentTile>`, gap 12px, scroll-snap on tile width, live-tail re-anchors right edge (200ms cubic-out). Overflow-left edge gets a 16px `--bg-panel`-to-transparent mask so half-visible old tiles don't look broken.

**If >6 alive**: scroll horizontally, no wrap. A small `← N earlier` chip appears on the left edge once any tile has scrolled out (click to scroll-snap leftmost-active into view).

---

## 4. `<LiveAgentTile>` — the new primitive

288 × 168 px (default density). Composition (top → bottom):

```
┌─ <agentType> chip · +4.2s after spawn ────────── badge ─┐
│  ↳ Task: dev                              ● running     │  ← header row, 28 px
├─────────────────────────────────────────────────────────┤
│  [KindIcon 16] file_edit src/parser.rs                  │  ← active tool slot, 32 px
│   ◐ 1.4s elapsed                                        │     (1+ slots, stack to a max of 3 then "+N" chip)
├─────────────────────────────────────────────────────────┤
│  opus-4 · 38.4k → 5.1k                                  │  ← model + tokens, 18 px
│  ▕████████░░░░░░░░░░░▏  43.5k / 200k  (22%)            │  ← context bar, 18 px
└─────────────────────────────────────────────────────────┘
                                                              ← footer (none) — entire tile is click target
```

**Active tool slot — currently-running vs completed-within-window** (color-blind safe channel multiplexing):

| State | Icon prefix | Text status | Animation | Background |
|---|---|---|---|---|
| `running` | spinner glyph `◐` rotating 1s linear | `<tool> · 1.4s elapsed` (live ticker, 100ms tick) | spinner only | `--bg-row-hover` (subtle wash) |
| `just-completed` (within window, ≤ 5s ago) | check glyph `✓` | `<tool> · 142 ms` (static) | opacity ramp 1 → 0.55 over 5s, linear | none (default panel bg) |
| `failed` | `✕` glyph + 1.5px `--state-error` outline on the slot row | `<tool> · failed (exit 1)` | static | `--state-error @ 6%` wash |
| `awaiting result` | hollow `◌` glyph | `<tool> · awaiting…` | hollow ring slow-pulse 2.4s | `--state-waiting @ 6%` |

Channels: **shape** (`◐` `✓` `✕` `◌`) + **motion** (spin / fade-only / static / soft-pulse) + **text** + color (last). Color-blind users discriminate via the first three channels; QA may verify by greyscale screenshot diff.

**Tile-level status badge** (top-right of header): reuses `Badge` variants — `live` (running), `idle` (≥ 10s without a span), `waiting` (awaiting tool result), `ended` (exited). Badge text is the source of truth for status; it's redundant with the active tool slot for users who only glance at the badge.

**Context bar tinting** (AC15): 0–69% `--accent`, 70–89% `--warn`, ≥90% `--state-error`. The bar **also gains a 1.5px right-edge tick stroke** at the threshold transitions (`▕████|░▏`) so achromatic users see the threshold, not just the color shift.

**Unknown context window** (`?` denominator, AC16): bar renders as 1px hairline `--border-strong` track with no fill, label reads `38.4k / ?`. The `?` is in `--text-tertiary` italic. We never guess.

**Ended tile** (within 30s grace): identical layout, all text → `--text-tertiary`, bar → 1 px hairline only, header status text reads `exited (Xs ago)`. Linear opacity ramp 1 → 0.4 over the last 5s of grace, then collapse to ended-strip row.

**Tile click**: opens Inspector (mode-stable chrome) with the agent's body slot (§ 5.1).

**Tile dimensions across breakpoints**:
- ≥ 1280px viewport: 288 × 168px (default).
- 1024–1279px: 256 × 168px.
- < 1024px: tiles wrap to a single column at full width, max 3 rows visible (rest scroll); main agent stays full-width.

---

## 5. Inspector body slot extensions

Three new `<NodeBody>` kind-extensions (live in `src/inspector/bodies/`):

### 5.1 `<SubagentLiveBody>` — opened from a tile click
Layout (top → bottom):
- Identity card (reuses `<StepIdentityCard>`): kind = `subagent_dispatch`, primary line = agent type, secondary = `spawned at <wallClock> · <relative>`.
- **Aggregates strip**: 3 stat boxes — `INPUT` `OUTPUT` `CONTEXT %`, each `--type-title` number + `--type-meta` label, divided by 1px `--border-hairline`.
- **Active tool calls** section header (`ACTIVE`, `--type-micro --text-tertiary`) + list of in-flight `<ActionChip>`-style rows (one per concurrent call; rare).
- **Recent timeline** section: vertical list of last 8 spans owned by this agent, using the existing `<TimelineRow>` compact density. Each row clickable → drills further into the standard span detail.
- **Files touched by this agent** section: inline mini-version of `<FilesTouchedPanel>` filtered to `parentId = thisAgent`.

Body refresh cadence: subscribes to the same store as the tile; updates within `flow.live.tile_repaint` budget.

### 5.2 `<InflightToolCallBody>` — opened from clicking a tile's active tool slot directly
Reuses the canonical kind-aware body (e.g., `<BashOutputPanel>` for bash, `<DiffViewer>` for file_edit) but with an **"in-flight" header banner** at the top:

```
┌─────────────────────────────────────────────────────┐
│ ◐ RUNNING · 1.4s elapsed · pid 81234                │  ← --state-live left stripe 4px
└─────────────────────────────────────────────────────┘
```

Body content streams as data arrives (e.g., bash partial stdout). When the call resolves, the banner cross-fades to a `✓ COMPLETED · 1.6s` static row over 200ms; the rest of the body is unchanged. No re-mount.

### 5.3 `<FileTouchedBody>` — opened from a files-ticker row click
Reuses the existing `<DiffViewer>` for `file_edit` ops + a vertical timeline of the **last 10 ops on that path** within the live window:

```
┌─ src/parser.rs ─ R · 12 ops in 30s ────────────────┐
│  ✏ EDIT  +12 / -3   2.1s ago      [Open in Finder] │
│  ✏ EDIT  +4  / -0   5.4s ago                       │
│  ✏ EDIT  +8  / -2   6.1s ago                       │
│  📖 READ           11s ago                          │
│  📖 READ           14s ago                          │
│  …                                                  │
└─────────────────────────────────────────────────────┘
```

Click any row → drills to the canonical span body. Headed by the existing `<NodeBody>`-style identity card (kind = `file_edit`, primary = path).

---

## 6. Files ticker — bottom rail

Extends `<FilesTouchedPanel>` (shipped in session-agent-detail) with a **live-window mode** prop. New behaviors:

- **Default sort**: `last-touched DESC`. Sort toggle is a 2-pill segmented control (`last-touched ▾ | count ▾`) in the header right.
- **Cap**: 50 visible rows; `+N more →` opens an inline sheet (modal-less, slides up from the rail) that lists the rest, still bounded by the live window.
- **Op-mix glyphs**: each row's op column shows `R E E E W` style — letters in the canonical kind color, sized by share of ops on that path (within `--type-micro` to `--type-meta` size range). Glyph row is computed from the count vector and capped at 8 visible glyphs (`+N` suffix beyond).
- **Row click**: opens Inspector with `<FileTouchedBody>` (§ 5.3).
- **Repaint budget**: `flow.live.files_ticker_repaint` p95 < 8ms — enforced via virtualization (`react-window`, same library used by `TimelineView`). Rows ≥ 50 always virtualize.
- **Drag-resize handle**: 4px tall, `--gray-3`, full-width, between subagent swimlane and ticker header. Cursor `row-resize`. Persists height to `localStorage['agent-viz.flow.tickerHeight']`. Bounds: 120px (1 row + header) to `40vh`.

---

## 7. Empty / degraded states

| State | Component | Copy |
|---|---|---|
| No active session selected | `<EmptyState>` | Headline: **"Pick a session to watch live."** Body: *"Or open Replay (⌘2) to inspect a finished session."* CTA: `Open Replay (⌘2)` button → routes to `⌘2`. |
| Session attached, no activity in window | dimmed shell + inline 1-line banner above the swimlane | *"Quiet for the last 60 s. Last activity: `<KindIcon> file_edit src/parser.rs` · 1m 14s ago."* Tiles continue to render in their last-known state. Banner uses `--text-secondary` `--type-meta`. |
| Paused | shell unchanged, header swaps to `▣ PAUSED · T-12s`, files ticker grays to `--text-tertiary` (no live glow), context bars freeze at last value with 1px dashed `--border-strong` overlay (the "frozen" cue) | n/a (visual only) |
| Session ended | header swaps to `■ ENDED`, tiles freeze, full-width banner at top of swimlane: *"This session ended `<relTime>`. View the full history in Replay."* with a **`Open in Replay (⌘2) →`** primary button right-aligned. | This is the only place we use a primary button affordance — the design system explicitly notes "no primary button style yet." See § 11 (RISK). |
| First-launch with no sessions on disk | Existing scaffold empty state — Flow inherits, no special variant. | n/a |

---

## 8. Replay tab — cosmetic re-headering

Out-of-scope per spec (§ 6: "Rebuilding Replay from scratch."). Cosmetic-only changes:

- **Tab label**: `⌘2 Replay` (was `⌘2 something else` — Lead/Dev confirm exact prior label).
- **Header line below tabs**: `<ReplayHeaderStrip>` — 28px tall, `--bg-panel`, `--type-meta` `--text-secondary`, content: `Replay · full session · <session id basename> · <span count>`.
- **Slow-load affordance**: the existing skeleton stays, but gains a 1-line copy below the spinner: *"Hydrating <bytes> MB — this may take a few seconds."* Once parsed, copy fades out 200ms.
- No layout, no token, no component changes beyond the header strip and the load-affordance text.

---

## 9. Three ASCII sketches

### 9.1 Idle (no activity in last 60s)

```
┌ ⌘1 Flow ──────────────────────────────────── [● LIVE] [Pause] ┐
│ session: refactor-agent-loop · main · 12.4k → 3.1k · opus-4   │
├───────────────────────────────────────────────────────────────┤
│  Quiet for the last 60 s. Last activity: 📖 file_read         │
│  src-tauri/src/watcher.rs · 1m 14s ago.                       │
├───────────────────────────────────────────────────────────────┤
│ ┌─ MAIN AGENT ──────────────────────── ● idle ─────────────┐  │
│ │  ↳ no active tool                                        │  │
│ │  opus-4 · 12.4k → 3.1k                                   │  │
│ │  ▕███░░░░░░░░░░░░░░░░░▏ 15.5k / 200k (8%)               │  │
│ └──────────────────────────────────────────────────────────┘  │
│ ┌─ SUBAGENTS ──────────────────────────────────────────────┐  │
│ │   (no active subagents)                                  │  │
│ └──────────────────────────────────────────────────────────┘  │
├───────────────────────────────────────────────────────────────┤
│ ▾ FILES TOUCHED (4)                              [last-touch] │
│   src-tauri/src/watcher.rs    R E              5  · 1m 14s ↗  │
│   src/replay/store.ts         R                1  · 1m 22s ↗  │
│   …                                                           │
└───────────────────────────────────────────────────────────────┘
```

### 9.2 Active — main + 2 subs, in-flight tool

```
┌ ⌘1 Flow ──────────────────────────────────── [● LIVE] [Pause] ┐
│ session: refactor-agent-loop · main · 38.4k → 5.1k · opus-4   │
├───────────────────────────────────────────────────────────────┤
│ ┌─ MAIN AGENT ──────────────────────── ● running ──────────┐  │
│ │  ◐ bash(cargo test --workspace) · 4.2s elapsed           │  │
│ │  opus-4 · 38.4k → 5.1k                                   │  │
│ │  ▕████████░░░░░░░░░░░▏ 43.5k / 200k (22%)               │  │
│ └──────────────────────────────────────────────────────────┘  │
│ ┌─ SUBAGENTS ──────────────────────────────[+1 new ↩]──────┐  │
│ │  ┌──────────────────┐  ┌──────────────────┐              │  │
│ │  │ Task: dev  ●run  │  │ Task: glob ●done │ →            │  │
│ │  │ ◐ file_edit      │  │ ✓ glob (12ms)    │              │  │
│ │  │   src/parser.rs  │  │ "src/**/*.rs"    │              │  │
│ │  │   1.1s elapsed   │  │  fading 0.7→0.4  │              │  │
│ │  │ opus-4           │  │ haiku-4          │              │  │
│ │  │ 8.2k → 1.4k      │  │ 1.1k → 0.4k      │              │  │
│ │  │ ▕███░░░▏ 9.6k/   │  │ ▕░░░░░▏ 1.5k/    │              │  │
│ │  │   200k (5%)      │  │   200k (1%)      │              │  │
│ │  └──────────────────┘  └──────────────────┘              │  │
│ └──────────────────────────────────────────────────────────┘  │
├───────────────────────────────────────────────────────────────┤
│ ▾ FILES TOUCHED (11)                           [last-touch ▾] │
│   src/parser.rs           R E E E W       12  · 2s ago    ↗   │
│   src-tauri/src/lib.rs    R E              4  · 6s ago    ↗   │
│   tests/e2e/flow.spec.ts  R                1  · 18s ago   ↗   │
│   …                                                           │
└───────────────────────────────────────────────────────────────┘
```

### 9.3 Paused with +N-new pill

```
┌ ⌘1 Flow ──────────────────────────────── [▣ PAUSED · T-12s] [Resume] ┐
│ session: refactor-agent-loop · main · 38.4k → 5.1k · opus-4         │
│                                                       [+34 new ↩]    │  ← 28px chip, 2s lifetime
├──────────────────────────────────────────────────────────────────────┤
│ ┌─ MAIN AGENT ──────────────────────── ● running (frozen) ────────┐  │
│ │  ◐ bash(cargo test --workspace) · 4.2s elapsed   [▒▒frozen▒▒]  │  │  ← 1px dashed overlay
│ │  opus-4 · 38.4k → 5.1k                                          │  │
│ │  ▕████████░░░░░░░░░░░▏ 43.5k / 200k (22%)  ── frozen ──        │  │
│ └─────────────────────────────────────────────────────────────────┘  │
│ ┌─ SUBAGENTS (frozen at T-12s) ───────────────────────────────────┐  │
│ │  ┌──────────────────┐  ┌──────────────────┐                     │  │
│ │  │ Task: dev   ▒    │  │ Task: glob  ▒    │ →                   │  │
│ │  │ ◐ file_edit      │  │ ✓ glob           │                     │  │
│ │  │  (frozen 1.1s)   │  │  (frozen)        │                     │  │
│ │  └──────────────────┘  └──────────────────┘                     │  │
│ └─────────────────────────────────────────────────────────────────┘  │
├──────────────────────────────────────────────────────────────────────┤
│ ▾ FILES TOUCHED (11) — frozen                  [last-touch ▾]        │
│   src/parser.rs           R E E E W       12  · was 2s ago  (gray)   │
│   …                                                                  │
└──────────────────────────────────────────────────────────────────────┘
                                                  Spacebar to resume   │
```

---

## 10. New tokens & components (also added to DESIGN-SYSTEM.md)

### Tokens

| Token | Value | Use |
|---|---|---|
| `--live-tile-w-default` | `288px` | LiveAgentTile default width |
| `--live-tile-w-compact` | `256px` | LiveAgentTile compact width (1024–1279px viewport) |
| `--live-tile-h` | `168px` | LiveAgentTile height (fixed) |
| `--live-tile-pad` | `--space-3` (12px) | LiveAgentTile internal padding |
| `--live-tile-gap` | `--space-3` (12px) | Gap between tiles in swimlane row |
| `--live-main-strip-h` | `140px` | MAIN AGENT strip height (taller than session-agent-detail's 72px because it carries the active tool slot too) |
| `--live-swimlane-h` | `188px` | Subagent swimlane row height (tile height + 12px top/bottom pad − ruler) |
| `--live-ended-strip-h` | `24px` | Collapsed ended-tile strip height |
| `--live-ticker-h-default` | `220px` | Files ticker default height |
| `--live-ticker-h-min` | `120px` | Files ticker min after drag-resize |
| `--live-ticker-h-max` | `40vh` | Files ticker max after drag-resize |
| `--live-ctx-bar-h` | `6px` | Per-tile context bar height |
| `--live-ctx-warn-pct` | `70` | Amber threshold (consumed by JS) |
| `--live-ctx-danger-pct` | `90` | Red threshold (consumed by JS) |
| `--live-tool-slot-h` | `32px` | Active tool slot row height |
| `--live-tool-slot-stack-max` | `3` | Max in-flight slots before "+N" chip |
| `--live-exit-grace-ms` | `30000` | Exited-tile grace period (ms) |
| `--live-exit-fade-window-ms` | `5000` | Last-N-ms of grace where opacity ramps |
| `--live-tail-reanchor-ms` | `200` | Swimlane right-edge re-anchor animation |
| `--live-newchip-lifetime-ms` | `2000` | +N-new chip total lifetime (200 in / 1600 hold / 200 out) |
| `--live-perfhud-reserve-w` | `104px` | Right-padding reserve on last ticker row to avoid PerfHud overlap |
| `--live-perfhud-reserve-h` | `56px` | Bottom-padding reserve in ticker for the same reason |
| `--state-running-glyph-spin-ms` | `1000` | `◐` spinner rotation period |
| `--state-completed-fade-window-ms` | `5000` | `✓` opacity ramp 1 → 0.55 |

### Components (new)

- **`<LiveFlowShell>`** — top-level wrapper for ⌘1 Flow. Composes `<SessionHeader>` + `<LiveHeaderBar>` + `<MainAgentLiveStrip>` + `<SubagentSwimlane>` + (optional) `<EndedTileStrip>` + `<LiveFilesTicker>`. Subscribes to a new `useLiveFlowStore` (Dev's call on store layout; reuse `src/replay/store.ts` selection atom per AC31).
- **`<LiveHeaderBar>`** — 28px row carrying the LIVE/PAUSED `<LivePill>` extension + Pause/Resume button + +N-new chip slot. Spacebar handler attached at this level when Flow has focus.
- **`<MainAgentLiveStrip>`** — 140px panel (one taller variant of the shipped `<MainAgentStrip>` from session-agent-detail). Adds the active-tool-slot row + the per-tile context bar.
- **`<SubagentSwimlane>`** — horizontal flex container, `overflow-x:auto`, scroll-snap-type: x mandatory, snap on `--live-tile-w-default + --live-tile-gap`. Children = `<LiveAgentTile>`. Fade-mask on left edge (16px) when scrolled.
- **`<LiveAgentTile>`** — see § 4. New component family, no equivalent shipped. Composes `<KindIcon>` + `<Badge>` + a new `<ActiveToolSlot>` + `<ContextBar>`.
- **`<ActiveToolSlot>`** — 32px row with state-driven shape glyph + status text + (when `running`) live elapsed-time ticker (100ms tick, throttled via rAF). Stack to a max of 3 in-flight slots, then `+N` chip.
- **`<ContextBar>`** — 6px tall, full-tile-width minus padding. Tracks fill % with threshold-tinted color (accent → warn → danger) + a 1.5px tick stroke at the threshold position. Empty `?` denominator state renders as a 1px hairline track.
- **`<EndedTileStrip>`** — 24px collapsed row at swimlane bottom listing exited subagents (`<agentType> · <relTime>`). Click an entry → re-expands a frozen tile in-place for forensic inspection.
- **`<LiveFilesTicker>`** — composition wrapper around the shipped `<FilesTouchedPanel>` with `mode="live"` prop, the segmented sort control, and the drag-resize handle.
- **`<LiveTickerResizeHandle>`** — 4px tall row-resize handle. Persists height to localStorage.
- **`<NewSpansChip>`** — already shipped (replay-node-graph iter-1); reused unchanged in new position.

### Components (extended)

- **`<LivePill>`**: add `paused` and `ended` states with the `▣` / `■` shape glyphs.
- **`<Badge>`**: no new variants needed; reuse `live` / `idle` / `waiting` / `ended` / `failed`.
- **`<NodeBody>`**: register three new kind extensions — `subagent-live`, `inflight-tool-call`, `file-touched-live`. Each is a thin composition of existing bodies + a header card.
- **`<FilesTouchedPanel>`**: add `mode: "session" | "live"` prop. `"live"` enables the segmented sort control, the live-window cap (50 + sheet), and registers the `flow.live.files_ticker_repaint` perf marker on every render.

---

## 11. Accessibility

- Status conveyed via **shape + motion + text + color** on every live affordance (LIVE pill, active tool slot, context-bar threshold). No information is color-only.
- All interactive surfaces keyboard-reachable in the order: header bar (Pause button) → MAIN tile → first subagent tile → … → ended-strip → files ticker header → files ticker rows → footer hint bar. `↑/↓/←/→` navigates within whichever container has focus.
- Spacebar (when Flow is focused) toggles pause/resume — advertised via `<KbdHint>` in footer.
- `Esc` cascades: clear tile selection → clear ticker filter → snap to live → blur to sidebar.
- `aria-live="polite"` on a hidden region announces new subagent spawns and exits, throttled to 1 per 1.5s. Active-tool-slot changes are NOT announced (too noisy); the badge change is.
- WCAG AA: every new color use is a token with verified contrast (the new tokens reuse existing palette entries, all of which were audited in their introducing iterations).
- `prefers-reduced-motion`: spinner `◐` becomes static; ramps clamp to 1 frame; live-tail re-anchor becomes a discrete jump; pulse → static dot.
- Tile width and height are fixed; long agent-type names truncate with ellipsis + Tooltip carrying the full text.

---

## 12. RISK callouts for Dev

1. **R-DEV-1: Live elapsed-time tickers (the `1.4s elapsed` text)**. With N tiles each running a 100ms tick, naive React re-render storms can blow `flow.live.tile_repaint`. Mitigate with a single rAF loop in `<LiveFlowShell>` that mutates each ticker DOM node directly via ref (out-of-React); the React tree itself only re-renders on span events. Confirm in `03-tech.md`.
2. **R-DEV-2: Files-ticker repaint pressure**. AC21 mandates p95 < 8ms per tail tick. With 50 virtualized rows + op-mix-glyph recomputation, the recompute path is the hot spot — memoize the glyph row by `(opCounts hash, lastTouched)`; never recompute on cursor blink.
3. **R-DEV-3: Context-bar threshold tick stroke**. The 1.5px tick stroke at 70% / 90% must not overlap the bar's fill end — clamp position to `[bar-end-2px, bar-end+2px]` band. Visual regression baselines required at exactly 69 / 70 / 89 / 90 / 91 %.
4. **R-DEV-4: PerfHud reservation**. The 104×56px no-paint zone in the ticker's bottom-right corner must hold even under drag-resize. Test by resizing the ticker to 120px (min) and confirming the last row still has the right-padding reserve. The HUD doesn't always mount, but the reserve is *unconditional* (we don't want layout shift on `?perf=hud` toggle).
5. **R-DEV-5: Inspector body slot stability**. The three new bodies (`SubagentLiveBody`, `InflightToolCallBody`, `FileTouchedBody`) MUST register through the existing `<NodeBody>` kind dispatch; do not fork the inspector chrome. Reviewer will flag any fork as an AC22 violation.
6. **R-DEV-6: Tile entrance animation perf**. New subagent tiles slide in from the right edge over `--motion-standard` (200ms). On a fast spawn burst (5 tiles in 1s) the parallel transforms can jank. Use `transform: translateX()` only (no `width` animation); compositor-only path. Stagger spawns by 40ms if simultaneous.
7. **R-DEV-7: Ended-tile collapse race**. A tile that exits at T can re-receive a late `subagent_return` post-aggregation span. Idempotent: collapse handler keys on `(agentId, exit_seq)`; second event is a no-op.
8. **R-DEV-8: Drag-resize and `vh` unit**. `--live-ticker-h-max: 40vh` must be re-evaluated on window resize; if the user shrinks the window so the persisted localStorage height exceeds 40vh, snap to 40vh on next render. Don't trust persisted heights blindly.

---

## 13. References

- Datadog Live Tail (`01-competitors.md` § B5) — borrowed wholesale for the LIVE / Pause / +N-new affordance language. Channel-multiplexed for color-blind safety beyond Datadog's color-only treatment.
- macOS Activity Monitor (`01-competitors.md` § B6) — entity-per-tile + per-tile gauges + click-for-detail. Our context bar is the agent-domain analogue of CPU/memory bars.
- Linear cycle view + Notion sidebar — fixed-width tile + bottom rail composition pattern (verified against published screenshots; no fetch needed for layout idea).
- Shipped agent-viz precedents:
  - `<MainAgentStrip>` (session-agent-detail) → extended into `<MainAgentLiveStrip>`.
  - `<FilesTouchedPanel>` (session-agent-detail) → extended via `mode="live"` prop.
  - `<ActivityMiniStrip>` (session-agent-detail) → conceptually superseded for the live cockpit by the per-tile model; the strip itself stays alive in session-agent-detail.
  - `<LivePill>` (replay-node-graph iter-2) → extended with `paused` / `ended` shape-glyph states.
  - `<NodeBody>` registry (replay iter-3) → three new kind bodies.
