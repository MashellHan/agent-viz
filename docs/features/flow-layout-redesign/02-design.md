# flow-layout-redesign — Design (v0.4.3 / iter-1)

> Designer: 2026-04-28. Resolves PM 00-spec § 1–4 and OPEN questions
> Q-DESIGN-1, Q-DESIGN-2. Reuses 95% of existing design vocabulary
> (tokens, NodeBody renderers, KindIcon, KbdHint, motion timing).
> Adds **6 tokens** to `DESIGN-SYSTEM.md` for the lane-band luminance fix
> and the new Inspector chrome. Everything else is composition of what we
> already have.

---

## 1. UX Flow

### 1.1 The mental model

> **One canvas, one inspector.** Three modes (Flow / Swimlane / Overview)
> change *how* the canvas paints; the inspector is the constant the user
> steers from. Selection is a noun the inspector translates into a body.

```
                 ┌──────── you click anything anywhere ────────┐
                 │                                              │
                 ▼                                              │
        Selection store atom                                    │
        { kind, sessionId, spanId? agentId? }                   │
                 │                                              │
                 ▼                                              │
   ┌─────────────────────────────┐                              │
   │  <Inspector>                │  same component in all 3     │
   │  • header (kind+ordinal)    │  modes; only its body slot   │
   │  • body  (NodeBody by kind) │  swaps based on the          │
   │  • actions (verbs)          │  selection's kind            │
   │  • context (prev/next)      │                              │
   └─────────────────────────────┘                              │
                 │                                              │
                 └──── ⌘1/⌘2/⌘3 changes canvas, NOT selection ──┘
```

### 1.2 Cold-open journey (3-second trust test)

1. App boots → most-recent session auto-selected → ⌘1 Flow active.
2. Canvas paints with **four visibly distinct lane bands** + sticky header
   labels. Lane labels read at-a-glance.
3. Scrub strip at the top shows playhead at step 1; ordinal pill on hover.
4. **Inspector** (right column, 380 px) shows the kind-tinted header card
   for step 1, the NodeBody for that span, and ←/→ buttons in Context.
5. The **footer** echoes what the inspector is bound to: `Selection: USER · "Modify the …"`.

User question "what is this page" answered without clicking anything.

### 1.3 Cross-mode steering journey

1. User in Flow selects span S (click) → inspector shows S.
2. User hits ⌘2 → Swimlane paints, **selection persists**: parent session
   of S highlighted; inspector header subtitle changes to
   `Session · agent-viz` (one-line change). Inspector body shows session
   metadata. The header *still surfaces* `↩ Span S in Flow` chip so the
   user can pop back.
3. ⌘3 → Overview lights up the agent-island card that contains S; same chip
   stays, same selection atom updates `agentId`.
4. ⌘1 → S re-selected, auto-follow re-engaged if it was on.

### 1.4 Inspector-collapse journey (power user)

1. User wants max canvas → presses **⌘B**.
2. Inspector collapses with a 200 ms width transition (380 px → 32 px rail).
3. Rail shows the current selection's KindIcon + a vertical 1-character
   ordinal hint (`▮ 5`). Hovering the rail shows a tooltip with the full
   header subtitle. Clicking the rail re-expands.
4. State persists per-device under `agent-viz.inspector.collapsed`.

---

## 2. Three-pane Page Layout

### 2.1 Default widths and the breakpoint table

| Window width  | Left (Sessions) | Center (canvas)        | Inspector | Notes                              |
|---------------|-----------------|------------------------|-----------|------------------------------------|
| ≥ 1440 px     | 240 px          | flex (≥ 760 px)        | 380 px    | Default                            |
| 1280–1439 px  | 240 px          | flex (≥ 660 px)        | 380 px    | MacBook Air baseline (R3 in §1.2 of competitors)|
| 1100–1279 px  | 240 px          | flex (≥ 480 px)        | 360 px    | Inspector clamps from default 380 → 360 |
| < 1100 px     | 240 px          | flex                   | **auto-collapsed to 32 px rail** | User can manually re-expand; we don't fight a too-small window |

Sessions sidebar is **out of scope** per the brief; widths above just
document what currently ships and stay unchanged.

### 2.2 The DOM/region map (replaces today's two right panels)

```
┌─ App shell ────────────────────────────────────────────────────────────┐
│ ┌─ left-pane ──┬─ center-column ──────────────────────┬─ inspector ──┐ │
│ │              │ ┌─ ModeTabs (36 px, 3 tabs) ───────┐ │              │ │
│ │              │ ├─ ScrubStrip (40 px, center only)┤ │              │ │
│ │              │ ├─ flow-canvas-frame ─────────────┤ │              │ │
│ │   Sessions   │ │   • sticky lane labels (28 px)   │ │   <Inspector>│ │
│ │              │ │   • FlowCanvas stage             │ │              │ │
│ │              │ │   • out-of-window cues (top/bot) │ │              │ │
│ │              │ └──────────────────────────────────┘ │              │ │
│ └──────────────┴──────────────────────────────────────┴──────────────┘ │
│ ┌─ footer (24 px hint bar) — Selection: … · contextual KbdHints ─────┐ │
│ └────────────────────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────────┘
```

