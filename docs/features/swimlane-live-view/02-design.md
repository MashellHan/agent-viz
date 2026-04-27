# swimlane-live-view — Design

**Iteration**: 1 (Designer) · **Status**: ready for Dev · **Date**: 2026-04-27

> Companion artifacts in `screenshots/`:
> - `02-lane-anatomy.svg` — annotated lane + sub-lane + states
> - `03-dot-matrix.svg`   — 19 kinds × 4 states (default / hover / selected / error)
> - `04-burst-glyph-zoom.svg` — burst-cluster glyph at 3 zoom levels
> - `05-app-layout-three-pane.svg` — full-window mock @ 1440 × 900
> - `06-density-30-lanes.svg` — 30 lanes at compact density

---

## 1. App-level layout decision

**Three-pane** layout (decided). The PM spec already proposed this; I confirm
it as the right call after reviewing the existing two-pane shell and the
candidates below.

```
┌──────────────┬───────────────────────────────────────────┬─────────────┐
│ SessionList  │ Swimlane (NEW · main canvas)              │ RightPane   │
│ 200 px       │ flex (≥ 880 px at 1440 wide)              │ 360 px      │
│ (was 360)    │ toolbar + lanes + ruler + idle/ended      │ unchanged   │
└──────────────┴───────────────────────────────────────────┴─────────────┘
```

### Why three-pane (defended)

I considered four alternatives:

| Option | Why rejected |
|---|---|
| **Top-level tabs** ("Sessions" / "Swimlane") | Discoverability is fine, but the swimlane's value *is* "five lanes side-by-side"; pushing it behind a tab makes the user mode-switch to inspect a single span. We lose the link from "lane" → "spans for this lane in the right pane" — the unique sell. Rejected. |
| **View toggle on SessionList** (list ↔ swimlane on the left) | Crushes the lanes into 360 px; makes the dot row 130 px wide, useless. Rejected. |
| **Separate window** | Tauri can do it, but breaks single-selection (which session is "current"?) and doubles the window-management burden. Rejected. |
| **Replace the SessionList in swimlane mode** | Plausible, but the lane-header already carries the same identity (state dot + cwd basename + meta) — redundant in a way that degrades fast at 30 lanes. Better to **shrink** the SessionList from 360 → 200 px (one-line rows, basename only, hover-tooltip for full path) and keep it visible. Mei still uses ⌘K filter, ↑↓ to reach historical sessions; collapsing it loses that. |

**Total width math @ 1440**: `200 + 880 + 360 = 1440`. Exact fit. On 13" (1280) the SessionList collapses to 0 via `⌥1` — the Swimlane's lane headers carry the identity. The user keeps `⌥2` to hide the right pane (full-width dot wall).

### What changes vs. session-foundation today
- `SessionList` rows: 56 → 40 px tall, single-line (state dot + basename + relTime). Two-line layout moves to a `Tooltip` on hover. Selection still drives the right pane *and* now drives the focused swimlane row.
- A new top toolbar (40 px) above the swimlane only — does not extend over the SessionList or RightPane.
- A new footer hint bar (24 px) spans the full window — replaces the implicit "press ?" affordance with explicit shortcuts for the focused pane.

---

## 2. UX flow (the 6-second story)

```
T+0.0  Mei opens agent-viz (⌘ Tab from a Claude terminal).
T+0.4  Cold-start render: 5 live lanes paint (cold-start AC: < 1.5 s).
       Her eye lands on the WAITING lane — amber pulse on the right edge.
T+1.2  She presses ↓ ↓ to focus that lane.  RightPane updates to its spans.
T+2.5  She reads the pending bash command in the right pane.
T+4.0  She ⌘-Tabs back to that terminal and approves.
T+5.5  Approval flips the lane back to LIVE — green dot resumes.
```

Secondary flow (Rewind):

```
shift-wheel ←  → enters Rewind. ●LIVE pill dims. Vertical dragger appears.
On every lane, the dragger picks the most-recent dot ≤ cursor wall-clock.
RightPane pins to that span on the focused lane.
End / L / click ●LIVE → snap forward to live; resume sliding window.
```

---

## 3. Lane anatomy (see `02-lane-anatomy.svg`)

### Default density (48 px tall)

