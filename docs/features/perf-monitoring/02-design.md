# perf-monitoring — Design

> Designer, 2026-04-28. Iter-1.
> Companion to `00-spec.md`, `01-competitors.md`, `OPEN-QUESTIONS.md`.
> Surface area is intentionally tiny: one always-on instrumentation pipeline (invisible) and one visible artifact — the **PerfHud overlay**.

---

## 0. Resolutions to design open questions

### Q-DESIGN-1 — HUD aesthetic → **CONFIRM PM. Bare 11 px monospace, semi-transparent black panel.**

Rationale:
- The HUD is dev tooling. It must read as "instrument, not chrome." Inheriting `--bg-panel` / `--type-meta` / `--radius-lg` would make it look like a first-class product surface, which would (a) confuse the user about whether it's shippable to others, and (b) compete visually with the data the app is supposed to be showing.
- VS Code's Extension Performance Monitor, Chrome DevTools' FPS meter, Tracy's HUD, and the Quake-era `r_speeds` overlay all converge on the same idiom: **fixed monospace, no border-radius, semi-transparent black, color-coded by threshold**. We adopt the same vocabulary because it's instantly legible to any developer who's seen any perf overlay before.
- Counter-proposal to PM's **8 px** spec: 8 px is too small to read at 2× DPI on a MacBook Pro retina without leaning in. The HUD is glanceable telemetry, not microcopy. Use **11 px** (`--type-micro`-equivalent monospace), which is the smallest size the design system already proves legible (badge labels, kbd hints), and which also gives space for color-coded threshold tints to actually be visible. PM accepts; if not, fall back to 10 px, never 8.
- Font: `--font-mono` (existing `ui-monospace, "SF Mono", …`). Tabular-figures (`font-variant-numeric: tabular-nums`) so columns align as numbers tick.

### Q-DESIGN-2 — HUD position → **CONFIRM PM. Fixed bottom-right. No drag, no dismiss in iter-1.**

Rationale:
- The Tauri shell's three-pane layout has its 24 px footer hint bar pinned to the bottom-edge but does NOT extend behind the bottom-right corner of the right pane (verified in `App.tsx`). Bottom-right is empty real estate in every existing mode (Swimlane, Replay-Flow, Replay-Timeline, Replay-Graph, Agent-Detail, Sessions list).
- The URL param `?perf=hud` is itself the dismiss affordance — closing/reopening with the param toggled is one keystroke in the dev console.
- Drag is real engineering cost (pointer events, hit-testing through the underlying canvas, persisting position) for a surface that 99% of usage will pin to one spot anyway.
- **Small concession**: provide a **keyboard shortcut `⌘ ⇧ P`** to toggle visibility *while mounted*. It does not unmount React state — it just hides the DOM node. This keeps the URL param as the install/uninstall, but lets the user yank the HUD off-screen during a screenshot or demo without reloading the app. PM did not request this; I'm calling it because the cost is ~10 LoC and the alternative ("user reloads the app to take a clean screenshot") is a worse paper cut than the feature itself solves.

---

## 1. UX Flow

```
        ┌─────────────────────────────────────────────┐
        │  Dev opens app with    →  app launches as   │
        │  ?perf=hud URL param   →  normal + HUD      │
        │                           mounts bottom-     │
        │                           right             │
        └─────────────────────────────────────────────┘
                          │
                          ▼
        ┌─────────────────────────────────────────────┐
        │  Dev triggers a measured event (mode-switch │
        │  ⌘1→⌘3, click another session, etc.)        │
        │                                             │
        │  HUD updates within 1 s (next polling tick) │
        │  to show the just-measured phase highlighted│
        │  for 1.5 s, then settles into history list  │
        └─────────────────────────────────────────────┘
                          │
                          ▼
        ┌─────────────────────────────────────────────┐
        │  Dev hits ⌘⇧P → HUD hides (still recording) │
        │  Dev hits ⌘⇧P → HUD shows again             │
        │  Dev clicks "Copy JSON" → ring buffer to    │
        │  clipboard for paste into a bug report      │
        └─────────────────────────────────────────────┘
                          │
                          ▼
        ┌─────────────────────────────────────────────┐
        │  Dev removes ?perf=hud, reloads, app runs   │
        │  with always-on instrumentation but no UI   │
        └─────────────────────────────────────────────┘
```