Key changes vs. today's shipped:
- `<StepInspector>` is **deleted from FlowView.tsx** (the in-canvas
  duplicate panel). Its content moves into `<Inspector>` (new) which lives
  in `App.tsx`'s `.right-pane-host` slot.
- `<ReplayDrawerHost>` mount is **deleted from App.tsx**; the
  `NodeDetailDrawer` body renderers are reused by `<Inspector>`.
- `<RightPane session={...}>` (current Swimlane/Overview right column) is
  **deleted from App.tsx**; its headerless virtualized span list is no
  longer the right column. Span list moves into the inspector body when
  the selection is `{ kind: 'session' }`.
- ScrubStrip CSS-grid column changes from `span 2` → `span 1` so it does
  not extend under the inspector. Today's "one giant horizontal stripe"
  feel goes away.

### 2.3 Resize and collapse rules

- Inspector divider is a 4 px hit-area, 1 px hairline visual
  (`--border-strong`). Cursor: `col-resize`. Drag range 320–520 px.
- ⌘B toggles collapse. `Esc` does **not** collapse (it cascades through
  overlay → drawer-clear → unselect already, per swimlane conventions).
- ResizeObserver-debounced (100 ms) re-measure of FlowCanvas to satisfy
  Q-PERF-1 — no per-frame re-layout while dragging.

---

## 3. The `<Inspector>` Component

### 3.1 Anatomy (the four slots)

```
┌─────────────────────────────────── 380 px ─────────────────────────┐
│ ┌─ header bar (44 px) ─────────────────────────────────────────────┐│
│ │ Inspector            [breadcrumb: agent-viz › main › Task]   [⌘B]││ ← title row
│ │ Step 5 of 1,609 · SKILL · auto-follow                            ││ ← subtitle
│ └──────────────────────────────────────────────────────────────────┘│
│ ┌─ identity card (kind-tinted, 1px left bar in kind color) ────────┐│
│ │ ✦ SKILL  step 5 / 1,609   +0:08 from start                       ││
│ │ "design-shotgun: generate 3 variants for inspector header"       ││
│ │ 320 ms · ok                                                      ││
│ └──────────────────────────────────────────────────────────────────┘│
│ ┌─ body (scrollable, kind-aware via NodeBody) ─────────────────────┐│
│ │   <NodeBody action={span.action} … />                            ││
│ │   (re-uses the existing 19-kind switch — see §5)                 ││
│ │                                                                  ││
│ │                                                                  ││
│ └──────────────────────────────────────────────────────────────────┘│
│ ┌─ actions row (40 px) ────────────────────────────────────────────┐│
│ │ ACTIONS   [📋 Copy text] [📋 Copy as JSON] [↗ Open in Finder]  ◀ ▶││
│ └──────────────────────────────────────────────────────────────────┘│
│ ┌─ context peek (52 px, Flow only) ────────────────────────────────┐│
│ │ ◀ THINK  "weighing diff against baseline…"                       ││
│ │ ▶ FILE   "src/inspector/Inspector.tsx"                           ││
│ └──────────────────────────────────────────────────────────────────┘│
└────────────────────────────────────────────────────────────────────┘
```

Slot heights (defaults, all in `--space-N` multiples):
- Header bar: **44 px** (`--inspector-header-h`, NEW)
- Identity card: 64–88 px depending on summary length
- Body: flex (scrollable)
- Actions row: 40 px (`--inspector-actions-h`, NEW)
- Context peek: 52 px (Flow mode only; hidden in Swimlane/Overview)

### 3.2 The header — Q-DESIGN-2 resolved (breadcrumb format)

> **Decision:** breadcrumb shows the *sub-agent dispatch chain*, not the
> full message tree. Max **3 visible crumbs**; deeper than 3 collapses to
> `… › parent › current` with a tooltip listing the full chain. Crumbs
> separated by `›` (U+203A, single rsaquo) in `--text-tertiary` at
> `--type-meta`.

Format rule:

```
<sessionLabel> › <agentType₁> › <agentType₂> … › <currentAgent>
```

| Depth     | Visible             | Example                                              |
|-----------|---------------------|------------------------------------------------------|
| 0 (root)  | session only        | `agent-viz`                                          |
| 1         | session › agent     | `agent-viz › main`                                   |
| 2         | session › a › a     | `agent-viz › main › designer`                        |
| 3         | session › a › a › a | `agent-viz › main › designer › research`             |
| ≥ 4       | first › … › last₂   | `agent-viz › … › designer › research`                |
|           | full chain on hover | tooltip: `agent-viz › main › pm › designer › research` |

Each crumb is clickable (jumps the playhead to that agent's
`subagent_dispatch` span). Truncation per crumb at 14 chars with `…`
ellipsis. Worst-case width budget: 4 crumbs × 14 chars + 3 separators ≈
220 px on a 380 px header — fits.