```
┌──── LaneHeader 200 px ────┬───── Plot area (flex) ──────────────┐
│ ●  agent-viz       2s ago │  ·  ·  ▲  ●  ◆     ●        ⌬  ●   │  ← y=24 dot midline
│ CC  main · 168 spans LIVE │              ─────────────╮         │
└────────────────────────────┴──────────────────────────│─────────┘
                                                       live edge (1 px --state-live)
```

| Region | Width | Contents |
|---|---:|---|
| **State strip** | 4 px | left-edge color band, only when lane is `selected` (uses `--accent`) |
| **State dot + title** | 60 px | 8 px state dot (live/idle/waiting/ended) + `--type-title` (12 px) basename, mid-ellipsized |
| **Source chip + meta** | 140 px | `SourceBadge` (CC/CX/CR) + branch + `· N spans` in `--type-meta` |
| **Anchored time** | right-aligned in header | `--type-meta` "2s ago" / "8m ago", and below it a `--type-micro` `LIVE` / `IDLE` / `WAITING` / `ENDED` label colored by state |
| **Plot area** | flex | grid background 40 px = 10 s in 10m view; dot row at midline |

### Sub-lane (24 px tall — see § 7)

Inserts directly under the parent lane between `subagent_dispatch` and
`subagent_return`. Inherits the parent's x-axis. Header indents 16 px and
shows `↳ <agentType>` in `--kind-subagent` (orange) at `--type-micro`.

### Per-state lane treatments

| State | Background | Header signal | Plot signal |
|---|---|---|---|
| `live` | `--bg-app` | green state dot, "LIVE" label | dots full opacity, 1 px green hairline at right edge |
| `idle` | `--bg-app` + 4% `--state-idle` overlay | amber state dot, "IDLE" label, "8m ago" | dots fade to `--text-secondary` |
| `waiting` | `--bg-app` + 6% `--state-waiting` overlay | amber state dot, "WAITING" label | **6 px ASK pip** at right edge + 3 px pulsing band (2.4 s) |
| `ended` | auto-collapses to 16 px lane height | gray state dot, "ENDED · 3h ago" | single 1 px hairline of dots @ alpha 0.5 |
| `selected` | `--bg-app` + 5% `--accent` overlay + 2 px `--accent` left strip | bold title | nothing extra (selection is structural, not chromatic) |
| `focus` (kbd) | 2 px `--focus-ring` inset | — | — |

---

## 4. Dot language (see `03-dot-matrix.svg`)

### The matrix (Dev: implement verbatim)

| `kind` | Shape | Size | Fill token | Failure variant |
|---|---|---:|---|---|
| `user_message`       | square        | 6 | `--text-body`        | + 1.5 px `--state-error` outline (rare) |
| `assistant_text`     | square        | 6 | `--text-body`        | n/a |
| `assistant_thinking` | hollow circle | 5 | `--text-secondary`   | n/a |
| `file_read`          | circle        | 5 | `--text-body`        | + outline |
| `file_edit`          | circle        | 7 | `--accent`           | + outline |
| `file_write`         | circle        | 7 | `--accent`           | + outline |
| `bash`               | circle        | 7 | `--text-primary`     | **+ outline (non-zero exit)** |
| `grep`               | circle        | 5 | `--text-secondary`   | + outline |
| `glob`               | circle        | 5 | `--text-secondary`   | + outline |
| `todo_update`        | circle        | 5 | `--text-body`        | n/a |
| `web_fetch`          | circle        | 6 | `--text-body`        | + outline (`!a.ok`) |
| `web_search`         | circle        | 6 | `--text-body`        | + outline |
| `mcp_tool_call`      | circle        | 7 | `--kind-mcp`         | **+ outline (`!ok`)** |
| `skill_invoke`       | **diamond**   | 7 | `--kind-skill`       | + outline |
| `subagent_dispatch`  | circle        | 8 | `--kind-subagent`    | + outline (rare) |
| `subagent_return`    | hollow circle | 8 | `--kind-subagent`    | + outline (`!ok`) |
| `hook_fired`         | **triangle**  | 6 | `--kind-hook`        | + outline (hook failure) |
| `tool_other`         | circle        | 5 | `--text-secondary`   | + outline |
| `unknown`            | hollow circle | 4 | `--text-tertiary`    | n/a (already low-confidence) |

### Per-dot states (visual rules)