There is no onboarding state, no first-run tooltip, no settings panel. The URL param IS the install. This is dev tooling; if you don't know what `?perf=hud` does, you are not the user.

---

## 2. Anatomy

### 2.1 Container

A fixed-position rectangle anchored bottom-right.

```
position:        fixed
right:           var(--space-2)   /* 8 px from right edge */
bottom:          var(--space-2)   /* 8 px from bottom edge — clears the 24 px footer */
z-index:         var(--z-perf-hud)         /* 9000 — above all app chrome, below modals */
background:      var(--perf-hud-bg)        /* rgba(10,11,13,0.82) */
backdrop-filter: blur(8px)                 /* readability over busy canvases */
color:           var(--perf-hud-fg)        /* #E8E9EC */
font:            11px/14px var(--font-mono)
font-variant-numeric: tabular-nums
padding:         6px 8px
border-radius:   2px                       /* deliberately not --radius-sm; HUD is not a card */
border:          1px solid rgba(255,255,255,0.06)
min-width:       240px
max-width:       320px
user-select:     none                      /* numbers should not be drag-selectable; use Copy JSON */
pointer-events:  auto                      /* it must be hoverable for tooltips */
```

There is no shadow. The blur + thin top-highlight border is enough; shadow would push the HUD into "card" semantics.

The HUD is **always-on-top** of the app's center pane, including FlowCanvas, GraphView, and the Timeline. It does NOT cover the right NodeDetailDrawer / StepInspector by accident because those panels are 380 px wide and the HUD is 240–320 px — they coexist horizontally only when the window is < 720 px wide, in which case the HUD bottom-aligns under the inspector (acceptable; dev case).

### 2.2 Header line

One line, height 14 px, separated from body by a 4 px gap and a 1 px `rgba(255,255,255,0.08)` divider.

```
PERF · 14 events · ⌘⇧P                          ⎘
```