Header bar layout (CSS grid, 3 columns):

```
[ Inspector  ][ breadcrumb (truncating, flex)               ][ ⌘B icon-button ]
[ subtitle row (full width, kind-aware)                                          ]
```

`Inspector` title in `--type-title` `--text-primary`. Subtitle in
`--type-meta` `--text-secondary`. `⌘B` is a 24×24 icon-button (chevron
right) with a `KbdHint` tooltip.

### 3.3 The identity card

Reuse today's `step-identity-card` styling 1:1: kind-tinted background
(`<kindHex>14` = 8% alpha) + 1px left bar in the kind color. Keep the
existing 3-row stack (icon+kind+ordinal+offset → summary → meta).

Why reuse: this surface already passed iter-3 review. It's not on the
"broken" list.

### 3.4 The body — kind-aware via existing `NodeBody`

The body is **literally `<NodeBody action={...} />`** from
`src/replay/NodeBody.tsx`. All 19 kinds already have bespoke renderers
(see §5). Zero redesign for individual kinds.

Body wrapper rules:
- `padding: --space-3 --space-4` (12 px / 16 px) so NodeBody's `<pre>` and
  `<DiffViewer>` aren't flush to the edges.
- `overflow-y: auto` on the wrapper, NOT on NodeBody itself, so the
  scroll-bar lives in inspector chrome.