- **Default** — render shape × size × fill from the matrix above.
- **Hover** — 1 px halo `--bg-row-hover` 2 px outside the dot; `Tooltip` opens after `--motion-micro` (120 ms; spec said 280 px tooltip — confirmed).
- **Selected** — 2 px `--focus-ring` (`--accent`) circle 3 px outside the dot. Persists until user selects another dot or presses `Esc`.
- **Error / failure** — adds 1.5 px `--state-error` outline (the dot fill stays). For `bash` non-zero exit and `mcp_tool_call`/`web_fetch` failures this is the canonical signal.
- **Entrance (newest)** — spawn at +6 px scale, decay to native size over `--motion-micro` (120 ms). `prefers-reduced-motion` clamps to 0.

### Color-blind safety
Square / circle / diamond / triangle on the four most-loaded kinds (conversation, default tools, skill, hook) means all four are independently identifiable without color.

---

## 5. Burst-cluster glyph (Q2 — decided)

See `04-burst-glyph-zoom.svg`.

**Trigger**: ≥ 5 dots in a 200 ms window AND any pair < 2 px apart at current zoom.

**Glyph**: a `--radius-pill` capsule, **22 × 12 px**, fill = `dominantKindColor @ 14% alpha`, 1 px `--border-strong` border, label `·N` in `--type-micro` weight 600 `--text-body`. For `N ≥ 99` render `·99+`.

**Hover behavior**: capsule expands into a **vertical inline strip** centered on the capsule x — each child dot stacks at native size on a 1 px dashed `--border-hairline` axis, 8 px between dots, capped at 12 dots before scrolling. Each dot in the strip is independently clickable. Strip dismisses on mouse-out + 300 ms.

**Why a capsule, not a thin vertical bar** (Q2 alternative considered):
A bar reads as "duration / range" (it implies continuous occupancy). A capsule with a count reads as "discrete cluster, N items" — which is the truth. The bar would compete with the live-edge hairline visually. The capsule's faint kind-color tint preserves the single most-useful piece of info (which kind dominated this burst — usually `bash` spam or `mcp` chain).

**Glyph never grows past 22 × 12 across zoom levels** — a 50-event burst should not become a 100 px slab. Density of *information* stays constant; the user expands to see detail.

---

## 6. Time axis (ruler)

### Modes

- **Wall-clock (default)** — x = real seconds. Ruler shows minor ticks every 10 s, major ticks (labeled) every 1 min in the 10m view. Labels are **relative** (`−9m`, `−8m`, …, `NOW`) for live/recent reading, **absolute** (`17:42`) when the user opens the 1h or 6h zoom (≥ 1 min between major ticks → relative becomes mush).
- **Elastic-gap (⌘E toggle)** — any continuous silence > 30 s collapses to a **silence stamp**: a 12 px wide region containing a vertical 1 px dotted `--border-strong` line and a `--type-micro` label `··· 4m12s ···` centered on it. Background of the stamp is `--bg-panel` (a half-tone). Wall-clock resumes immediately on either side. Visually the stamp is a *seam*, not a *space*.

### Ruler styling

- Strip 22 px tall, sits *under* the lane stack and the idle/ended dividers.
- Background `--bg-panel`. 1 px `--border-hairline` top + bottom.
- Major ticks: 6 px tall in `--gray-4`, label below in `--type-meta` `--text-secondary`.
- Minor ticks: 3 px tall in `--gray-3`.
- "NOW" sits flush right, weight 600, color `--state-live`.
- The live-edge hairline (1 px `--state-live`) extends from the ruler up through every lane.

---

## 7. Sub-agent treatment (PM picked bracketed sub-lane — **confirmed**)

I evaluated the alternative "permanent child lane" again against the 30-lane density target:

- 8 active sessions × ≤ 3 sub-agents each = up to 32 always-on lanes. At default density (48 px) that's 1536 px — already past the 13" laptop target.
- The bracketed sub-lane keeps the steady-state count = active sessions (5–8), and only exceeds it during the actual lifetime of a sub-agent. Empirically (777-session corpus) sub-agents live for tens of seconds, not minutes — so the layout perturbation is bounded.