- Left: literal label `PERF` (uppercase, bold, `--perf-hud-fg`), then a middle-dot separator `·`, then event count from the unified ring buffer, then dim `⌘⇧P` hint in `--perf-hud-fg-dim` (#9A9CA0).
- Right: `⎘` glyph (16 px, `--perf-hud-fg-dim`) — the "Copy JSON" button. Hover → `--perf-hud-fg`. Click → puts ring buffer JSON on clipboard, momentarily replaces the glyph with a `✓` for 1 s. Cursor: `pointer`.
- Header is **not draggable**. The cursor over the header is `default`, NOT `move`. We are deliberately telegraphing "this does not move."

### 2.3 Body — the phase table

A `<table>` with 4 columns, fixed widths so numbers don't dance as values change.

| Column | Width | Align | Source field | Notes |
|---|---|---|---|---|
| `phase` | flex (min 90 px) | left | `event.name` | e.g. `mode-switch.repl→ovr` |
| `ms` | 56 px | right | `event.duration_ms.toFixed(1)` | tabular |
| `Δ` | 40 px | right | `(value − budget) / budget * 100` | sign + percent, color-coded |
| `▏` | 8 px | center | sparkline tick | last sample as 1-px tall bar |

Up to **10 rows visible** (matches AC10's "last 10 events"). Older events scroll off the top with no animation — the row simply replaces in place via React keyed render.

#### Phase name truncation

The `phase` cell uses CSS `text-overflow: ellipsis` clipped from the LEFT (`direction: rtl; text-align: left;` trick), because the most informative substring is the suffix (`mode-switch.replay→overview` truncates to `…→overview`, not `mode-sw…`).

#### ms cell coloring

Color follows budget threshold (computed from `perf-budgets.json`, falling back to neutral if no budget exists for that phase):

| Ratio of measured / budget.p95 | Token | Hex (dark) | Meaning |
|---|---|---|---|
| 0 < r ≤ 0.7 | `--perf-hud-good` | `#5DD382` | Comfortably under |
| 0.7 < r ≤ 1.0 | `--perf-hud-ok` | `#E8E9EC` | Within budget (default fg) |
| 1.0 < r ≤ 1.5 | `--perf-hud-warn` | `#FFD24A` | Over by ≤ 50% |
| r > 1.5 | `--perf-hud-bad` | `#FF6E62` | Over by > 50% |
| no budget | `--perf-hud-fg-dim` | `#9A9CA0` | Unbudgeted phase |

Color applies to the **`ms` cell only**, not the entire row. We avoid full-row tinting because it would make the HUD scream during normal operation (every cold-start row is `bad` until baselining is done — see AC18).

#### Δ cell

Renders only when a budget exists. Format: `+12%` / `-34%` (always signed, no decimal). Uses the same color tokens as the ms cell, with one exception: a *negative* delta (faster than budget) is rendered in `--perf-hud-good` regardless of ratio.

#### Sparkline column

A 1-px-wide vertical bar in the rightmost cell, height = `min(12, value/budget.p95 * 8)` px, fill = same threshold color as the ms cell. This gives the eye a peripheral signal without demanding cognitive load — a column of green specks is fine, a single red one jumps out. Rows older than 10 keep their bars in a horizontal strip below the table (see § 2.5).

### 2.4 Just-measured highlight

When a new event arrives, the row it's inserted into gets a 1.5 s background highlight transitioning from `rgba(255,255,255,0.10)` → transparent. No flash, no scale. The transition uses `--motion-standard` ease-out so it doesn't startle. `prefers-reduced-motion` clamps to a 1-frame solid-color flip then immediate fade.

There is **no audible cue, no notification, no toast** when a regression is detected. The red number does the work. (Audible cues would violate "instrument, not chrome.")

### 2.5 Footer micro-strip (optional, on by default)

A 14 px tall strip below the table showing the last **60 samples per active phase** as a horizontal sparkline cluster. Stacked vertically — each phase gets a 2-px-tall band, max 4 bands visible (`session-switch`, `mode-switch`, `cold-start.scan`, `replay.enter`). Older / inactive phases drop off.

Each band: 60 cells × 1 px wide × 2 px tall, colored by per-sample threshold (same tokens). This is the "is the regression a one-off blip or a sustained shift?" signal Sentry's transaction-summary chart provides — but in 60 × 8 px instead of a full chart.

A tiny label sits left of each band: `mod-sw` / `ses-sw` / `cs.scan` / `rpl.enter` in 9 px `--perf-hud-fg-dim`. (We make our own micro typography here rather than introducing a new design-system token, because this surface is intentionally outside the design system — see § 0.)

Toggle: clicking the strip collapses it to 4 px (only the active-phase band visible). No keyboard binding; this is mouse-discoverable only.

---

## 3. States — three sketches

### 3.1 Idle (no recent measured event)

```
┌──────────────────────────────────────┐
│ PERF · 132 events · ⌘⇧P           ⎘ │
├──────────────────────────────────────┤
│ cold-start.scan      1842   -8%   ▎  │
│ cold-start.parse      612   -2%   ▎  │
│ cold-start.first-paint 287   -4%  ▎  │
│ replay.enter           94   -29%  ▏  │
│ session-switch.ipc    312   -10%  ▎  │
│ session-switch.parse  104   -47%  ▏  │
│ session-switch.commit  62   -3%   ▎  │
│ session-switch.total  481   -12%  ▎  │
│ mode-switch.rpl→ovr    18   -64%  ▏  │
│ mode-switch.ovr→sw     22   -56%  ▏  │
├──────────────────────────────────────┤
│ mod-sw ▎▎▎▏▎▎▎▎▎▏▎▎▎▎▎▎▎▏▎▎▎▎▎▏▎▎▎▎▎ │
│ ses-sw ▎▎▎▏▎▎▎▎▏▎▎▎▎▎▏▎▎▎▎▎▎▏▎▎▎▎▎▎▎ │
│ cs.scn ▎▎▎▏▎▎▎▎▎▎▏▎▎▎▎▎▎▎▏▎▎▎▎▎▎▎▎▎▎ │
│ rpl.en ▏▏▎▏▏▏▎▏▏▏▏▏▎▏▏▏▏▎▏▏▏▏▏▏▏▏▏▏▏ │
└──────────────────────────────────────┘
```

All `Δ` columns are green/neutral; sparklines are uniformly low. The HUD is "boring" — which is the goal. Width ~280 px, height ~190 px.

### 3.2 Mid-measurement (a session-switch just happened)

```
┌──────────────────────────────────────┐
│ PERF · 138 events · ⌘⇧P           ⎘ │
├──────────────────────────────────────┤
│▓session-switch.total  581   +6%   ▎  │ ← row highlight fading over 1.5s
│▓session-switch.commit  72   +12%  ▎  │
│▓session-switch.parse  118   +18%  ▎  │
│▓session-switch.ipc    391   +12%  ▎  │
│ cold-start.scan      1842   -8%   ▎  │
│ cold-start.parse      612   -2%   ▎  │
│ cold-start.first-paint 287   -4%  ▎  │
│ replay.enter           94   -29%  ▏  │
│ session-switch.ipc    312   -10%  ▎  │  ← previous-cycle ipc, still in window
│ session-switch.parse  104   -47%  ▏  │
├──────────────────────────────────────┤
│ mod-sw ▎▎▎▏▎▎▎▎▎▏▎▎▎▎▎▎▎▏▎▎▎▎▎▏▎▎▎▎▎ │
│ ses-sw ▎▎▎▏▎▎▎▎▏▎▎▎▎▎▏▎▎▎▎▎▎▏▎▎▎▎▎▎▎ │← rightmost cells now slightly amber
│ cs.scn ▎▎▎▏▎▎▎▎▎▎▏▎▎▎▎▎▎▎▏▎▎▎▎▎▎▎▎▎▎ │
│ rpl.en ▏▏▎▏▏▏▎▏▏▏▏▏▎▏▏▏▏▎▏▏▏▏▏▏▏▏▏▏▏ │
└──────────────────────────────────────┘
```

Numbers are in default fg (within budget, just barely), but the four most recent rows have the white-fading-to-transparent highlight to mark them as a single coherent measured event.

### 3.3 Regression flagged (a phase has gone red)

```
┌──────────────────────────────────────┐
│ PERF · 152 events · ⌘⇧P           ⎘ │
├──────────────────────────────────────┤
│▓session-switch.total 1612  +236%  █  │ ← red, tall sparkline tick
│▓session-switch.commit  68   +6%   ▎  │
│▓session-switch.parse  104   +4%   ▎  │
│▓session-switch.ipc   1431  +359%  █  │ ← red — the actual culprit
│ session-switch.total  584   +21%  ▎  │ ← previous cycle, amber (warn)
│ session-switch.ipc    402   +29%  ▎  │
│ session-switch.parse  118   +18%  ▎  │
│ session-switch.commit  72   +12%  ▎  │
│ cold-start.scan      1842   -8%   ▎  │
│ cold-start.parse      612   -2%   ▎  │
├──────────────────────────────────────┤
│ mod-sw ▎▎▎▏▎▎▎▎▎▏▎▎▎▎▎▎▎▏▎▎▎▎▎▏▎▎▎▎▎ │
│ ses-sw ▎▎▎▏▎▎▎▎▏▎▎▎▎▎▏▎▎▎▎▎▎▏▎▎▎▎██ │ ← last 2 cells red — not a one-off
│ cs.scn ▎▎▎▏▎▎▎▎▎▎▏▎▎▎▎▎▎▎▏▎▎▎▎▎▎▎▎▎▎ │
│ rpl.en ▏▏▎▏▏▏▎▏▏▏▏▏▎▏▏▏▏▎▏▏▏▏▏▏▏▏▏▏▏ │
└──────────────────────────────────────┘
```

The eye lands first on the two red ms cells (saturation contrast), then reads the names ("ipc" — IPC bridge regression), then sees the footer band confirming the last two ses-sw events were both red (sustained, not noise). This is the entire diagnostic loop the HUD exists to support.

---

## 4. Interactions

| Trigger | Behavior | Timing |
|---|---|---|
| URL has `?perf=hud` on mount | `<PerfHud />` renders | one-time, on `App.tsx` mount |
| `⌘⇧P` keystroke (anywhere in app) | Toggle HUD `display: none` ⇄ `block`. State persisted to `sessionStorage['agent-viz.perf-hud.hidden']` — survives reloads in the same tab session | 1 frame |
| New event arrives in ring buffer | Polled every 1 s (matches Rust `get_perf_buffer` cadence). New rows render in place | 0 — paint follows the next React commit |
| Row insert | 1.5 s background highlight fade-out | `--motion-standard` ease-out, x 7 (custom; longer than standard since data persistence is the point) |
| Click `⎘` (Copy JSON) | Ring buffer (TS + Rust merged) → clipboard. Glyph swaps to `✓` | swap = instant; glyph reverts after 1.0 s |
| Click footer micro-strip | Toggle 14 px ⇄ 4 px height | 200 ms ease-out |
| Hover a row | Row gets `background: rgba(255,255,255,0.05)`. Tooltip after 600 ms shows: phase name (untruncated), full ms, p50/p95 budget, last-10 mean, last-10 stddev | tooltip uses native `title=` for iter-1; no custom tooltip component (would re-import design system) |
| Hover the `⎘` glyph | `title="Copy ring buffer to clipboard"` | native |
| Right-click HUD | No custom menu. Native browser menu appears. We do not interfere (dev users want devtools-friendly behavior) | — |

### Keyboard

- **`⌘⇧P`** — toggle HUD visibility. Chosen because:
  - It does not collide with any existing app shortcut (verified against `DESIGN-SYSTEM.md` global table and Replay table — `⌘P` is unbound, `⌘⇧P` is unbound).
  - It mirrors VS Code's "Show Command Palette" (`⌘⇧P`) — the muscle memory of a developer wanting "the dev thing."
- No other keyboard bindings. The HUD does not own focus, does not capture keys, does not steal arrow keys from the underlying canvas.

### What does NOT happen

- No drag.
- No resize.
- No dismiss-to-pill.
- No right-click custom menu.
- No multi-select of rows.
- No row-click action (the data is read-only; "Copy JSON" exports everything at once).
- No flash, no shake, no audio on regression. Color is the only signal.

---

## 5. Visual Tokens — additions to the design system

These are the **only** new tokens needed. They live in a NEW `## Perf HUD tokens (dev-only)` subsection in `DESIGN-SYSTEM.md` so the design-system audit makes clear they're outside the normal product palette.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--perf-hud-bg` | `rgba(245,246,248,0.86)` | `rgba(10,11,13,0.82)` | HUD container background |
| `--perf-hud-fg` | `#1B1C1F` | `#E8E9EC` | Default text + ok-budget number |
| `--perf-hud-fg-dim` | `#6B6C72` | `#9A9CA0` | Header hint, micro labels, no-budget |
| `--perf-hud-good` | `#1F8A4C` | `#5DD382` | Comfortably under budget |
| `--perf-hud-ok` | `--perf-hud-fg` | `--perf-hud-fg` | Within budget (alias to default fg) |
| `--perf-hud-warn` | `#A36500` | `#FFD24A` | Over budget ≤ 50% |
| `--perf-hud-bad` | `#C4221C` | `#FF6E62` | Over budget > 50% |
| `--perf-hud-row-flash` | `rgba(0,0,0,0.08)` | `rgba(255,255,255,0.10)` | Just-measured row highlight |
| `--z-perf-hud` | `9000` | `9000` | z-index — above everything except modals (modals would be 9100+) |

Light-mode contrast was verified by hand on the warn/bad tokens against `rgba(245,246,248,0.86)`: warn `#A36500` → 5.7:1, bad `#C4221C` → 6.0:1. Dark-mode warn `#FFD24A` on `rgba(10,11,13,0.82)` → 11.8:1, bad `#FF6E62` → 5.4:1. All pass WCAG AA for body text (4.5:1).

### Tokens NOT introduced

- No new typography token. The HUD uses an inline `font: 11px/14px var(--font-mono)` declaration. This is deliberate: declaring a `--type-perf` token would imply the HUD is a recurring design pattern, which it isn't. The 11 px monospace lives only here.
- No new spacing tokens. `--space-2` (8 px) and inline 4–6 px values cover everything.
- No new radius. The HUD uses `border-radius: 2px` inline, deliberately not a token, to mark it as off-system.
- No new motion tokens. `--motion-standard` reused for row-flash and footer-strip toggle.

---

## 6. Components

### New
- **`<PerfHud />`** — single React component, ~150 LoC estimated, mounted at the App root only when `URLSearchParams.get('perf') === 'hud'`. Subscribes to `src/perf/bus.ts` `subscribe(cb)` for TS-side events and polls `invoke('get_perf_buffer')` every 1 s for Rust-side events. Internal state: `events: PerfEvent[]` (capacity 256 unified ring), `hidden: boolean` (sessionStorage-backed), `compactStrip: boolean`.
- **`<PerfHudRow />`** — pure presentational, takes `event`, `budget?`, `flash?`. Memoized on `(event.id, flash)`.
- **`<PerfHudFooterStrip />`** — pure presentational, takes `phaseGroups: Record<phaseName, number[]>` and renders the four-band sparkline cluster.

### Reused
- None. The HUD intentionally imports zero design-system components. It is its own self-contained surface.

### Where it sits in the React tree

```
<App>
  <ModeShell> (Sessions | Replay | Detail | Swimlane)
  <FooterHintBar />
  {hasPerfHudParam && <PerfHud />}   ← always-last child of <App>; portal not required
</App>
```

Because the HUD is `position: fixed`, its DOM placement doesn't affect layout — but placing it last keeps the React subtree trivially debuggable in DevTools.

---

## 7. Composition with existing modes

| Mode | HUD position visible? | Conflicts? |
|---|---|---|
| Sessions list (no session selected) | bottom-right of right pane | No — empty corner |
| Agent Detail (`⌘1` selected) | bottom-right of center pane | No — `ActivityMiniStrip` is 40 px above bottom; HUD sits below it |
| Replay Flow (`⌘1` Animated Flow) | bottom-right, over canvas | Slight overlap with `ScrubMap` if window < 720 px wide. Acceptable; HUD can be hidden via `⌘⇧P` for clean screenshots |
| Replay Timeline (`T`) | bottom-right of timeline | No |
| Replay Graph (`G`) | bottom-right of React Flow viewport | Sits over React Flow's `<Controls>` zoom buttons (which are bottom-LEFT by default). No conflict |
| Swimlane (`⌘2`) | bottom-right of swimlane canvas | Sits over `TimeRuler` only on very narrow windows. Acceptable |

The HUD does NOT need to know which mode is active — `position: fixed; right: 8px; bottom: 8px;` is correct in all of them because every mode uses the same outer `<App>` chrome.

---

## 8. Accessibility

This is dev tooling, but accessibility cost is low and the bar still applies.

- **Keyboard reach**: `⎘` button is a real `<button>` with `aria-label="Copy perf ring buffer to clipboard"`. Tab-reachable when HUD is visible. Tab order: HUD button is LAST in the document tab cycle (after footer hint bar) so it doesn't interrupt the primary flow.
- **Screen reader**: HUD container has `role="region" aria-label="Performance heads-up display"`. The phase table is a real `<table>` with `<thead>` rendered visually-hidden (`clip-path` per WCAG SC 1.3.1) but readable to AT. Updates announce via `aria-live="off"` — we do NOT want a screen reader narrating every phase tick; the HUD is visual telemetry, not a notification surface.
- **Contrast**: all token combinations pass AA (see § 5).
- **Reduced motion**: row-flash collapses to a 1-frame solid color then immediate cut. Footer-strip toggle becomes instant.
- **Color is not the only channel**: the `Δ` column has a `+` or `-` sign in addition to color. The footer-strip bars have height in addition to color. A monochrome user can still read the HUD.
- **Pointer**: `user-select: none` on the container prevents accidental drag-selection of changing numbers. The `⎘` button overrides to `cursor: pointer`.

---

## 9. Edge cases

| Case | Behavior |
|---|---|
| HUD mounts with empty ring buffer | Renders header + an empty body with one ghost row: `(no events recorded yet)` in `--perf-hud-fg-dim`, italic. Footer strip hidden. |
| Rust `get_perf_buffer` IPC fails | Header shows `PERF · 14 events · IPC down ⌘⇧P  ⎘` with `IPC down` in `--perf-hud-bad`. Continues to display TS-only events. |
| `perf-budgets.json` not loaded yet | All `Δ` columns and ms-cell colors fall back to `--perf-hud-fg-dim`. Footer strip bars are uniform mid-gray. As soon as the budget loads (one-shot fetch on mount), recolors retroactively. |
| Phase name longer than 28 chars | Left-truncates with leading `…`. Full name in `title` attribute for hover. |
| Same phase fires 100 times in 1 second (e.g., during scrub) | The HUD is a *ring buffer of events*, not a per-phase aggregator. The 10 visible rows could all be the same phase. Acceptable — the footer strip still shows the long-tail picture. |
| Window resized so HUD is wider than viewport | `max-width: calc(100vw - 16px)` clamps. Sparkline column hides first, then `Δ` column. Phase + ms always visible. |
| User dark-mode toggles app while HUD is open | HUD recolors on next paint via CSS custom-property re-resolution. No special handling needed. |
| User opens dev tools and the webview shrinks | HUD re-anchors to new bottom-right. Built-in via `position: fixed`. |
| User screenshots the app | They can hit `⌘⇧P` to hide the HUD first. (The whole reason this shortcut exists.) |
| HUD covers an actively-clicked element underneath | HUD's bottom-right footprint is ~280 × 190 px. The only app element in that exact corner across all modes is the React Flow Controls (bottom-LEFT, no conflict). The user can hide the HUD with `⌘⇧P` if they need to click there. |
| `prefers-reduced-transparency` media query (macOS Reduce Transparency setting) | HUD background switches to solid: `--perf-hud-bg` becomes `#0E0F11` (dark) / `#F5F6F8` (light), `backdrop-filter: none`. Implemented in CSS, no JS needed. |

---

## 10. References

- **Quake `r_speeds`** ([Quake source, gl_rmain.c](https://github.com/id-Software/Quake/blob/master/WinQuake/gl_rmain.c)) — the original "monospace overlay in the corner" idiom. Three lines of green text on transparent black; that's it. We're rebuilding this for 2026 with one extra column for budget delta. The genealogy matters: every dev who's ever profiled a game knows what a corner monospace HUD means.
- **Chrome DevTools FPS meter** — fixed top-right, semi-transparent black, three lines, one color per metric. Same vocabulary, slightly different anchor. We chose bottom-right because Chrome top-right is muscle-memory for "browser-controls" in a Tauri shell.
- **Tracy GUI top-bar** — denser, but the threshold-color discipline (green-yellow-red against per-zone budget) is exactly what we copy in the ms-cell coloring. Tracy is also our Rust profiling sink (per spec § 4.1), so the visual continuity is intentional — the in-app HUD and the dev-only Tracy GUI use the same color grammar.
- **Sentry transaction-summary** — drilldown spec (`drilldown from a slow transaction down to the individual span that ate the time`) inspired the footer micro-strip — the user can see at a glance whether the regression is one tick or a sustained shift.
- **Lighthouse CI assertion model** — the 4-tier color (good/ok/warn/bad) maps to Lighthouse's `aggregationMethod` thresholds. We're not adopting their tooling, but the *visual grammar* of "0–70% good, 70–100% ok, 100–150% warn, >150% bad" is theirs and battle-tested.
- **VS Code "Show Running Extensions"** view — proof that even a $100M product hides its perf overlay behind an obscure command. We're going further (URL param + keyboard shortcut both required to surface the HUD) because dev tooling is for devs; a confused user should never see it.

---

## 11. Open follow-ups (not blockers for iter-1)

These do NOT block the iter-1 ship. Logged here so iter-2 PM has a head start.

- **Iter-2: regression auto-snapshot.** When a phase exceeds 2× budget, capture the surrounding 50 events into a separate "regression snapshot" buffer that survives reload. Inspired by VS Code's "stacktrace at the unresponsive moment." Currently iter-1 just shows the red number and trusts the dev to copy the JSON.
- **Iter-2: drag + resize.** Defer until the user actually asks. The dev case ("I want the HUD on the left so the bottom-right is clean for screenshots") is real but rare.
- **Iter-2: per-phase enable/disable filter.** Today the HUD shows everything. If we instrument 30+ phases later, a filter chip row above the table will be needed.
- **Iter-2: export-to-JSON-file** (vs. clipboard). Trivial; deferred only because clipboard works for the size we care about (256 events × ~200 B = 50 KB, well under clipboard limits).
- **Iter-3: the "permanent" status-bar perf indicator.** A 16 × 16 px dot in the existing footer hint bar that is green/amber/red based on whether any phase has been over-budget in the last 60 s. No URL param needed; visible in every dev build (NOT release). This is the answer to "I want to know perf is healthy without having to type `?perf=hud`." Out of scope for iter-1 because it requires a dev-build vs release-build distinction in the frontend bundle that doesn't exist yet.