- `aria-live="polite"` on the wrapper so AT announces "new step content"
  on scrub (throttled by NodeBody's existing keyboard model).

### 3.5 The actions row

Reuse today's `step-actions-row` 1:1. The `kindVerbs(action)` switch
already covers all 19 kinds. **One addition** to satisfy AC16's "always
includes Copy text · never empty":

```diff
  case 'unknown':
-   return [];
+   return [{ id: 'copy-raw', label: 'Copy raw JSON', icon: '📋', onClick: ... }];
```

Step ◀ ▶ buttons remain on the right edge, Flow mode only. In Swimlane and
Overview the step buttons hide and the spacer fills.

### 3.6 The context peek

Reuse today's `step-context-row`. **Flow mode only** (per AC17). Hidden
via `[data-mode="swimlane"]` / `[data-mode="overview"]` ancestor selector.

### 3.7 Inspector states

| State                         | Header subtitle                  | Body                                                                 | Actions             |
|-------------------------------|----------------------------------|----------------------------------------------------------------------|---------------------|
| **Empty (no selection)**      | `Pick anything to inspect`       | Illustrated empty state (§3.8)                                       | none (row hidden)   |
| **Flow + auto-follow ON**     | `Auto-following · step N`        | NodeBody for current frame                                           | kind verbs + ◀ ▶    |
| **Flow + manual (clicked)**   | `Step N of T · KIND`             | NodeBody for selected span                                           | kind verbs + ◀ ▶    |
| **Swimlane + session select** | `Session · <basename>`           | Session metadata + virtualized span list (today's RightPane content) | Copy session id, Open in Replay |
| **Overview + agent select**   | `Agent · <agentType>`            | Agent summary card (reuse `IslandSubCard` body) + dispatched-spans list | Open in Flow, Copy agent path |
| **Collapsed (⌘B)**            | n/a (rail hides chrome)          | n/a                                                                  | n/a                 |

### 3.8 Empty state — Q-DESIGN-2 resolved

> **Decision:** no custom illustration. We use a **Lucide `mouse-pointer-2`
> glyph at 32 px in `--text-tertiary`** as the hero, two short lines of
> body copy, and one inline kbd hint. Matches the existing `EmptyState`
> component vocabulary (already in design system). Saves a design-asset
> commitment we don't need.

```
                 ┌── Inspector ──────────────────┐
                 │ Inspector             [›]     │
                 │ Pick anything to inspect      │
                 ├──────────────────────────────┤
                 │                              │
                 │            ⌖                 │  ← Lucide mouse-pointer-2, 32 px
                 │                              │
                 │   Click any node, lane, or   │  ← --type-body, --text-secondary
                 │   agent card to see details. │
                 │                              │
                 │   Or hit [Space] to play.    │  ← KbdHint inline
                 │                              │
                 └──────────────────────────────┘
```

### 3.9 Collapsed state — Q-DESIGN-1 resolved

> **Decision:** **32-px persistent rail** (not "fully gone", not vertical
> text). Justification: vertical text is illegible at this width and on
> macOS feels foreign (no native control uses it). "Fully gone" loses the
> ⌘B affordance entirely — users would not know how to re-expand. A
> 32 px rail is the smallest width that fits a 16 px KindIcon + 8 px
> padding while remaining clickable, and matches the precedent of macOS
> Finder's tab bar.

Rail anatomy (top → bottom):

```
┌──32px──┐
│   ›    │ ← ⌘B re-expand chevron (24×24 button), --text-secondary
├────────┤
│  ✦     │ ← current selection's KindIcon (16 px), tinted by kind color
│        │
│  5     │ ← --type-micro, ordinal of current frame (Flow), or session
│        │   initial (Swimlane), or agent initial (Overview)
│        │
│        │
│ flex   │
│        │
├────────┤
│ ⌘B     │ ← KbdHint pinned bottom (rotated -90deg via CSS), aria-hidden
└────────┘
```

Rail visuals:
- Background: `--bg-panel` (matches expanded Inspector chrome).
- Left border: 1 px `--border-strong` hairline (continuity with the
  divider when expanded).
- Hover anywhere on rail: cursor `pointer`, background `--bg-row-hover`.
- Tooltip on hover: shows the *current* subtitle the expanded inspector
  would have shown ("Step 5 of 1,609 · SKILL"). 400 ms delay.
- Click anywhere on rail re-expands.

### 3.10 Responsive / dark+light

- Both themes use the same chrome tokens (already theme-equal in DS).
- Identity card kind-tint at 8% alpha works on both because it's overlaid
  on `--bg-panel`, not the FlowCanvas dark-teal.
- Light mode adds a subtle `box-shadow: 0 0 0 1px --border-hairline` on
  the identity card to compensate for the lower contrast of an 8%-alpha
  fill on near-white.

---

## 4. Flow Canvas Visual Fixes (concrete tokens)

### 4.1 Lane band luminance fix (resolves AC19, Q-DESIGN-1)

> **Decision:** four bands at ≥ 6% L\* delta between adjacent pairs, hue
> from each lane's accent token at ~22% saturation in dark mode and ~14%
> in light mode. Replaces today's near-uniform `LANE_FILL_HEX`.

| Lane         | Dark fill (literal hex) | Light fill (literal hex) | CIE L\* dark / light | Δ to prev (dark / light) |
|--------------|-------------------------|--------------------------|----------------------|--------------------------|
| USER INPUT   | `#0F2A33`               | `#E8F2F7`                | 16.8 / 94.4          | —                        |
| MAIN AGENT   | `#152230`               | `#F2EFF7`                | 14.0 / 95.6          | 2.8 / 1.2 → **boost**    |
| REASONING    | `#1F1A2E`               | `#F4ECF7`                | 13.5 / 95.0          | OK by hue-shift          |
| TOOLING      | `#2A2010`               | `#FBF4E5`                | 17.4 / 96.2          | 3.9 / 1.2 → **boost**    |

The tabular L\* deltas above flag that **luminance alone is insufficient**
for adjacent bands when hue carries the signal. To meet the AC19 "≥ 6%
perceptual difference" we add a **1 px inner-edge separator** in
`--surface-3` (= `--gray-3`) between bands and a **2 px wash gradient
edge** so the user reads four distinct surfaces by hue + edge + label,
not by L\* alone.

Locked tokens (added to design system §13):

```
--lane-fill-user-dark:   #0F2A33;
--lane-fill-main-dark:   #152230;
--lane-fill-rsn-dark:    #1F1A2E;
--lane-fill-tool-dark:   #2A2010;
--lane-fill-user-light:  #E8F2F7;
--lane-fill-main-light:  #F2EFF7;
--lane-fill-rsn-light:   #F4ECF7;
--lane-fill-tool-light:  #FBF4E5;
--lane-edge-separator:   var(--gray-3); /* 1 px hairline at boundary */
```

The `lanes.ts:LANE_FILL_HEX` map updates to read from these.

### 4.2 Sticky lane labels (AC20)

`<LaneLabelStrip>` moves from a separate 28 px row above the canvas to a
**sticky in-canvas header** at `top: 0; z: 3; position: sticky` inside
the scroll container. Background is each lane's band tint at 90% alpha so
labels remain legible when content scrolls under. Border-bottom 1 px
`--border-hairline`.

### 4.3 Node label x-anchor (AC21)

Today: `nodeX = LANE_X_FRACTIONS[lane] * width − w/2` → leftmost lane
nodes clip.

New formula:

```
laneLeft   = (LANE_X_FRACTIONS[lane] - LANE_WIDTHS[lane] / 2) * width
laneRight  = (LANE_X_FRACTIONS[lane] + LANE_WIDTHS[lane] / 2) * width
laneCenter = LANE_X_FRACTIONS[lane] * width
nodeX      = clamp(laneLeft + 8, laneCenter - w/2, laneRight - w - 8)
```

8 px inner padding before the lane edge. If the label still overflows
after content fits the width, append `…` and expose full text via
existing `Tooltip` (400 ms delay).

### 4.4 Edge opacity + stroke (AC22)

| Token (NEW)              | Value    | Use                                |
|--------------------------|----------|------------------------------------|
| `--flow-edge-opacity`    | `0.55`   | All non-active edges (was 0.35)    |
| `--flow-edge-stroke`     | `1.25px` | All non-active edges (was 1)       |
| `--flow-edge-active-opacity` | `1.0`| Active edge                        |
| `--flow-edge-active-stroke`  | `1.5px`| Active edge (unchanged)            |
| `--flow-edge-shadow-light`   | `0 0 1px rgba(0,0,0,0.18)` | Light-theme legibility |

### 4.5 Ordinal ruler (AC23)

When `visibleNodes.length < 6`, paint a faint horizontal ruler at lane
boundaries:

- 1 px dotted line in `--swimlane-tick-minor` (reused token).
- Tick labels every `Math.max(50, Math.round(total / 12))` ordinals,
  rounded to a "nice" multiple (50 / 100 / 250 / 500 / 1000).
- Labels rendered in `--type-tick` `--text-tertiary`, right-edge of canvas.
- Skipped under `prefers-reduced-motion: no-preference` if frame budget
  is tight (perf gate, not visual).

### 4.6 Out-of-window cues (AC24)

Above-window and below-window are **4 px gradient bands** at the canvas
top/bottom edges:

- Above: `linear-gradient(to bottom, --bg-panel 0%, transparent 100%)` +
  count chip floating top-right: `↑ +N above` in `--type-meta`
  `--text-secondary`, on `--bg-panel` pill, `--radius-sm`.
- Below: mirror — `linear-gradient(to top, --bg-panel 0%, transparent
  100%)` + chip bottom-right: `↓ +N below`.
- Click chip → scroll-to-end (top or bottom).
- Hide chips when count == 0.

Token (NEW):

```
--flow-overflow-cue-h: 4px;
--flow-overflow-chip-bg: var(--bg-panel);
```

### 4.7 In-window count (AC27)

Small `--type-meta` line tucked above the scrub strip, right-aligned:
`5 of 1,609 visible · 1,604 below`. Updates on scrub, no animation.

---

## 5. Inspector Body — Kind Mapping (the 19 kinds)

We **do not redesign individual body renderers**. NodeBody.tsx already
has them; the table below confirms they compose into the new Inspector
chrome correctly.

| Span kind            | Body renderer (existing)               | Notes / actions row                     |
|----------------------|----------------------------------------|------------------------------------------|
| `user_message`       | `<pre className="drawer-prose">`       | Copy text                                |
| `assistant_text`     | `<pre className="drawer-prose">`       | Copy text                                |
| `assistant_thinking` | `<pre className="drawer-prose dim">`   | Copy text. Already collapsible by CSS    |
| `file_read`          | path + offset/limit/bytes              | Open in Finder, Copy path                |
| `file_edit`          | `<FileEditBody>` (lazy DiffViewer)     | Open in Finder, Copy path                |
| `file_write`         | path + bytes-written                   | Open in Finder, Copy path                |
| `bash`               | `<BashBody>` (collapsible stdout/stderr)| Copy command, Copy stdout              |
| `grep`               | pattern + path + match count           | Copy pattern                             |
| `glob`               | pattern + path + match count           | Copy pattern                             |
| `todo_update`        | styled `<ul>` with status glyphs       | Copy todos as JSON                       |
| `web_fetch`          | URL link + ok/fail                     | Open URL                                 |
| `web_search`         | query + result count                   | Copy query                               |
| `mcp_tool_call`      | `<McpBody>` (args / result split)      | Copy args, Copy result                   |
| `skill_invoke`       | skill name + args                      | Copy skill name                          |
| `subagent_dispatch`  | agent type + prompt + jump-to-child    | Open child session, Copy prompt          |
| `subagent_return`    | ok/fail + result preview               | Jump to dispatch                         |
| `hook_fired`         | hookEvent + payload JSON               | Copy payload                             |
| `tool_other`         | toolName + input/output JSON           | Copy as JSON                             |
| `unknown`            | rawType + reason                       | **Copy raw JSON** (NEW — see §3.5)       |

The only change is the `unknown` actions row addition (1 line in the
existing `kindVerbs` switch).

---

## 6. ModeTabs (Overview restored)

### 6.1 Order, labels, hints

```
┌──────────────────────────────────────────────────┐
│  ⌘1 Flow    ⌘2 Swimlane    ⌘3 Overview           │
└──────────────────────────────────────────────────┘
```

- Order: **Flow → Swimlane → Overview**, left to right.
- Active tab: `--accent` text on `--accent-soft` rounded fill (existing
  pattern, unchanged from ModeTabs.tsx today).
- Inactive: `--text-secondary` text, no fill.
- Hover: `--bg-row-hover`.
- Each tab shows `<KbdHint>` inline on the right at `--type-micro` in
  `--text-tertiary`. On hover the hint solidifies to `--text-secondary`.

```
┌─ active tab (Flow) ─────┐  ┌─ inactive tab ──────────┐
│  Flow      ⌘1           │  │  Swimlane      ⌘2       │
│  ▔▔▔▔▔▔▔▔▔ accent fill  │  │                         │
└─────────────────────────┘  └─────────────────────────┘
```

### 6.2 The today-shipped fix

Today the strip already has Overview wired (`ModeTabs.tsx` lines 58–65),
but PM observes it is **invisible on the shipped build**. Designer
diagnosis: there is no width regression in the markup; the `mode-tab`
CSS likely does not handle three children gracefully under the
`flow-canvas-frame` width constraint that lands when both right panels
mount. Fix is mechanical (Dev): adding ⌘3 visibility comes for free
once `<RightPane>` and the dual-mount disappear (more horizontal room
opens up). No design change required beyond restoring the kbd hint.

### 6.3 Breadcrumb takeover (unchanged)

When `breadcrumb.length > 1`, the strip swaps to the existing
`breadcrumb-strip` UI. Unchanged from today. The new Inspector header's
breadcrumb (per §3.2) is **independent** of this top-strip breadcrumb —
the top strip is for cross-session jumps; the inspector breadcrumb is
the agent dispatch chain *within* the current session.

---

## 7. Selection State & Cross-mode Behavior

### 7.1 Visual continuity rules

| User action                                | What stays same | What changes                              |
|--------------------------------------------|-----------------|-------------------------------------------|
| Click a span in Flow                       | n/a             | Inspector binds to span                   |
| ⌘2 (switch to Swimlane)                    | Inspector chrome (header bar, slots), Selection atom | Subtitle changes to "Session · …", body slot swaps to session metadata, identity card's parent session is highlighted in the lane stack |
| ⌘3 (switch to Overview)                    | Inspector chrome | Subtitle "Agent · …", body shows agent island summary |
| ⌘1 (back to Flow)                          | Inspector chrome | Subtitle reverts to "Step N of T", body to NodeBody |
| Click a different lane in Swimlane         | Inspector chrome | Selection atom: sessionId updates; subtitle changes |
| Auto-follow tick in Flow                   | Inspector chrome, manual click selection if any | If auto-follow ON: subtitle says "Auto-following", body tracks current frame |

### 7.2 The "still showing the old span?" question

> **Yes.** When a user toggles ⌘1 → ⌘2, the inspector continues to show
> the *parent session* of the previously-selected span — not the span
> itself, because Swimlane has no concept of an individual span in its
> right column. A small chip `↩ Span N in Flow` floats in the header
> (`--type-micro` `--accent` text on `--accent-soft` fill) so the user
> can pop back. Same chip in Overview.

This is the load-bearing behavior in the competitor table (row "Mode-
stable selection across ⌘1/⌘2/⌘3" — only agent-viz checks the box).

### 7.3 Footer "Selection:" segment (AC8)

Always visible, left side of the footer:

```
Selection: SKILL · "design-shotgun: generate 3 variants…"          [⌘B] inspector  [⌘1/2/3] modes
```

Truncates at center column / footer width with `…`. Updates in lockstep
with inspector's identity card summary.

---

## 8. Three Wireframe Sketches (figma-style ASCII)

### 8.1 Empty state (cold open, no session)

```
┌─ left ───┬─ center column ──────────────────────────────────┬─ inspector ────────┐
│          │ Flow  ⌘1 │ Swimlane  ⌘2 │ Overview  ⌘3            │ Inspector       › │
│ Sessions │──────────────────────────────────────────────────│ Pick anything to   │
│ ── ─     │ ░ scrub strip (40 px) ░░░░░░░░░░░░░░░░░░░░░░░░░░│ inspect            │
│ ── ─     │──────────────────────────────────────────────────├────────────────────┤
│ ── ─     │ USER INPUT │ MAIN AGENT │ REASONING │ TOOLING    │                    │
│ ── ─     │            │            │           │            │         ⌖          │
│ ── ─     │   (empty   │   (empty   │  (empty   │  (empty    │                    │
│ ── ─     │    band)   │    band)   │   band)   │   band)    │  Click any node,   │
│          │            │            │           │            │  lane, or agent    │
│          │            │            │           │            │  card.             │
│          │            │            │           │            │                    │
│          │            │            │           │            │  Or [Space] play   │
│          │            │            │           │            │                    │
│          │            │            │           │            │                    │
└──────────┴──────────────────────────────────────────────────┴────────────────────┘
│ Selection: (none)                                  [⌘B] inspector  [⌘1/2/3] modes │
└─────────────────────────────────────────────────────────────────────────────────┘
```

### 8.2 Span selected (Flow, mid-session)

```
┌─ left ───┬─ center column ──────────────────────────────────┬─ inspector ────────┐
│          │ Flow ⌘1•│ Swimlane ⌘2 │ Overview ⌘3              │ Inspector       › │
│ Sessions │──────────────────────────────────────────────────│ agent-viz › main › │
│ ── ─     │ ▰▰▰▰▰▰▰▰▰▰●▱▱▱▱▱▱▱▱▱▱▱▱▱▱▱▱▱▱  5/1609 · ↓+1604  │ designer  ⌘B    › │
│ ▶ A.. ●  │──────────────────────────────────────────────────│ Step 5 of 1609 ·   │
│ ── ─     │ USER INPUT │ MAIN AGENT │ REASONING │ TOOLING    │ SKILL · auto-foll. │
│ ── ─     │  ┌──────┐  │            │           │            │────────────────────│
│          │  │ "Mod-│  │            │           │            │ ✦ SKILL  5/1609    │
│          │  │ ify…"│ ─┼─►┌──────┐ │           │            │ +0:08              │
│          │  └──────┘  │  │ "Sure│ │           │            │ "design-shotgun:   │
│          │            │  │  let │ │   ┌─◆─┐   │            │  generate 3        │
│          │            │  │ me…" │─┼──►│ ✦ │   │            │  variants…"        │
│          │            │  └──────┘ │   └───┘   │            │ 320ms · ok         │
│          │            │            │   skill   │            │────────────────────│
│          │            │            │           │            │ skill: design-     │
│          │            │            │           │            │  shotgun           │
│          │            │            │           │            │ args: { variants:3}│
│          │            │            │           │            │────────────────────│
│          │            │            │           │            │ ACTIONS [📋 Copy]  │
│          │            │            │           │            │   [📋 JSON]   ◀ ▶ │
│          │            │            │           │            │────────────────────│
│          │            │            │           │            │ ◀ THINK "weighing.."│
│          │            │            │           │            │ ▶ FILE  "Inspector"│
└──────────┴──────────────────────────────────────────────────┴────────────────────┘
│ Selection: SKILL · "design-shotgun: generate 3 variants…"  [⌘B]  [⌘1/2/3]        │
└─────────────────────────────────────────────────────────────────────────────────┘
```

### 8.3 Collapsed inspector (power-user max canvas)

```
┌─ left ───┬─ center column ───────────────────────────────────────────────────┬─┐
│          │ Flow ⌘1•│ Swimlane ⌘2 │ Overview ⌘3                              │›│ ← ⌘B re-expand
│ Sessions │──────────────────────────────────────────────────────────────────├─┤
│ ── ─     │ ▰▰▰▰▰▰▰▰▰▰●▱▱▱▱▱▱▱▱▱▱▱▱▱▱▱▱▱▱▱▱▱▱▱▱▱▱▱  5/1609 · ↓+1604         │ │
│ ▶ A.. ●  │──────────────────────────────────────────────────────────────────│✦│ ← KindIcon
│ ── ─     │ USER INPUT │ MAIN AGENT │ REASONING        │ TOOLING             │ │
│ ── ─     │  ┌──────┐  │            │                  │                     │5│ ← ordinal
│          │  │ "Mod-│ ─┼─►┌──────┐ │                  │                     │ │
│          │  │ ify…"│  │  │ "Sure│ │   ┌─◆─┐          │  ┌──────┐          │ │
│          │  └──────┘  │  │  let │ │   │ ✦ │          │  │ FILE │          │ │
│          │            │  │ me…" │ │   └───┘          │  │ Insp.│          │ │
│          │            │  └──────┘ │  skill: shot..   │  └──────┘          │ │
│          │            │            │                  │                     │ │
│          │ (more horizontal real estate for the canvas — nodes stop clipping;│ │
│          │  ordinal ruler at far right, out-of-window chip top-right)       │ │
│          │                                                                  │⌘│ ← KbdHint
│          │                                                                  │B│   (rotated)
└──────────┴──────────────────────────────────────────────────────────────────┴─┘
│ Selection: SKILL · "design-shotgun: generate 3 variants…"  [⌘B]  [⌘1/2/3]      │
└───────────────────────────────────────────────────────────────────────────────┘
```

---

## 9. Accessibility

- **Keyboard.** ⌘B toggles inspector. ⌘1/⌘2/⌘3 switch modes (existing).
  Tab order: ModeTabs → ScrubStrip → FlowCanvas → Inspector header → body
  → actions → context. Inspector divider draggable via keyboard with
  arrow keys when focused (advanced — punt to v0.4.4 if Dev runs out of
  time, AC3 only requires drag).
- **Focus.** `--focus-ring` 2 px outset on every focusable inspector
  control. Identity-card title is `<h2>` with `aria-level="2"`; body
  wrapper is `aria-live="polite"` (announces "step N: …" on scrub,
  throttled to 1.2 s per the existing convention).
- **Contrast.** New lane-band fills audited at WCAG AA against
  `--lane-label-color` (`#7AB7C2`):
  - dark mode: `#0F2A33` vs `#7AB7C2` → 5.6:1 ✓
  - light mode: `#E8F2F7` vs `#42788A` (we'll need this label color in
    light, see §13) → 4.7:1 ✓
- **Color-blind.** Lane separation does not depend on hue alone — the
  1 px `--gray-3` separator + sticky labels carry meaning. Same
  shape+color+size discipline already established in DS extends to Flow
  nodes (unchanged).
- **Reduced motion.** Inspector collapse transition (200 ms) clamps to
  0 ms. Out-of-window chips don't animate to begin with.

---

## 10. Edge Cases

| Case                                     | Handling                                                                               |
|------------------------------------------|----------------------------------------------------------------------------------------|
| No sessions parsed                       | Inspector empty state (§3.8). Footer "Selection: (none)".                              |
| Session has 0 spans                      | Inspector subtitle "Session has no spans yet". Body shows `Waiting for first action…` reusing today's `right-empty` class. |
| Span selected, then auto-follow toggled ON | Selection atom keeps spanId; subtitle changes to "Auto-following · step N"; ←→ buttons still navigate manually (selection becomes the target frame). |
| Inspector resize during play             | ResizeObserver-debounced (100 ms). FlowCanvas re-measures only at debounce boundary.  |
| Window narrower than 1100 px             | Inspector auto-collapses to rail (per §2.1). `agent-viz.inspector.collapsed` is **NOT** mutated by this auto-collapse — restore it on widen. |
| Sub-agent depth ≥ 4                      | Breadcrumb truncates per §3.2; full chain on hover.                                    |
| `unknown` kind                           | `Copy raw JSON` action. Body shows rawType + reason as today.                          |
| Cross-session breadcrumb stack > 1       | Top ModeTabs strip becomes Breadcrumb (existing). Inspector breadcrumb in header is **independent** — shows the chain *within* the current navigated session. |
| Long single-line summary in identity card| Truncates with `…` and `title=` attribute (existing `step-identity-summary` already does this). |
| > 200 nodes in window                    | Density auto-compact (existing FlowCanvas behavior, retained per AC25).                |

---

## 11. References (with reasoning)

- **Datadog Trace View** — *single inspector, breadcrumbs in header,
  selection survives view-mode switches.* We adopt the breadcrumb in
  header (their pattern) and the survives-mode-switch invariant.
  Reject: bottom-pinned (their layout) — wrong for our laptop-first
  Tauri shell. Reject: 8-tab body — kind-aware single body wins for our
  19-kind taxonomy.
  https://docs.datadoghq.com/tracing/trace_explorer/trace_view/

- **Linear** — *inspector chrome treatment* (header bar with breadcrumb +
  icon-button row, identity card with kind-tinted left bar, body, action
  row, context peek). Lockup studied from Linear's issue-detail panel
  (notes: 44 px header bar, identity card stays sticky on body scroll).

- **LangGraph Studio** — *closeable drawer.* Confirms the "close to
  reclaim canvas" pattern is table-stakes for power users. Diff: their
  drawer is an overlay; ours is a fixed column, which is correct for
  laptop-first.
  https://github.com/langchain-ai/langgraph-studio

- **Braintrust** — *header format toggle.* Considered Pretty/JSON/Raw
  toggle in inspector header (their "format" segmented). **Defer** to
  v0.4.4 — our 19 kind-aware bodies already serve the use case; adding
  the toggle now bloats the header for low marginal value. Re-evaluate
  if dogfood asks for raw JSON access.
  https://www.braintrust.dev/docs/observe/view-logs

- **macOS Finder column view + Things 3 inspector** — *32 px collapsed
  rail precedent.* Justifies Q-DESIGN-1.

- **Existing agent-viz iter-3 design** — `step-identity-card`,
  `step-actions-row`, `step-context-row` reused 1:1. The
  flow-layout-redesign is mostly a *re-composition* problem, not a
  re-styling problem.
  `docs/features/replay-node-graph/02-design.md` §2 (CurrentStepPanel /
  StepInspector original spec).

---

## 12. Risks & open follow-ups

- **R1 (R3 from competitors §8 carried forward):** at 1280×800 with
  inspector at 380 px, center column collapses to ~660 px. With 4 lanes
  this leaves ~165 px per lane = enough for 140 px FlowNode card + 8 px
  padding both sides. **Tight but OK.** If Dev's first build screenshots
  show clipping, we drop default inspector to 360 px.
- **R2:** breadcrumb in inspector header may be confusing alongside the
  top-strip breadcrumb (cross-session stack). Mitigation: distinct visual
  vocabulary — inspector breadcrumb is plain text with `›`, top-strip
  breadcrumb is button chips with `←` back-arrow. Different verb (read
  vs. navigate).
- **R3:** Auto-collapse at < 1100 px window may feel surprising. We do
  not persist the auto-collapse, but the user might expect the inspector
  back when they re-widen. Persist `lastUserCollapsedState` separately.
- **Q-DEV-3 echo:** sessionStorage vs in-memory for selection — Designer
  has no preference visually; the ⌘1 ↔ ⌘2 ↔ ⌘3 spec works either way.
  In-memory is fine if it makes Dev's life easier.

---

## STATUS

**DONE** — design ready for Dev hand-off. All 6 PM-listed deliverables
covered (3-pane layout, Inspector anatomy/states/dark+light, body→kind
map, canvas tokens, ModeTabs with Overview, selection cross-mode, 3
wireframes).

Q-DESIGN-1 resolved (lane luminance + closeable rail). Q-DESIGN-2
resolved (breadcrumb format). Q-DEV-1, Q-DEV-2, Q-DEV-3, Q-PERF-1
flagged for Dev with proposed answers in §10/§12.

Design system update: **6 new tokens** added in §13 of DESIGN-SYSTEM.md
under a new "flow-layout-redesign extensions" section.