**Visual recipe**:
- On `subagent_dispatch` arrival: insert a 24 px tall sub-lane *immediately below* the parent lane (push siblings down with `--motion-standard` 200 ms). Sub-lane background `--bg-app` (no overlay).
- Header indents 16 px past the parent header inset; renders `↳ <agentType>` in `--kind-subagent` color, `--type-micro` letter-spacing 0.04em.
- A 1.2 px `--kind-subagent` (`--orange`) bracket starts at the parent dispatch dot's x and y (bottom of lane), curves down to the sub-lane top-left, and runs as a horizontal hairline along the sub-lane's top edge until the matching `subagent_return` x — where it terminates with a small return tick.
- Sub-lane child dots: same matrix as parent dots but **−1 size** for hierarchy (e.g., `bash` becomes 6 px, `mcp_tool_call` becomes 6 px).
- On `subagent_return`: collapse sub-lane (200 ms reverse motion). Leave a **persistent 1 px `--orange` underline** on the parent lane spanning `[dispatch.x, return.x]` — so the user can see "a sub-agent lived here" after collapse.

**Depth > 2** (Q1): render up to depth 2 visible sub-lanes. The 3rd+ level dispatches render the standard `subagent_dispatch` dot on the deepest visible parent and decorate it with a `+N` chip (8 × 12 px capsule, `--kind-subagent` 14% fill, label in `--type-micro`) above the dot. Hover lists the names.

---

## 8. Live ↔ Rewind interaction

| Trigger | Effect |
|---|---|
| `shift + wheel ←` or drag the time ruler | Enter Rewind. ●LIVE pill in toolbar dims to 50%. Sliding window pauses. Vertical dragger appears at cursor x, color `--accent`, 1 px solid + 8 px diamond head at top. |
| Cursor moves in Rewind | On every visible lane, the dragger selects the most-recent dot at or before cursor.wallClock. Selected dots get the 2 px accent ring. RightPane scrolls + highlights the focused lane's dot. |
| **A new dot arrives while user is in Rewind** | Dot **renders at its real wall-clock x** (which may be off-screen to the right). Live edge hairline keeps advancing. ●LIVE pill begins a soft amber pulse to advertise "you are missing live activity". On the dimmed pill, a small `+N` badge ticks up with the count of dots arrived during Rewind. |
| `End` / `L` / click ●LIVE | Snap forward (200 ms `--motion-standard`). Pill un-dims. Dragger retracts. Lane order **re-sorts only if user releases Rewind via End/L** — clicking the pill is "I'm done"; releasing via End is the more committed gesture. (Q3 assumption: order frozen during Rewind. Confirmed.) |
| `Esc` in Rewind | Cancels the dot selection but stays in Rewind. Second `Esc` snaps to live. |
| Click any dot (in Live or Rewind) | Selects the dot. RightPane jumps to its span. Lane focus follows. |

---

## 9. Filter UI

A single 28 px tall sub-toolbar lives **inside the swimlane toolbar** (40 px),
right-aligned:

```
[ Swimlane | List ] [ZOOM: 1m 10m 1h 6h all] [⌘E elastic]   [chips →] [●LIVE]
```

### Chips

- **State chips** — always visible, shape `--radius-pill`, 60–80 px wide, label = `<state> · N` (e.g., `live · 5`). Active state: `--accent-soft` fill + 1 px `--accent` border. Inactive: `--bg-panel` + 1 px `--border-hairline`. Default: `live` + `idle` + `waiting` active; `ended` inactive.
- **+ source** — opens a popover with the sources that have ≥ 1 session.
- **+ kind** — opens a popover with the 4 kind buckets (conversation / file ops / tools / extension), each expandable to the leaf kinds. Filtered-out kinds don't render their dots; the lane stays.
- **`⌘F`** focuses a free-text input that slides in over the chips (push them to the right; chip area scrolls horizontally). Matches against cwd basename + git branch + 8-char session id prefix. Shows result count inline.

URL hash example: `#z=10m&s=live,idle,waiting&src=cc&q=agent-`

---

## 10. Empty / loading / error / "no live sessions" states

| State | Treatment |
|---|---|
| **Cold start** | 3 grey skeleton lanes (default density) fade in over 250 ms while `list_sessions` returns. Skeleton lane: 200 px `--bg-panel` header + flex `--bg-app` plot area + a 4 px high `--border-hairline` "shimmer" sliding L→R in the plot area at 1.2 s loop. |
| **No sessions discovered** | Centered `EmptyState`: `terminal` icon (24 px), headline "No sessions yet", body "Start `claude` in any terminal — agent-viz watches `~/.claude/projects/`." CTA: `⌘R` `KbdHint` to rescan. |
| **No *live* sessions** | All sessions render with the IDLE/ENDED treatment. Above the ruler, a thin `--type-meta` row reads "All sessions idle. Last activity: 8m ago." in `--text-secondary`. |
| **Filtered to zero** | Centered: "No sessions match the current filter." + a text-button "Clear filter" that resets the URL hash to defaults. |
| **Partial-parse** (≥ 1 visible lane has unparsed) | The existing `PartialParseBanner` (32 px) renders **above the swimlane toolbar**. Sums the visible-lane unparsed counts. |
| **IPC error** | 24 px `--danger` banner above the toolbar: "Backend disconnected — last update 12s ago." + `Retry` button calling `rescan()`. Lanes freeze (do not falsely render new dots). |
| **A single lane errors** (e.g., file moved) | Lane header gets a 12 px `--danger` ⚠ icon between source chip and time. Tooltip: error text. Plot area stays with last-known dots, slight desaturation. |

---

## 11. Density rules — 1 / 5 / 30 / 100 lanes

| Lane count | Behavior |
|---|---|
| **1 lane** | Lane uses the *roomy* (72 px) density automatically *only if user hasn't set a density*. With one lane the dot row uses y=36 with 4 px halos around each dot for first-impression weight. The plot area expands; ruler stays standard. |
| **5 lanes** (default scenario) | Default density (48 px). 5 × 48 = 240 px lane stack. Plenty of room. |
| **30 lanes** | Default density still fits (30 × 48 = 1440 px) on a 16" MBP, scrolling on 13". Auto-collapse rules apply: ended lanes drop to 16 px; lanes with zero dots in the visible window sink under a `── 24 idle sessions ──` divider (collapsible). User can `[` for compact (32 px) — 30 × 32 = 960 px, fits 13" without scroll. See `06-density-30-lanes.svg`. |
| **100 lanes** | TanStack Virtual paints only viewport-intersecting lanes. The idle-divider becomes the dominant grouping. Lane sort within the divider is by `lastActivityAt` desc. Compact density required (`[` cycles); we surface a hint chip in the toolbar `100 sessions · [ for compact` for 5 s on first overflow. |

### Density toggle
`[` and `]` cycle: `compact (32px) ↔ default (48px) ↔ roomy (72px)`. Persisted in URL hash. Sub-lanes scale proportionally: 16 / 24 / 36 px.

---

## 12. Dark + light theme

All visual choices reference semantic tokens — light/dark switch at the
`:root[data-theme]` level. Two specific notes:

- **Idle/waiting lane overlays** are α-blended on top of `--bg-app`. In light mode the warm overlay reads as a faint cream wash; in dark mode as a faint gold wash. Both pass WCAG 3:1 against the lane chrome.
- **Live edge hairline** uses `--state-live` (system green). It looks louder in dark — that's intentional; the live edge is the most important meta-element.
- **Burst capsule** uses dominant-kind-color at 14% over `--bg-app`. In light mode that gives a 4–5% effective tint (still visible against the white lane); in dark it's ~14% (visible against near-black). Border `--border-strong` keeps shape definition in both.
- **SVG dots are stroked at 1 px in light mode for the small (≤ 5 px) sizes**, to avoid them dissolving into the cream background. The stroke uses the dot's own fill at 130% saturation. (Dev: implement via a single CSS rule on `.dot[data-size="5"]` etc. in light mode only.)

---

## 13. Accessibility

- **Keyboard nav**:
  - `↑` / `↓` and `j` / `k` move the **focused lane**. Focus is a 2 px `--focus-ring` inset on the entire lane row, never displaces content.
  - `Enter` opens the focused lane's spans in the RightPane (mirroring the existing SessionList behavior).
  - `←` / `→` and `h` / `l` move the **selected dot** within the focused lane (chronological).
  - `gg` / `G` jump to first / last lane.
  - `[` / `]` cycle density. `+` / `-` cycle zoom. `End` / `L` snap to live. `⌘E` toggle elastic.
  - `⌘F` focuses filter; `Esc` clears filter focus first, then dot selection, then snaps to live.
- **Screen-reader**: each lane has `role="row"` `aria-label="<basename>, <state>, <N> spans, last activity <relTime>"`. The dot row is `role="presentation"` (announcing 168 individual dots is hostile); when a dot is selected, an `aria-live="polite"` region near the lane announces `"<kind>, <summary>, <relTime>"`. Throttled to 1 message / 1.5 s.
- **Color-blind**: shape carries the same meaning as color for the four highest-leverage kinds (skill = diamond, hook = triangle, conversation = square, sub-agent = bigger). Failure outline is a separate visual channel from kind color.
- **Motion**: all entrance, sub-lane open/close, snap-to-live transitions respect `prefers-reduced-motion: reduce` → 0 ms. Pulses (waiting band, live state dot) replaced with static 100% opacity.
- **Contrast**: lane title `--text-primary` on `--bg-panel` is ≥ 7:1 in both themes. Dot fills against `--bg-app` ≥ 3:1 verified for every kind in `03-dot-matrix.svg`.

---

## 14. Motion / performance budget

| Element | Animates? | Frame cost target |
|---|---|---|
| Live edge slide (1 s/s) | yes — translate3d on a single `<g>` per lane | 0.5 ms / frame / lane @ 30 fps. 30 lanes → 15 ms / frame budget. |
| New-dot entrance (120 ms scale) | yes — CSS scale on the new dot only | one-shot, costs only at paint time |
| Sub-lane open/close (200 ms) | yes — height + sibling translate | rare; bounded |
| State badge pulse | yes — opacity at 1.5 s loop | composited; near-zero CPU |
| Waiting band pulse | yes — opacity at 2.4 s loop | composited |
| Lane background overlays | static | 0 |
| Burst capsule glow | static | 0 |
| Time-ruler tick layout | static (only repaints on zoom change) | 0 between zoom changes |
| **Rewind dragger drag** | yes — translate3d on dragger only; per-lane selection updates throttled to rAF | 60 fps required (AC5) |

### Render strategy (recommendation to Dev)
- One **canvas** (or SVG) **per lane**, not one canvas for the whole stack. This isolates repaints — a lane with no new activity does not repaint. Use `requestAnimationFrame` only for lanes that have new spans since last frame.
- Live-edge slide uses CSS `transform: translateX(...)` on the lane's plot `<g>`, ticked once / second (not per frame) — the eye reads 1 s/s slide naturally.
- TanStack Virtual on the lane stack (already used by SessionList and RightPane); offscreen lanes maintain data plane (incoming-span queue) but do not paint.

---

## 15. Q5 recommendation — Zustand vs. context-only

**Recommendation: adopt Zustand.** Reasoning from a UI-perf perspective:

- Three independent surfaces need to read **and** mutate the same selection (`selectedSessionId`, `selectedSpanId`, `cursorWallClock`, `liveEdgeMode`):
  1. SessionList (left)
  2. Swimlane lanes (center)
  3. RightPane (right)
  Plus the toolbar (filter chips, zoom, density). With React Context, every selection change re-renders every consumer subtree — at 30 lanes × ~150 spans/visible-window each that's catastrophic. Zustand's selector subscriptions let each lane subscribe to *its own* span slice + the global cursor, and skip re-render when the cursor moves into a region without changes for that lane.
- Per-lane data slices (`{ spans, lastSeenTimestamp, derivedState }`) live as a `Map<sessionId, LaneState>` in the store. Lanes use `useStore(s => s.lanes.get(id))` with shallow equality; new spans for lane A do not retrigger lane B.
- Zustand is ~1 KB and has no provider boilerplate (matters for the existing one-file App).

**Tradeoff**: it's the first non-React-stdlib state library in the project. Document in ARCHITECTURE.md ("reach for Zustand before Redux" already noted by PM) and we're done. I see no UI-perf case for context-only at this scope. Lead's call to bless into ARCHITECTURE.md.

---

## 16. Edge cases

- **Clock skew**: jsonl timestamps come from the writing process. If two lanes' clocks differ, the live edge is still drawn at *now* (local). Lane-internal x = `(ts - now) * pxPerSec`. We do not try to align cross-lane events to a single source of truth — each lane is honest about its own timestamps.
- **Long single-bash output**: stdout is in the right pane, never in the swimlane. The dot represents the bash *event*; duration goes in the tooltip.
- **Span with no timestamp**: render at the lane's `lastSeenTimestamp + 1` (1 ms after most recent), with a 1 px dotted halo to indicate "synthetic position". Logged in `unknown` taxonomy.
- **Lane that just became `ended` while focused**: drop to 16 px collapsed strip with a 200 ms ease; focus stays (kbd nav still reaches it); selection sticks.
- **Two `subagent_dispatch` events without intervening `subagent_return`** (parser bug or truncation): show two stacked sub-lanes; if depth would exceed 2, render the `+N` chip on the parent and stop expanding. Log to `OPEN-QUESTIONS.md` for QA to inspect.
- **Filter that hides the focused lane**: focus moves to the nearest visible lane; if none, focus moves to the toolbar.

---

## 17. Components inventory

### Reused from existing system (no change)
- `Badge` (state pill) — used in lane header
- `SourceBadge` — used in lane header
- `KindIcon` — used in tooltip + RightPane (not in swimlane dots themselves; dots are pure shapes for perf)
- `KbdHint` — used in footer
- `EmptyState` — used in zero-sessions / filtered-zero
- `PartialParseBanner` — used above toolbar
- `Tooltip` — used on dot hover, on lane header hover (full cwd)

### New components (Designer-spec, Dev to implement)
- `Swimlane` — top-level wrapper, owns toolbar + lane stack + ruler
- `SwimlaneToolbar` — view switcher + zoom + ⌘E + filter chips + ●LIVE pill
- `Lane` — one lane (header + plot)
- `LaneHeader` — state dot + title + source + meta + relTime
- `DotTrail` — the per-lane plot, owns the rAF scheduling for that lane
- `Dot` — shape × size × fill primitive (a single `<polygon>` or `<rect>` or `<circle>`)
- `SubLane` — child band; opens/closes with motion
- `SubLaneBracket` — the orange connector path (SVG)
- `TimeRuler` — shared bottom strip
- `LiveEdgeMarker` — 1 px green hairline that spans the lane stack
- `ScrubBar` — vertical accent dragger (Rewind only)
- `BurstGlyph` — 22 × 12 capsule + label
- `BurstStripPopover` — hover-expand vertical strip
- `SilenceStamp` — 12 px vertical dotted seam + `··· Nm Ns ···` label (elastic mode only)
- `KindFilterChip` — pill chip with active/inactive states
- `IdleDivider` — collapsible "── N idle sessions ──" row
- `EndedStrip` — 16 px collapsed lane variant
- `LaneFocusRing` — 2 px inset focus outline (kbd a11y)

---

## 18. References (with reasoning)

- **agents-observe** (`https://github.com/simple10/agents-observe`) — the dot-flow per-lane idiom; their `dashboard.gif` is the visual north star. We *reject* their span-index axis and untyped dots; we *steal* the live↔rewind toggle pattern (simpler boolean impl).
- **Datadog APM trace view** (`https://docs.datadoghq.com/tracing/trace_explorer/trace_view/`) — the waterfall's "parallel rows for parallel work" rule maps directly to our bracketed sub-lane (scoped to its lifetime, not permanent). The shared time-axis discipline is a direct port.
- **Linear** — the keyboard-first interaction model and the focus-ring conventions. Footer hint bar styled in their idiom (small, dim, contextual).
- **Arc / Raycast** — the dim-then-amber-pulse pattern on the ●LIVE pill when something happens off-screen. Less obtrusive than a notification badge, more honest than nothing.
- **Finder column view (macOS)** — the tri-pane mental model and the willingness to vary pane widths drastically without losing identity.
- **Inngest function runs** (`https://www.inngest.com/docs/platform/monitor/inspecting-function-runs`) — the filter-bar shape (status / time / app → state / source / free-text) is a direct lift.

---

## 19. Risks for Dev/QA

1. **Per-lane rAF can stampede.** If 30 lanes all schedule rAF independently the browser may not coalesce them. Use a single global rAF tick that fans out to subscribed lanes, throttle to 30 fps when any lane is in steady state.
2. **Sub-lane open/close shifts sibling lane positions** — easy to break visual continuity if other lanes also re-render at the same frame. Use `transform: translateY()` not `top:` for sibling shifts; let the open/close be a layout operation that runs once.
3. **Live edge slide vs. fresh-dot spawn collision** — if the live edge moves 1 px/100ms and a new dot spawns at the right edge, the dot can appear to "land" 1 px to the left of where it should. Mitigation: spawn dots at `now - timestamp` x-coord *after* the slide tick, not before.
4. **Burst-cluster recompute on every new dot** — clustering must be incremental, not full re-scan per dot. Maintain a per-lane sliding window of the last N=200 spans and only test against the trailing 5–10.
5. **Light-mode small-dot legibility** — dots ≤ 5 px against `--bg-app` need a 1 px stroke in their own color at higher saturation, otherwise they vanish. Verified in design; QA must check on a real macOS retina display, not just dev tools.

---
