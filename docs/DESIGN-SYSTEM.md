# Agent-Viz · Design System

> Designer owns this file. Updated whenever a new token, component, or pattern is introduced in a feature design.
> Last update: 2026-04-27 (swimlane-live-view, iteration 1).

---

## Design principles

1. **Clarity over cleverness.** A row of agent activity is a sentence; render it like one.
2. **Density without clutter.** This is a desktop tool inspecting hundreds of sessions and thousands of spans. Whitespace luxury kills the product. Default to information-dense rows; reveal detail on demand.
3. **Keyboard-first.** Every list, every selection, every drill-down is reachable without a mouse. Shortcuts are advertised inline (footer hint bar), not buried.
4. **Honest states.** Empty, loading, partial-parse, ended-heuristic, permission-blocked — each has a real visual treatment. We never silently round down.
5. **Native macOS feel.** SF font stack, vibrancy where the platform offers it, traffic-light spacing, NSWindow-grade chrome. The app should feel like a Finder column view, not a webapp.
6. **Tokens-first, dark-mode-equal.** Every color, spacing, type value comes from a token. Light/dark are computed against the same semantic palette — no parallel hand-tuned trees.

---

## Tokens

All tokens are exposed as CSS custom properties on `:root` (light) and `:root[data-theme="dark"]` (dark). Component CSS references the semantic layer only; the raw palette is private.

### Color — raw palette (private)

| Token        | Light          | Dark           | Notes                                    |
|--------------|----------------|----------------|------------------------------------------|
| `--gray-0`   | `#FFFFFF`      | `#0E0F11`      | App background                           |
| `--gray-1`   | `#F7F7F8`      | `#161719`      | Panel / sidebar background               |
| `--gray-2`   | `#EFEFF1`      | `#1C1D20`      | Row hover                                |
| `--gray-3`   | `#E4E4E7`      | `#26272B`      | Divider, hairline                        |
| `--gray-4`   | `#D1D1D6`      | `#34353A`      | Subtle border                            |
| `--gray-5`   | `#A1A1AA`      | `#6B6C72`      | Tertiary text, icon-on-dim               |
| `--gray-6`   | `#71717A`      | `#9CA0A8`      | Secondary text                           |
| `--gray-7`   | `#3F3F46`      | `#D7D8DC`      | Primary text                             |
| `--gray-8`   | `#18181B`      | `#F4F5F7`      | Title text, max contrast                 |
| `--accent`   | `#0A84FF`      | `#0A84FF`      | macOS system blue (selection, focus)     |
| `--accent-soft` | `#E5F0FF`   | `#0A84FF22`    | Selection fill                           |
| `--success` | `#28C840`      | `#30D158`      | Live, OK exit code                       |
| `--warn`    | `#FFBD2E`      | `#FFD60A`      | Idle, waiting-for-approval, partial-parse|
| `--danger`  | `#FF5F57`      | `#FF453A`      | Error, non-zero exit, hook failure       |
| `--violet`  | `#AF52DE`      | `#BF5AF2`      | Skill                                    |
| `--teal`    | `#5AC8FA`      | `#64D2FF`      | MCP                                      |
| `--orange`  | `#FF9F0A`      | `#FF9F0A`      | Sub-agent / sidechain                    |
| `--pink`    | `#FF375F`      | `#FF375F`      | Hook event                                |

### Color — semantic (public — components use these)

| Token                   | Maps to (light → dark)        | Use                                           |
|-------------------------|-------------------------------|-----------------------------------------------|
| `--bg-app`              | `--gray-0`                    | Window content background                     |
| `--bg-panel`            | `--gray-1`                    | Sidebar / list pane                           |
| `--bg-row-hover`        | `--gray-2`                    | List row hover                                |
| `--bg-row-selected`     | `--accent-soft`               | Selected row                                  |
| `--bg-code`             | `--gray-1` (light), `--gray-2` (dark) | Inline code, command snippets         |
| `--border-hairline`     | `--gray-3`                    | 1px dividers between rows                     |
| `--border-strong`       | `--gray-4`                    | Pane border                                   |
| `--text-primary`        | `--gray-8`                    | Titles, session id                            |
| `--text-body`           | `--gray-7`                    | Default body                                  |
| `--text-secondary`      | `--gray-6`                    | Metadata (timestamp, branch)                  |
| `--text-tertiary`       | `--gray-5`                    | Disabled, placeholder, "no spans yet"         |
| `--state-live`          | `--success`                   | Live badge dot                                |
| `--state-idle`          | `--warn`                      | Idle badge dot                                |
| `--state-waiting`       | `--warn`                      | Waiting-for-approval pulsing dot              |
| `--state-ended`         | `--gray-5`                    | Ended badge dot (intentionally muted)         |
| `--state-error`         | `--danger`                    | Error / failed exit                           |
| `--kind-skill`          | `--violet`                    | Skill icon, accent                            |
| `--kind-mcp`            | `--teal`                      | MCP icon, accent                              |
| `--kind-subagent`       | `--orange`                    | Sub-agent icon, accent                        |
| `--kind-hook`           | `--pink`                      | Hook icon, accent                             |
| `--focus-ring`          | `--accent`                    | 2px outer ring on keyboard focus              |
| `--swimlane-grid`       | `--gray-3` @ 60% (light), `--gray-2` (dark) | 40 px grid in plot area (10 s @ 10m zoom) |
| `--swimlane-live-edge`  | `--state-live`                | 1 px hairline at "now" across the lane stack  |
| `--swimlane-overlay-idle`    | `--state-idle` @ 4%      | Idle lane background overlay                  |
| `--swimlane-overlay-waiting` | `--state-waiting` @ 6%   | Waiting lane background overlay               |
| `--swimlane-overlay-ended`   | `--state-ended` @ 6%     | Ended lane background overlay                 |
| `--swimlane-overlay-selected`| `--accent` @ 5%          | Selected lane background overlay              |
| `--swimlane-burst-fill`      | `<dominantKindColor>` @ 14% | Burst-cluster capsule fill                |
| `--swimlane-bracket`         | `--kind-subagent` @ 70%  | Sub-lane bracket connector                    |
| `--swimlane-tick-major`      | `--gray-4`               | Time-ruler major tick                         |
| `--swimlane-tick-minor`      | `--gray-3`               | Time-ruler minor tick                         |

### Typography

Single sans + monospace pair, native stack (no webfonts — desktop app).

```css
--font-sans: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", system-ui, sans-serif;
--font-mono: ui-monospace, "SF Mono", "JetBrains Mono", Menlo, monospace;
```

| Token             | Size / line-height | Weight | Use                              |
|-------------------|--------------------|--------|----------------------------------|
| `--type-display`  | 18px / 24px        | 600    | Empty-state headlines            |
| `--type-title`    | 14px / 20px        | 600    | Pane headers, session id in row  |
| `--type-body`     | 13px / 18px        | 400    | Default UI text                  |
| `--type-meta`     | 12px / 16px        | 400    | Timestamps, counts, branch chips |
| `--type-micro`    | 11px / 14px        | 500    | Badge labels, kbd hints, tags    |
| `--type-mono`     | 12px / 18px        | 400    | Bash commands, file paths, diffs |
| `--type-mono-sm`  | 11px / 16px        | 400    | Inline path in row meta          |
| `--type-tick`     | 10px / 12px        | 400    | Time-ruler tick labels (NEW)     |
| `--type-burst`    | 9px / 10px         | 600    | Burst-cluster `·N` label (NEW)   |

Letter-spacing: badges and `--type-micro` use `letter-spacing: 0.02em` (uppercase looks tighter on macOS otherwise). Titles are unspaced.

### Spacing — 4px base

`--space-1: 4px`, `--space-2: 8px`, `--space-3: 12px`, `--space-4: 16px`, `--space-5: 24px`, `--space-6: 32px`, `--space-7: 48px`.

Row vertical padding standard: `--space-2` (8px). Pane gutters: `--space-3` (12px). Window-edge inset: `--space-3` on left list (matches macOS Finder), `--space-4` on right pane.

### Radius

`--radius-sm: 4px` (badges, chips), `--radius-md: 6px` (rows on hover, buttons), `--radius-lg: 10px` (cards, modals), `--radius-pill: 999px` (status dots wrappers, burst capsule).

### Elevation / shadows

Desktop-subtle. Tauri webview has no native shadow casting on its own surfaces — keep these for popovers/menus only.

```css
--shadow-pop: 0 1px 2px rgba(0,0,0,0.06), 0 4px 12px rgba(0,0,0,0.08);
--shadow-modal: 0 8px 32px rgba(0,0,0,0.18);
```

Light hairlines do most of the structural work; we don't draw cards-on-cards.

### Swimlane-specific dimensions (NEW)

| Token                       | Value     | Use                                          |
|-----------------------------|-----------|----------------------------------------------|
| `--lane-h-compact`          | `32px`    | `[`-density lane height                      |
| `--lane-h-default`          | `48px`    | Default lane height                          |
| `--lane-h-roomy`            | `72px`    | `]`-density lane height                      |
| `--lane-h-ended`            | `16px`    | Auto-collapsed ended-lane strip              |
| `--lane-header-w`           | `200px`   | Fixed lane-header width                      |
| `--sublane-h-compact`       | `16px`    |                                              |
| `--sublane-h-default`       | `24px`    | Default sub-lane height                      |
| `--sublane-h-roomy`         | `36px`    |                                              |
| `--sublane-indent`          | `16px`    | Sub-lane header L-indent past parent         |
| `--swimlane-toolbar-h`      | `40px`    | Top toolbar of the swimlane canvas           |
| `--swimlane-ruler-h`        | `22px`    | Bottom shared time ruler                     |
| `--swimlane-footer-h`       | `24px`    | App-wide footer hint bar                     |
| `--dot-size-xs`             | `4px`     | `unknown`                                    |
| `--dot-size-sm`             | `5px`     | reads (file_read, grep, glob, todo, …)       |
| `--dot-size-md`             | `6px`     | conversation, hook, web                      |
| `--dot-size-lg`             | `7px`     | bash, file_edit/write, mcp, skill            |
| `--dot-size-xl`             | `8px`     | subagent_dispatch / subagent_return          |
| `--dot-failure-stroke`      | `1.5px`   | `--state-error` outline on failure           |
| `--dot-selected-ring`       | `2px`     | `--focus-ring` ring 3 px outside the dot     |
| `--dot-hover-halo`          | `1px`     | `--bg-row-hover` halo 2 px outside the dot   |
| `--dot-spawn-scale`         | `1.5`     | New-dot entrance scale factor                |
| `--burst-glyph-w`           | `22px`    | Burst-cluster capsule width                  |
| `--burst-glyph-h`           | `12px`    | Burst-cluster capsule height                 |
| `--burst-glyph-trigger-px`  | `2px`     | Cluster trigger: dots within this x distance |
| `--burst-glyph-trigger-ms`  | `200ms`   | Cluster trigger: within this time window     |
| `--burst-glyph-trigger-n`   | `5`       | Cluster trigger: minimum dot count           |
| `--silence-stamp-w`         | `12px`    | Elastic-gap silence-stamp width              |
| `--silence-stamp-min-ms`    | `30000`   | Elastic-gap collapse threshold (30 s)        |
| `--scrub-bar-head`          | `8px`     | Diamond head atop the Rewind dragger         |
| `--live-edge-w`             | `1px`     | Live-edge hairline thickness                 |
| `--ask-pip-r`               | `6px`     | Waiting-state ASK pip radius                 |
| `--ask-band-w`              | `3px`     | Waiting-state pulsing right-edge band width  |

---

## Iconography

We use **Lucide** (MIT, tree-shakable, matches macOS line-weight at 16px stroke 1.5). One library, one stroke width — never mix outline + filled in the same view.

Standard sizes: 14px (inline-with-text), 16px (row leading icon), 20px (toolbar), 24px (empty-state hero).

### AgentAction → icon · color · **shape · size** mapping (canonical, used everywhere a span appears)

The right pane uses **icon + color** (`KindIcon`). The swimlane uses **shape + color + size** (no icon — pure geometry, for perf). Both come from this single table; Dev imports both `KindIcon` and `Dot` from the canonical mapping.

| `kind`                 | Icon (Lucide)        | Color token             | **Dot shape**   | **Dot size token** | Rationale                                  |
|------------------------|----------------------|-------------------------|-----------------|--------------------|--------------------------------------------|
| `user_message`         | `user`               | `--text-body`           | square          | `--dot-size-md`    | Conversation = punctuation                 |
| `assistant_text`       | `message-square`     | `--text-body`           | square          | `--dot-size-md`    | Conversation = punctuation                 |
| `assistant_thinking`   | `brain`              | `--text-secondary`      | hollow circle   | `--dot-size-sm`    | Interior, softer                           |
| `file_read`            | `file-text`          | `--text-body`           | circle          | `--dot-size-sm`    | Read-class                                 |
| `file_edit`            | `file-pen`           | `--accent`              | circle          | `--dot-size-lg`    | Side-effecting → bigger + accent           |
| `file_write`           | `file-plus-2`        | `--accent`              | circle          | `--dot-size-lg`    | Side-effecting                             |
| `bash`                 | `terminal`           | `--text-primary`        | circle          | `--dot-size-lg`    | Heavy. Failure → `--state-error` outline   |
| `grep`                 | `search`             | `--text-secondary`      | circle          | `--dot-size-sm`    | Read-only search                           |
| `glob`                 | `folder-search`      | `--text-secondary`      | circle          | `--dot-size-sm`    | Read-only search                           |
| `todo_update`          | `list-checks`        | `--text-body`           | circle          | `--dot-size-sm`    | Planning artifact                          |
| `web_fetch`            | `globe`              | `--text-body`           | circle          | `--dot-size-md`    | Network egress                             |
| `web_search`           | `search-code`        | `--text-body`           | circle          | `--dot-size-md`    | Network + query                            |
| `mcp_tool_call`        | `plug-zap`           | `--kind-mcp` (teal)     | circle          | `--dot-size-lg`    | First-class                                |
| `skill_invoke`         | `sparkles`           | `--kind-skill` (violet) | **diamond**     | `--dot-size-lg`    | Shape carries meaning (a11y)               |
| `subagent_dispatch`    | `git-branch`         | `--kind-subagent`       | circle          | `--dot-size-xl`    | Opens bracketed sub-lane                   |
| `subagent_return`      | `git-merge`          | `--kind-subagent`       | hollow circle   | `--dot-size-xl`    | Closes sub-lane (orange tick stays)        |
| `hook_fired`           | `webhook`            | `--kind-hook` (pink)    | **triangle**    | `--dot-size-md`    | Shape carries meaning (a11y)               |
| `tool_other`           | `wrench`             | `--text-secondary`      | circle          | `--dot-size-sm`    | Catch-all                                  |
| `unknown`              | `help-circle`        | `--text-tertiary`       | hollow circle   | `--dot-size-xs`    | Honest about unknown                       |

Color-blind safety: square / circle / diamond / triangle on the four highest-leverage kinds discriminate without color.

Light-mode small-dot rule: dots ≤ 5 px get a 1 px stroke in their own fill at 130% saturation (CSS `@media (prefers-color-scheme: light) .dot[data-size="sm"], .dot[data-size="xs"]`). Dark mode renders fills as-is.

---

## Components

### `Badge` (status pill)
- 6px circular dot + label, `--type-micro`, uppercase, `--radius-pill` wrapper.
- Variants: `live` (green dot, dot has 1.5s pulse), `idle` (amber, static), `waiting` (amber, slow pulse), `ended` (gray dot, no pulse, label in `--text-tertiary`).
- `ended` is intentionally low-contrast — see Q3, it's a heuristic.

### `SourceBadge`
- Small chip showing the adapter (`claude-code`, `codex-cli`, `cursor-agent`).
- `--type-micro`, `--radius-sm`, 1px border in `--border-hairline`, no fill. Future-proofing for multi-source — visible from day one even though only one source exists.

### `Row` (list-row primitive)
- 56px tall (two lines of content). Hover: `--bg-row-hover`. Selected: `--bg-row-selected` + 2px left accent stripe in `--accent`.
- Keyboard focus outline: 2px `--focus-ring` inset, never displaces content.
- **Variant for swimlane mode**: 40 px tall, single-line (state dot + basename + relTime); two-line layout moves to `Tooltip` on hover. Triggered by ancestor `data-mode="swimlane"`.

### `KindIcon`
- Thin wrapper around Lucide that takes a `kind: AgentAction['kind']` and applies the canonical icon + color from the table above. Single source of truth — Dev imports this everywhere they show an action **as a row** (right pane, list).

### `KbdHint`
- `--type-micro`, monospace, 1px border, 2px radius, `--gray-3` background. Used in the footer hint bar.

### `EmptyState`
- Centered, 24px hero icon in `--text-tertiary`, headline in `--type-display`, body in `--type-body` `--text-secondary`, optional CTA.

### `PartialParseBanner`
- A first-class state, not a toast. 32px tall thin bar at the top of the right pane (in two-pane mode) or above the swimlane toolbar (in swimlane mode): amber dot + text "12 entries unparsed in this session" + a "View raw" link that opens the source jsonl path. Dismissible per session, never auto-hidden.

### `Tooltip`
- macOS-native style: `--bg-panel` with `--shadow-pop`, 11px text, max-width 280px. 400ms hover delay (matches macOS HIG). On dot hover the delay is `--motion-micro` (120ms) instead — the swimlane prizes responsiveness.

### `Swimlane` (NEW)
Top-level wrapper for the center pane. Owns the toolbar, the lane stack, the shared time ruler, and the live-edge marker. Subscribes to the Zustand store for `cursorWallClock`, `liveEdgeMode`, `zoom`, `density`, filters.

### `SwimlaneToolbar` (NEW)
40 px high. Left → right: view switcher (`Swimlane | List`), zoom segmented (`1m 10m 1h 6h all`), `⌘E elastic` toggle, filter chips (`KindFilterChip`), spacer, `●LIVE` pill.

### `Lane` (NEW)
One row in the swimlane. Composes `LaneHeader` (left, `--lane-header-w`) + `DotTrail` (flex). Background reflects `derivedState` via the `--swimlane-overlay-*` tokens. Selected lane gets a 2 px `--accent` left strip and `--swimlane-overlay-selected`. Heights: `--lane-h-{compact|default|roomy}`. Ended lanes use `--lane-h-ended` (16 px).

### `LaneHeader` (NEW)
Inside a `Lane`. Layout: `[state-dot 8px][title][source-badge][·branch·N spans] | [relTime + state-label]`. State dot pulses when `live`, soft-pulses when `waiting`. `aria-label` contains the human-readable lane summary (used for screen readers).

### `DotTrail` (NEW)
SVG (or canvas, Dev's call) plot area. Owns its own rAF subscription. Renders, in z-order: `--swimlane-grid` background, dots from spans, burst capsules, sub-lane bracket extension (if owner of an open sub-lane). `data-test-spawn-time` attribute on each dot for AC7 latency measurement.

### `Dot` (NEW)
Pure shape primitive: chooses `<rect>` (square), `<circle>`, `<polygon>` (diamond / triangle), `<circle stroke-only>` (hollow) based on the canonical mapping. Has four mutually-exclusive states: `default`, `hover`, `selected`, plus an additive `failure` modifier (1.5 px `--state-error` outline). Spawn animation: scale `--dot-spawn-scale` → 1, `--motion-micro`, ease-out; clamped to 0 under `prefers-reduced-motion`.

### `SubLane` (NEW)
24 px (default) child band that opens under a parent `Lane` between `subagent_dispatch` and `subagent_return`. Indents header `--sublane-indent` past parent. Child dots use the same canonical mapping but **size step −1** (e.g., `bash` becomes `--dot-size-md`, not `--dot-size-lg`).

### `SubLaneBracket` (NEW)
SVG path in `--swimlane-bracket` color. Curves from `(parentDispatch.x, lane.bottom)` to `(parentDispatch.x, sublane.top)` then runs as a horizontal hairline along the sub-lane's top edge until `subagent_return.x`. Animates draw-in over `--motion-standard` (200 ms). On collapse, leaves a 1 px `--orange` underline on the parent lane spanning `[dispatch.x, return.x]`.

### `TimeRuler` (NEW)
Shared bottom strip, `--swimlane-ruler-h` (22 px). Background `--bg-panel`, top + bottom `--border-hairline`. Major ticks every 1 min (in 10m view), minor ticks every 10 s. Labels in `--type-tick`. NOW label flush right in `--state-live`, weight 600.

### `LiveEdgeMarker` (NEW)
1 px (`--live-edge-w`) vertical line in `--swimlane-live-edge`, spans the full lane stack height. Position = `now` x in current zoom. Composited (no per-frame layout).

### `ScrubBar` (NEW)
Visible only in Rewind. 1 px solid `--accent` vertical line + `--scrub-bar-head` (8 px) diamond at top. Dragged or moved by mouse. Cursor x → wallClock by `wallClock = now - (rightEdgeX - cursorX) / pxPerSec`.

### `KindFilterChip` (NEW)
`--radius-pill` 60–80 px wide chip. Active: `--accent-soft` fill + 1 px `--accent` border. Inactive: `--bg-panel` + 1 px `--border-hairline`. Label `<state> · N`. Click toggles. Multi-select.

### `BurstGlyph` (NEW)
22 × 12 px capsule (`--burst-glyph-w` × `--burst-glyph-h`), `--radius-pill`, fill `--swimlane-burst-fill` (dominant kind tint), 1 px `--border-strong`, label `·N` in `--type-burst` `--text-body`. Trigger conditions in tokens (`--burst-glyph-trigger-*`). Hover delegates to `BurstStripPopover`.

### `BurstStripPopover` (NEW)
Vertical inline strip rising 28 px above the lane midline. 1 px dashed `--border-hairline` axis. Children at native dot sizes, 8 px y-stride, max 12 visible before scroll. Each child dot remains a clickable `Dot`.

### `SilenceStamp` (NEW)
Elastic-gap mode only. 12 px (`--silence-stamp-w`) vertical region, 1 px dotted `--border-strong` line at center, label `··· Nm Ns ···` in `--type-burst` `--text-secondary`, background `--bg-panel`. Renders inside `DotTrail`.

### `IdleDivider` (NEW)
Collapsible row. Default state shows `── N idle sessions ──` in `--text-tertiary` `--type-meta`, centered, 20 px tall, on `--bg-panel`. Click to expand into the underlying lanes.

### `EndedStrip` (NEW)
Variant of `Lane` at `--lane-h-ended` (16 px). Single thin line of dots at alpha 0.5 in the plot area; header shows `<basename> · ENDED · <relTime>` in `--type-meta` `--text-tertiary`. Click to expand into a normal lane.

### `LaneFocusRing` (NEW)
2 px `--focus-ring` inset on the entire `Lane`. Never displaces content (uses `outline` not `border`).

---

## Interaction patterns

### Animation timing

- `--motion-micro: 120ms` (hover, focus ring, dot spawn)
- `--motion-standard: 200ms` (panel transitions, badge swaps, sub-lane open/close, snap-to-live)
- `--motion-expressive: 360ms` (rare — only for first-render reveals)

Easing default: `cubic-bezier(0.2, 0, 0, 1)` (macOS-flavored ease-out).

`prefers-reduced-motion`: all transitions clamp to 0ms; pulses replaced with static dots.

### Pulse (for live / waiting badges)
```css
@keyframes pulse-soft {
  0%, 100% { opacity: 1; }
  50%      { opacity: 0.45; }
}
/* live: 1.5s ease-in-out infinite; waiting: 2.4s; lost-live (rewind catching new): 1.0s */
```

### Keyboard shortcuts (global table)

| Key            | Action                                              | Owner feature        |
|----------------|-----------------------------------------------------|----------------------|
| `↑` / `↓`      | Move selection in focused list / focused lane       | session-foundation / swimlane |
| `j` / `k`      | Vim-style move (mirror of arrows)                   | session-foundation / swimlane |
| `←` / `→` / `h` / `l` | Move selected dot within focused lane (chronological) | swimlane (NEW)  |
| `Enter`        | Focus right pane / open span detail                 | session-foundation   |
| `Esc`          | Move focus back to list / clear filter / clear dot selection / snap to live | session-foundation / swimlane (cascading) |
| `⌘ F`          | Focus filter input in toolbar                       | session-foundation / swimlane |
| `⌘ R`          | Force re-scan of `~/.claude/projects/`              | session-foundation   |
| `⌘ ⇧ D`        | Toggle dark mode                                    | session-foundation   |
| `g g` / `G`    | Jump to top / bottom of focused lane stack          | session-foundation / swimlane |
| `[` / `]`      | Cycle lane density compact ↔ default ↔ roomy        | swimlane (NEW)       |
| `+` / `-`      | Cycle zoom (1m → 10m → 1h → 6h → all)               | swimlane (NEW)       |
| `End` / `L`    | Snap all lanes to live edge                         | swimlane (NEW)       |
| `⌘ E`          | Toggle elastic-gap mode                             | swimlane (NEW)       |
| `⌥ 1`          | Toggle SessionList visibility                       | swimlane (NEW)       |
| `⌥ 2`          | Toggle RightPane visibility                         | swimlane (NEW)       |
| `?`            | Open shortcuts cheatsheet overlay                   | session-foundation   |

The footer hint bar shows the 3–4 most relevant shortcuts for the focused pane, contextually.

---

## Accessibility baseline (non-negotiable)

- Every interactive element keyboard-reachable in a logical tab order: filter → list → swimlane → right pane → footer.
- WCAG AA contrast: text ≥ 4.5:1, UI ≥ 3:1. The semantic palette is built to satisfy this in both themes; check on every new token.
- Focus visible always — `--focus-ring` is 2px outset (or inset on lanes), never `:focus { outline: none }`.
- Status badges convey meaning by **icon + color + text**, never color alone (color-blind safe).
- Dots in the swimlane convey kind by **shape + color + size** for the 4 highest-leverage kinds (skill = diamond, hook = triangle, conversation = square, sub-agent = bigger circle). Failure outline is a separate visual channel.
- `aria-live="polite"` region on the right pane announces "N new spans" when streaming, throttled to once per 2s. Per-lane dot selection announces `<kind>, <summary>, <relTime>`, throttled to 1.5s.
- All Lucide icons used as the only label get `aria-label`; otherwise `aria-hidden="true"`. The dot row has `role="presentation"` (announcing 168 dots is hostile); the dot tooltip carries the semantics.
- Pulse and slide animations respect `prefers-reduced-motion`. Live-edge slide becomes a discrete jump every 5 s instead of continuous.

---

## Theming

App defaults to system theme via `prefers-color-scheme`, overridable from the toolbar (`⌘ ⇧ D`). Theme is persisted in `localStorage` under `agent-viz.theme` (`'system' | 'light' | 'dark'`).

Tauri vibrancy: enable `NSVisualEffectMaterial.sidebar` on the left pane window region (Tauri 2 supports via `tauri-plugin-window-vibrancy`). Right pane stays opaque to keep code readable. Swimlane center pane is opaque (vibrancy under animated content causes flicker).

Light-mode notes specific to swimlane:
- Idle/waiting overlays read as cream/gold washes over white; verified ≥ 3:1 against lane chrome.
- Small dots (≤ 5 px) add a 1 px stroke at 130% saturation of their fill to remain visible.
- Burst-cluster capsule's 14% kind tint becomes ~4–5% effective tint in light mode; `--border-strong` keeps the shape readable.

---

## What's intentionally not in the system yet

- Charts / sparklines (lands with Insights, v0.6).
- Modals beyond the shortcuts cheatsheet (no destructive actions in v0.2).
- Drag-drop (no use case yet).
- A primary-button style (v0.2 has no commit-style actions).
- Minimap of the lane stack (deferred to v0.3 if 100+ live lanes becomes real).

These will be added by the feature that needs them, with rationale.

---

## Replay-specific extensions (NEW — replay-node-graph, 2026-04-27)

The single-session replay surface (Timeline waterfall + Graph DAG) extends the
swimlane vocabulary. Reuses the kind→color/shape map, KindIcon, SubLaneBracket
language, density tokens, motion tokens, and TimeRuler. Adds **only** what
replay specifically needs.

### Replay-specific tokens

| Token | Value | Use |
|---|---|---|
| `--replay-mode-tabs-h` | `36px` | ModeTabs strip atop center pane |
| `--replay-toolbar-h` | `40px` | ReplayToolbar height |
| `--replay-row-h-compact` | `32px` | Timeline compact density (alias of `--lane-h-compact`) |
| `--replay-row-h-default` | `48px` | Timeline default row height |
| `--replay-row-h-roomy` | `72px` | Timeline roomy density |
| `--replay-offset-col-w` | `64px` | Left-side relative-time column width |
| `--replay-duration-bar-w` | `60px` | Right-edge per-row duration bar width |
| `--replay-duration-bar-h` | `4px` | Duration bar pill height |
| `--replay-drawer-w` | `420px` | NodeDetailDrawer fixed width |
| `--replay-drawer-header-h` | `56px` | Drawer header height |
| `--replay-future-opacity` | `0.35` | Future-frame dim opacity (WCAG-AA-passing) |
| `--replay-bracket-color` | `--kind-subagent` @ 70% | Sub-agent bracket gutter |
| `--replay-bracket-stroke` | `1px` | Bracket hairline thickness |
| `--replay-bracket-depth-step-opacity` | `0.85` | Multiplier per nesting level (depth 1=70%, 2=55%, 3=40%, 4=25%) |
| `--replay-playhead-strip-w` | `2px` | Left-edge accent strip on playhead row |
| `--replay-graph-node-ring` | `2px` | Outer ring on current playhead node (graph) |
| `--replay-graph-node-halo` | `12px @ --accent 25%` | Single-layer glow halo (no multi-pass bloom) |
| `--replay-search-overlay-w` | `340px` | Search overlay width |
| `--replay-search-match-bg` | `--accent-soft` | Search match highlight fill |
| `--replay-search-match-border` | `2px --accent` underline | Search match underline |
| `--replay-bookmark-color` | `--warn` | Bookmark star color |
| `--replay-diff-add-bg` | `--success @ 8%` | Diff added-line background |
| `--replay-diff-remove-bg` | `--danger @ 8%` | Diff removed-line background |
| `--replay-diff-word-add-bg` | `--success @ 24%` | Word-level inner add highlight |
| `--replay-diff-word-remove-bg` | `--danger @ 24%` | Word-level inner remove highlight |
| `--replay-scrubber-h` | `4px` | Scrubber track height (idle) |
| `--replay-scrubber-h-hover` | `6px` | Scrubber track height (hover/drag) |
| `--replay-scrubber-head` | `12px` | Diamond head size on scrubber |
| `--replay-frame-fps-1x` | `8` | Default frames-per-second at 1× speed |
| `--replay-newchip-bg` | `#1C1D20` (dark across themes) | "+N new" floating chip background |
| `--replay-group-fill-light` | `#FFF8EE` | Sub-agent group node interior (light) |
| `--replay-group-fill-dark` | `#2A1F0F` | Sub-agent group node interior (dark) |

### Components — additions

#### `ReplayShell`
Top-level wrapper for Replay mode in the center pane. Owns the playback Zustand
store (`useReplayStore` — `currentFrame`, `isPlaying`, `speed`, `selection`,
`view: 'timeline' | 'graph'`, `bookmarks`, `searchQuery`, `breadcrumb[]`,
`autoFollow`). Composes `ModeTabs` + `ReplayToolbar` + (`TimelineView` |
`GraphView`) + `TimeRuler` (reused).

#### `ModeTabs`
36 px strip at the top of the center pane. Two tabs: `Swimlane` and `Replay`.
Active tab gets `--accent` text on `--accent-soft` rounded fill. When a
breadcrumb stack is active (cross-session navigation), this strip is replaced
by the `Breadcrumb` component until popped to root.

#### `ReplayToolbar`
40 px high. Left → right: `PlaybackControls` (◀◀ ▶/❚❚ ▶▶) → `Scrubber` (flex)
→ `SpeedSelector` → view toggle (`▣ Timeline | ⊡ Graph`) → density chips
(timeline only) → search icon → bookmark icon → live pill (live sessions only).

#### `PlaybackControls`
Compound: 22 px square step buttons + 32 px primary play/pause. Play state =
`--accent` filled triangle on white; pause state = white background with
`--accent` outline + `❚❚` glyph.

#### `SpeedSelector`
Segmented control: 5 pills `0.5× / 1× / 2× / 4× / 8×`, each 30–34 px wide,
22 px tall. Active = `--accent-soft` fill + `--accent` text. Keyboard: `1`–`5`.

#### `Scrubber`
Horizontal track that grows on interaction (4 → 6 px tall). `--accent` fill
to playhead position; `--gray-3` background. 12 px diamond head visible on
hover/drag. Drag updates `currentFrame` in real time. Bookmarks render as
6 px ★ glyphs in `--warn` at their wall-clock x. On hover/drag, a 280 × 36 px
ghost-row preview pops above the scrubber showing the hovered frame's
KindIcon + summary.

#### `Playhead`
Logical concept exposed visually two ways:
- In `TimelineView`: a 2 px `--accent` left-edge strip + `--bg-row-selected`
  background fill on the current row.
- In `GraphView`: a 2 px outer ring (`--focus-ring`) + 12 px `--accent @ 25%`
  outer halo on the current node (single-layer, not multi-pass).

#### `TimelineView`
Vertical waterfall, virtualized via `react-window` for sessions ≥ 200 spans.
Renders rows top-to-bottom by ordinal index. Auto-scroll-follow keeps the
playhead row in the upper third of the viewport during play. Density modes
via `[ ]` (compact / default / roomy).

#### `TimelineRow`
One span per row. Composition: `[IndentBracket gutter] [+offset, mono] [KindIcon
16 px] [KIND label, micro] [summary, body] [duration bar, right edge]`. States:
default, hover (`--bg-row-hover`), selected (`--focus-ring` inset), playhead
(`--bg-row-selected` fill + 2 px `--accent` left strip — can coexist with
selected state on the same row). Future rows get `data-future` attribute; CSS
applies `opacity: 0.35` via single class on canvas root.

#### `IndentBracket`
SVG bracket gutter for sub-agent depth. 1 px hairline `--replay-bracket-color`,
glyphs `╭ │ ╰` at depth-start / depth-mid / depth-end rows. Per-depth opacity
step: 70% → 55% → 40% → 25% (depths 1–4). Maximum rendered depth in timeline
view is **4**; deeper levels render with the gutter capped at 4 indents and
a `↳ +N` chip on the row, plus a one-time toast suggesting Graph view.

#### `DurationBar`
60 × 4 px right-edge pill, fill proportional to `duration / sessionMaxDuration`.
Color: `--text-tertiary` default, `--state-error` if `bash.exitCode != 0`,
`--warn` if `duration > 10s`. Numeric label inside if width permits, else to
the left. Hidden in compact density.

#### `GraphView`
React Flow canvas with `nodesDraggable={false}` and viewport culling. Two-pass
Dagre layout: child spans inside each `subagent_dispatch` group get an inner
Dagre pass; outer DAG places groups (treated as single nodes) via outer Dagre.
Falls back to single-pass with `nodesep: 12` if two-pass exceeds AC9's 400 ms
budget. Includes React Flow `<MiniMap>`, `<Controls>`, `<Background>` (dotted)
with custom palettes from our tokens.

#### `KindNodeCard`
Per-kind React Flow node component. Maps `Span.kind` → React Flow node
component using the canonical kind→color/shape table:
- Conversation kinds (`user_message`, `assistant_text`, `assistant_thinking`):
  280 × auto rounded rect (60–120 px tall), preview text truncated to 80 chars.
  `assistant_thinking` gets a dashed border in `--text-tertiary`.
- Tool-call kinds (`bash`, `file_*`, `grep`, `glob`, `web_*`, `tool_other`):
  200 × 44 px capsule, KindIcon left, name center, status dot right.
- `mcp_tool_call`: 220 × 44 px capsule with `--kind-mcp` (teal) accent stripe
  on the left edge.
- `skill_invoke`: 180 × 100 px **diamond** card (rotated rounded rect with
  inverse-rotated content), `--kind-skill` (violet).
- `subagent_dispatch`: header chip + group container (see `SubagentGroup`).
- `subagent_return`: 160 × 36 px small capsule with hollow KindIcon.
- `hook_fired`: 140 × 80 px **triangle** card, `--kind-hook` (pink).
- `unknown`: 100 × 32 px small hollow circle node.

#### `EdgePath`
React Flow edge component, three styles:
- Solid 1 px `--border-strong`: temporal main-thread spine.
- Dashed 1 px `--kind-subagent` (orange): dispatch ↔ child fork/join.
- Dotted 1 px `--kind-mcp` (teal): tool_use ↔ tool_result correlation
  (toggle-controlled, default off).

Edges adjacent to the playhead node get a 1.5 px stroke bump.

#### `SubagentGroup`
React Flow group node (`type: 'group'` with `parentNode` relation on children).
Bordered region containing all child spans. Border: 1 px dashed
`--kind-subagent` at depth-stepped opacity. Header: 24 px sticky to top with
`--accent-soft` fill, label `⎇ <agentType> — N spans`, chevron for collapse.
Collapsed state renders as a single capsule. No depth cap in graph view.

#### `NodeDetailDrawer`
420 px right-pane drawer that replaces the SessionList right-pane content while
in Replay mode. Header (sticky, 56 px) shows KindIcon + KIND label + close
button on top row, and frame number / wall-clock / relative offset / duration /
optional token chip on the second line. Body is a per-kind `<NodeBody kind={…}>`
component, extracted from `SpanRow` and extended with per-kind upgrades for
`file_edit` (DiffViewer), `mcp_tool_call` (McpExchangePanel), `subagent_dispatch`
(with cross-session jump button), `bash` (terminal-styled with collapsible
sections).

#### `DiffViewer`
Wrapper around `react-diff-viewer-continued` (BSD, lazy-imported on first
`file_edit` drawer open). Side-by-side default; toggle to inline via header
chip. Line numbers ON. Word-level diff ON (`compareMethod="diffWords"`).
Syntax highlighting via Prism, language detected from file extension.
Backgrounds: `--replay-diff-add-bg` / `--replay-diff-remove-bg` for line
gutters; `--replay-diff-word-add-bg` / `--replay-diff-word-remove-bg` for
word-level inner highlights. For `replaceAll: true`, each replacement renders
as its own hunk with a header chip `Replacement N of M`. For diffs > 2000
lines, only changed hunks ± 3 context lines render initially with a
`Show full file` toggle.

#### `McpExchangePanel`
50/50 horizontal split. Left = `args` JSON tree (collapsible). Right = `result`
JSON tree (collapsible). Each pane has its own scroll, header with copy-to-
clipboard icon, ok/fail badge in the panel header. Uses `react-json-view-lite`
or a 30-LoC custom JSON tree (Dev's call).

#### `BashOutputPanel`
Terminal-style command display:
- Command in `--font-mono`, `--bg-code` background, full-width row.
- Three collapsible sections: `▼ stdout` (open by default), `▶ stderr`, `▶ exitCode`.
  Each shows a count chip (`stdout · 142 lines`).
- Output rendered in `--font-mono` with `ansi-to-html` for ANSI escape codes.
- Long output (> 500 lines) virtualized.
- Exit code badge: `0` → `--state-live`, non-zero → `--state-error`,
  `"timed out"` → `--state-waiting`.

#### `SearchBar`
Triggered by `/` or `⌘F`. Slides down 340 px wide overlay below the toolbar.
Live filter, 80 ms debounce. `Aa` toggle for case sensitivity, `.*` toggle for
regex. Match count visible. Result list inline (max 50 visible, scrollable):
each result row shows KindIcon + frame number + 2-line snippet with match
substring underlined and filled in `--replay-search-match-bg`. `↑/↓` cycle
results, `Enter` jumps playhead, `Esc` closes overlay (matches stay highlighted
until next search or `⌘F + Esc`). All matched frames get a `--accent`
left-edge tick on the scrubber track.

#### `BookmarkPin`
6 px ★ glyph in `--replay-bookmark-color` (warn). Renders on the scrubber
track at bookmark wall-clock positions. Right-click opens context menu:
`Jump here / Remove / Edit label`. Bookmarks persist via `localStorage` keyed
`agent-viz.bookmarks.<sessionId>`.

#### `BookmarkList`
Compact panel opened by `⇧B` or the toolbar star icon. Each row: ★ + frame
number + auto-label + optional 1-line note (inline-editable). Click to jump.

#### `LivePill`
80 × 24 px pill in toolbar, visible only on live sessions. States:
- `LIVE — auto`: `--state-live` filled bg, white text, dot pulses 1.5 s.
- `LIVE — manual`: white bg, `--state-live` dot, gray text.
Toggled by `L`. Auto-state auto-advances `currentFrame` to the latest span
on every `onSessionUpdated` event.

#### `NewSpansChip`
Floating bottom-right chip when in live-manual mode and new spans have arrived.
`--replay-newchip-bg` background, white text: `+N new · Snap to live ↩`.
Click or `S` to snap.

#### `Breadcrumb`
Replaces `ModeTabs` when a cross-session navigation stack is active. Shows
`← parent / dev / pm` with each crumb clickable to pop back to that level.
`Backspace` pops one level. When stack is empty, returns to `ModeTabs`.

#### `SnapToPlayheadChip`
28 px floating pill bottom-right of the timeline canvas when the user has
scrolled away from the playhead. Label `↩ Snap` in `--accent`. `S` keystroke
or click re-centers.

### Reused components from existing system

- `KindIcon` — used in TimelineRow, KindNodeCard, NodeDetailDrawer header.
- `SubLaneBracket` — adapted into `IndentBracket` for vertical waterfall use
  (the swimlane version was horizontal). Same color, same hairline weight,
  same orange palette.
- `TimeRuler` — same component, same tokens, used unchanged at the bottom
  of the Replay canvas.
- `PartialParseBanner` — reused for the partial-parse state.
- `EmptyState` — reused for the empty-session state.
- `Tooltip` — reused for hover labels on toolbar controls.
- `KbdHint` — used in the footer hint bar (contextual hints update by mode).
- `Badge` — used in the LivePill (variant of the `live` pulsing dot).
- All density tokens (`--lane-h-compact|default|roomy`) and motion tokens
  (`--motion-micro|standard|expressive`) are reused identically.

### Replay keyboard shortcuts (additions to global table)

| Key | Action | Mode |
|---|---|---|
| `Space` | Play / pause | Replay |
| `←` / `→` | Step back / forward 1 frame | Replay |
| `Shift+←` / `Shift+→` | Jump 10 frames | Replay |
| `Home` / `End` | Jump to first / last frame | Replay |
| `1`–`5` | Speed presets (0.5×, 1×, 2×, 4×, 8×) | Replay |
| `T` | Toggle Timeline ⇄ Graph view | Replay |
| `/` or `⌘F` | Open search overlay | Replay |
| `B` | Bookmark current frame | Replay |
| `⇧B` | Open bookmark list | Replay |
| `L` | Toggle live auto-follow | Replay (live sessions only) |
| `S` | Snap to playhead (when scrolled) | Replay |
| `F` | Fit-to-viewport | Replay (Graph) |
| `Z` | Zoom-to-selection | Replay (Graph) |
| `⌘B` | Toggle drawer visibility | Replay |
| `Esc` | Close overlay → drawer → exit Replay → unselect (cascading) | Replay |
| `Backspace` | Pop one level off cross-session breadcrumb stack | Replay |

### Notes on what we did NOT add

- No new color tokens — the canonical kind palette covers every replay surface.
- No new typography tokens — `--type-mono-sm` covers the relative-time column;
  `--type-micro` covers KIND labels; `--type-body` covers summaries.
- No new motion tokens — `--motion-micro` and `--motion-standard` cover all
  Replay animations.
- No new shape primitives in `Dot` — graph nodes use their own component
  family (`KindNodeCard`); the `Dot` from swimlane stays unchanged.

---

## Iteration 2 — Animated Flow extensions (NEW — replay-node-graph iter-2, 2026-04-27)

The Animated Agent Flow canvas (now Replay's default view, accessed at app
launch) introduces a dark-teal canvas form factor with 4 fixed lane columns,
glowing nodes, traveling-particle edges, and a camera that follows the active
transition. This section extends — does not replace — Iter-1's replay tokens
(those still drive the Timeline `T` and Graph `G` views, which iter-2
preserves verbatim).

### Iter-2 tokens (replay-flow specific)

| Token | Value (light → dark) | Use |
|---|---|---|
| `--replay-canvas-bg` | `#08191D` → `#0A1F24` | FlowCanvas background (dark-teal both themes; this is intentionally one of the only surfaces that does not honor light mode — the canvas is dark by spec, with light-mode chrome around it) |
| `--replay-lane-divider` | `rgba(122,183,194,0.18)` | 1 px vertical hairline between lanes |
| `--lane-label-color` | `#7AB7C2` (both) | USER INPUT / MAIN AGENT / REASONING / TOOLING column labels at top |
| `--lane-user` | `--accent` (cyan) | USER INPUT lane accent / 2% wash |
| `--lane-main` | `--kind-mcp` (teal) | MAIN AGENT lane accent / 2% wash |
| `--lane-rsn` | `--kind-skill` (violet) | REASONING lane accent / 2% wash |
| `--lane-tool` | `--warn` (amber) | TOOLING lane accent / 2% wash |
| `--replay-glow-active` | `<kind-color> @ 35%`, blur 30 px | Drop-shadow glow on active node |
| `--replay-opacity-past` | `0.25` | Past nodes' opacity on FlowCanvas (lower than iter-1's 0.35 because canvas density is lower) |
| `--replay-fade-in-duration` | `400ms` | Future-node fade-in window starting 600 ms before activation |
| `--replay-pulse-duration` | `1600ms` | Active concentric ring cycle |
| `--replay-camera-pan-duration` | `200ms cubic-out` | Camera auto-pan animation |
| `--replay-band-open-duration` | `400ms cubic-out` | Sub-band height-grow / collapse |
| `--edge-call` | `--kind-mcp` (cyan) | MAIN → TOOLING edge |
| `--edge-result` | `--success` (green) | TOOLING → MAIN edge (ok) |
| `--edge-result-fail` | `--danger` (red) | TOOLING → MAIN edge (failed) |
| `--edge-reason` | `--kind-skill` (violet) | MAIN ↔ REASONING edge |
| `--edge-user` | `#64D2FF` (light cyan) | USER → MAIN edge |
| `--edge-dispatch` | `--kind-subagent` dashed | MAIN → sub-band first child |
| `--edge-return` | `--kind-subagent` dashed | sub-band last child → MAIN |
| `--edge-default` | `--border-strong @ 50%` | Same-lane consecutive |
| `--edge-active-stroke` | `1.5px` + 4 px drop-shadow | Active edge weight bump |
| `--particle-lead` | `--accent`, r=5, opacity 1.0 | Lead head of triple-tail |
| `--particle-mid` | `--accent @ 70%`, r=3, opacity 0.6 | Mid tail |
| `--particle-tail` | `--accent @ 40%`, r=2, opacity 0.3 | Trailing tail |
| `--particle-cycle` | `0.8s / playbackSpeed` | Animation cycle (scales with speed) |
| `--kind-skill-replay` | `#CB75F4` | Warmer violet that hits 5.1:1 contrast on `--replay-canvas-bg` (replay-only override of `--kind-skill`) |
| `--kind-user-fill` | linear-gradient(`--accent` 22% → 8%) | user_message node fill |
| `--kind-main-fill` | linear-gradient(`--kind-mcp` 22% → 8%) | assistant_text node fill |
| `--kind-think-fill` | linear-gradient(`--kind-skill` 22% → 8%) | assistant_thinking node fill |
| `--kind-subagent-fill` | linear-gradient(`--kind-subagent` 22% → 8%) | dispatch / return node fill |
| `--kind-file-fill` | linear-gradient(`--accent` 18% → 6%) | file_* node fill |
| `--kind-bash-fill` | linear-gradient(`--text-primary` 14% → 4%) | bash node fill |
| `--current-step-panel-w` | `380px` | Right panel width |
| `--current-step-header-h` | `72px` | Right panel header (taller than iter-1's 56 to fit edge-label sentence) |
| `--mini-timeline-strip-h` | `40px` | Bottom strip height |
| `--lane-label-strip-h` | `32px` | Top lane-labels strip height |
| `--flow-node-radius` | `--radius-lg` (12px) | Standard rounded-rect radius for FlowNode |
| `--flow-cluster-chip-h` | `18px` | TOOLING lane cluster chip (FILE, SHELL, MCP…) height |

### Iter-2 components (FlowCanvas family)

#### `FlowCanvas`
Top-level renderer for the animated flow. **Canvas 2D** for nodes + edges
(performance: ~200 simultaneous nodes at 60 fps where React Flow stalls at
~80), **SVG overlay** for `<animateMotion>` particles on bezier paths.
Composes `LaneLabelStrip` (top, fixed during pan), `LaneColumn` ×4 (background
washes), `FlowNode` instances (one per visible span), `EdgeWithParticles`
(active + adjacent), and the camera transform. Subscribes to `useReplayStore`
for `currentFrame`, `isPlaying`, `speed`, `selection`, `cameraOffset`. RAF
loop at 60 fps, throttles to 30 fps when `isPlaying === false` and no
animations are mid-flight.

#### `LaneColumn`
Vertical band at one of 4 fixed x-fractions (18% / 32% / 18% / 32%). Background
2% wash of its accent token. Subscribes to nothing — pure presentational.
Lane assignment of nodes is data-plane: `getLaneForKind(kind) ∈ {user, main,
reason, tool}`.

#### `LaneClusterChip`
Small `--type-micro` pill rendered at the top of the TOOLING lane when ≥ 2
nodes from the same cluster (FILE / SHELL / SEARCH / MCP / SKILL / HOOK / WEB
/ OTHER) are within the visible camera frame. Color = cluster color. Fades in
/ out over 200 ms. Pure visual key — does not affect layout.

#### `FlowNode` (per-kind variant)
Single React component, renders to Canvas 2D via `drawFlowNode(ctx, node)`.
Per-kind shape table (rounded rect default; diamond for `skill_invoke`;
triangle for `hook_fired`). Content stack: badge row (KindIcon 14 px + kind
shorthand + step ordinal) → primary line (32-char truncated summary) →
optional secondary line (default+ size only). State-driven layers: past dim
(0.25), active glow + pulse, future fade-in (0 → 1 over 400 ms starting 600 ms
pre-activation), selected outset ring, hover halo. Reduced-motion: pulse →
static ring; fade-ins → snap.

#### `ActivePulse`
Concentric ring drawn around active node only. SVG `<circle>` with
`@keyframes pulse-ring` (`scale 1 → 1.15`, `opacity 0.4 → 0`, 1.6 s
ease-in-out infinite). Single layer (not multi-pass — performance gate from
iter-1 still applies). Color inherits node's kind color.

#### `EdgeWithParticles`
Renders one bezier edge in Canvas 2D + (when active) an SVG overlay
`<g>` containing 3 `<circle>` elements with `<animateMotion>` along the same
bezier path, with `begin` offsets `0s / -0.15s / -0.3s` and shared `dur`
`var(--particle-cycle)`. Color by edge token (call/result/reason/etc.).
Active edge bumps to 1.5 px stroke + 4 px drop-shadow blur in own color.

#### `CurrentStepPanel`
Right-side 380 px panel, replaces iter-1's NodeDetailDrawer position when
in Replay mode. Header (72 px sticky): edge-label sentence (`Agent Receive ·
main agent → assistant`) + step ordinal + meta line + breadcrumb (when
nested). Body: **`<NodeBody kind={...} span={...} />`** — the same component
iter-1 ships, lifted out of the drawer wrapper. Footer (56 px): italic
"Visual system" caption explaining the fade/glow/camera language. Collapsible
to 0 with `\` (preserves footer hint visibility).

#### `MiniTimelineStrip`
40 px bottom strip with three rendering tiers based on frame count:
- ≤ ~400 frames: 2 px ticks per frame, 1 px gap, kind-color.
- ~400 → ~1200 frames: adaptive bucketing — adjacent same-kind frames merge
  into wider ticks with `· N` count label.
- ≥ 1200 frames: 4-band density heatmap (USER / MAIN / REASN / TOOL rows,
  8 px each), saturation = local frame density.
Always overlays: search match ticks (`--accent` 50% alpha), bookmark ★ glyphs
(`--warn`), playhead vertical line (`--accent`), hover tooltip, click-to-scrub.

#### `AgentFlowToolbar`
40 px toolbar above FlowCanvas. Left → right:
- `❚❚ / ▶` Pause/Play (32 px, primary, `--accent` fill when paused)
- `↻` Restart (28 px, key `0`)
- `⊕` Reset View (28 px, key `R`)
- `SpeedSelectorV2` segmented: `0.25× · 0.5× · 1× · 2× · 4× · 8×` (keys `1`–`6`)
- ScrubBar with hover-scrub tooltip (mandatory now, was nice-to-have iter-1)
- View toggle `▣ Flow · ▦ Timeline · ⊡ Graph` (keys `F` / `T` / `G`)
- Search (`/`), Bookmarks (`B`), `\` panel collapse, `[` `]` density, LIVE pill

#### `SpeedSelectorV2`
Extends iter-1's `SpeedSelector` with two new pills (`0.25×` for first-time
viewers and `8×` confirmed). Active = `--accent-soft` fill + `--accent` text.
Same keyboard model: `1`–`6`.

#### `LaneLabelStrip`
32 px strip at top of FlowCanvas, fixed (not affected by camera transform).
4 column labels: USER INPUT · MAIN AGENT · REASONING · TOOLING in
`--lane-label-color`, `--type-micro`, uppercase, letter-spacing 1.4. Lane
divider hairlines extend down through the canvas.

#### Reuse from iter-1
`KindIcon`, `NodeBody` (and all 19 per-kind body components),
`DiffViewer`, `McpExchangePanel`, `BashOutputPanel`, `SubagentDispatchBody`,
`Breadcrumb`, `SnapToPlayheadChip`, `BookmarkPin`, `SearchBar`, `LivePill`,
`NewSpansChip`, `ModeTabs`, `TimeRuler` (in T view), `TimelineView`,
`TimelineRow`, `IndentBracket`, `GraphView`, `KindNodeCard`, `EdgePath`,
`SubagentGroup`. The only iter-1 component visually deprecated for the Flow
view is `NodeDetailDrawer` (replaced by `CurrentStepPanel`); it remains alive
for `T` and `G` views.

### Iter-2 keyboard additions

| Key | Action | Mode |
|---|---|---|
| `⌘1` | Switch app to Replay tab | Global |
| `⌘2` | Switch app to Swimlane tab | Global |
| `F` | Switch Replay to Flow view (default) | Replay |
| `T` | Switch Replay to Timeline view (iter-1) | Replay (was a toggle in iter-1; now distinct) |
| `G` | Switch Replay to Graph view (iter-1) | Replay (was the other toggle position; now distinct) |
| `0` | Restart playback to frame 0 | Replay |
| `1`–`6` | Speed presets `0.25× / 0.5× / 1× / 2× / 4× / 8×` | Replay (extended from iter-1's 1–5) |
| `R` | Reset camera (re-engage auto-pan, zoom 1.0×) | Replay (Flow) |
| `Z` | Zoom out to fit all nodes | Replay (Flow) |

### Iter-2 accessibility notes

- Lane labels are `<h2>` with `aria-level="2"`, providing screen-reader outline.
- FlowCanvas root has `role="application"` with `aria-label="Animated agent
  flow replay"`. Active node announced via `aria-live="polite"` throttled to
  1.2 s during play (gentler than iter-1 timeline's 800 ms because Flow shows
  fewer simultaneous events worth narrating).
- `prefers-reduced-motion`: all pulses → static rings; fade-ins → snaps; camera
  pan → discrete jumps; particle cycle clamped to 0 (particles render but
  static at 50% along edge).
- Color-on-bg contrast: see iter-2 design § 10 for full audit. `--kind-skill`
  gets a replay-only warmer variant `--kind-skill-replay` to hit AA against
  `--replay-canvas-bg`.

### Iter-2 motion budget

| Animation | Duration | Easing |
|---|---|---|
| Active concentric pulse | 1.6 s | ease-in-out, infinite |
| Future-node fade-in | 400 ms (starts 600 ms pre-activation) | ease-out |
| Past-node fade-out (after passing) | 250 ms | linear |
| Camera pan to active edge | 200 ms | cubic-out |
| Sub-band open/close | 400 ms | cubic-out |
| Edge particle cycle | `0.8s / playbackSpeed` | linear |
| Cluster chip fade in/out | 200 ms | ease-out |
| View switch (F ⇄ T ⇄ G) | 200 ms cross-fade | ease-out |

### What we deliberately did NOT add

- No new icon library. Lucide still covers all kinds; KindIcon component
  unchanged.
- No new typography tokens. `--type-micro` for kind shorthands, `--type-body`
  for primary line, `--type-meta` for secondary line — all existing.
- No new spacing tokens. 4 px base scale unchanged.
- No new shape primitives in the Dot family. FlowNode is its own component
  family (nodes, not dots) and lives in its own per-kind shape table.
- No multi-pass bloom. Single-layer drop-shadow + concentric ring is the
  whole glow language. Iter-1's "no multi-pass" gate carries forward.

---

## Session-agent-detail extensions (NEW — session-agent-detail iter-1, 2026-04-28)

The single-session **Agent Detail** page (front door of `⌘1` when a session is
selected; replaces the multi-session FlowCanvas only for that surface) introduces
status-bucketed sub-agent cards, a session-wide files-touched panel, and a 40 px
activity mini-strip that retires the dense per-second timeline from the primary
view. The Replay (`⌘1` Animated Flow), Timeline `T`, Graph `G`, and Swimlane
(`⌘2`) surfaces remain unchanged and reachable via `Open in Replay →` actions
on each card.

### Tokens

| Token | Value (light → dark) | Use |
|---|---|---|
| `--state-stuck` | `--kind-subagent` (orange both themes) | STUCK badge dot, sidebar row stripe, card border accent |
| `--state-failed` | `--state-error` (red, alias) | Failed badge dot, card left-edge stripe |
| `--border-hairline-stuck` | `--kind-subagent` @ 35% | Card border for STUCK cards |
| `--border-hairline-failed` | `--state-error` @ 40% | Card border for FAILED cards |
| `--card-bg-stuck` | `--kind-subagent` @ 4% | Optional subtle wash on STUCK card body |
| `--detail-card-h-default` | `124px` | Default sub-agent card min-height |
| `--detail-card-h-compact` | `56px` | Compact variant (< 720 px center) |
| `--detail-card-radius` | `--radius-lg` (10 px) | Card corner radius |
| `--detail-card-pad` | `--space-4` (16 px) | Card internal padding |
| `--detail-card-gap` | `--space-3` (12 px) | Vertical gap between cards |
| `--rollup-bar-h` | `40px` | Sub-agent rollup bar height |
| `--rollup-chip-h` | `24px` | Rollup pill chip height |
| `--header-session-h` | `64px` | Session header height |
| `--main-agent-strip-h` | `72px` | Main-agent strip height |
| `--mini-strip-h` | `40px` | Activity mini-strip height (replaces dense timeline) |
| `--mini-strip-row-h` | `8px` | Per-sub-agent row inside the mini-strip |
| `--mini-strip-window-s` | `60` | Time window in seconds |
| `--sidebar-tabs-h` | `36px` | Sidebar lifecycle-tab strip height |
| `--sidebar-tab-radius` | `--radius-sm` (4 px) | Tab pill radius (square-ish, distinct from rollup pills) |
| `--files-row-h` | `28px` | Files-touched panel row height |
| `--files-op-chip-h` | `16px` | Op chip height |

No new color palette entries — all references map to existing palette tokens.
No new typography. No new motion tokens — reuses `--motion-micro` and
`--motion-standard`. The `pulse-soft` keyframe is reused for loading skeletons.

### Components — additions

#### `SidebarTabs`
36 px strip at the top of the 240 px sidebar. Three pill tabs `Active N · Idle N
· Ended N`, default selection `Active`, persisted in
`localStorage['agent-viz.sidebar.tab']`. Active tab fills with `--accent-soft` /
`--accent`; inactive tabs `--bg-panel` / `--text-secondary`. Counts in `--type-
micro` chips that pulse once on increment. Empty tab shows a 1-line affordance
(`"No active sessions — run claude in a terminal."`). Tab switch fades the row
list in 1 frame (≤ 16 ms). Keyboard: `1` / `2` / `3` switch tabs.

#### `AgentDetail`
Top-level center-pane composition rendered when a session is selected at `⌘1`.
Replaces `FlowCanvas` (which remains the unselected default). Composes
`SessionHeader` + `MainAgentStrip` + `SubAgentRollup` + virtualized list of
`SubAgentCard` + `FilesTouchedPanel` + `ActivityMiniStrip`. Subscribes to
`useReplayStore.selectedSessionId` (extend, don't fork).

#### `SessionHeader`
Sticky 64 px. Line 1: derived title (`--type-title`) + status `Badge` + quiet
`Open in IDE` link (Tauri `shell.open` on cwd). Line 2: cwd · branch · duration
· model · `12.4k in / 3.1k out` token counts in `--type-mono-sm`. Re-renders
within 1 frame on `onSessionUpdated`; counter changes pulse the changed numeral
only via `--motion-micro` opacity step (no width shift — pre-allocate 6-ch slot).

#### `MainAgentStrip`
72 px panel, `--bg-panel`, `--radius-lg`, 1 px `--border-hairline`. Top-left
`MAIN AGENT` micro-label + status `Badge`. Body: italic intent (more recent of
`last user_message` or `last assistant tool_use description`). Counter line
(spans · files · tokens). Click → deep-link to `⌘1` Animated Flow at frame 0.

#### `SubAgentRollup`
Sticky 40 px filter bar beneath the header. 4 visible buckets via
`KindFilterChip` (active / done / stuck / failed). Idle bucket collapsed into
a `⋯ N idle` overflow link on the right when count > 0. Click chip → cards
below filter; click again clears (single-bucket only this iter). `aria-live="polite"`
announces count changes throttled to once per 2 s. Right edge: `N total` sanity
indicator.

#### `SubAgentCard`
124 px default min-height. `--bg-panel`, `--radius-lg`, 1 px `--border-hairline`
(or `--border-hairline-stuck` / `--border-hairline-failed`). Composition:
- Header row: status `Badge` + `agentType` chip (`--font-mono` `--type-micro`)
  or `subagent #N` ordinal + elapsed time right-aligned.
- Title: `--type-body` weight 500, 1 line, ellipsis. Tooltip for full text.
- Counters: `--type-meta` `--text-secondary`. STUCK appends `· NO ACTIVITY Xm Ys`
  in `--state-error`.
- Files mini-list: top 3 paths, left-ellipsised `--type-mono-sm`, op chip,
  count. `+ N more →` expands `FilesTouchedPanel`.
- Action row: `Open in Replay →` (always); `Why stuck?` right-aligned (STUCK only).

STUCK transition fires a single-shot 200 ms opacity-+-scale pulse on the card
border, then settles to `--border-hairline-stuck`. No sustained pulse — the
red `NO ACTIVITY` ticking text is the sustained signal. FAILED card adds a
4 px `--state-error` left stripe and an `Exit: <error message>` line below the
title in `--state-error` `--type-meta`.

#### `SubAgentCardCompact`
Single-line 56 px variant for center pane width < 720 px.
`[badge] [title — 1 line ellipsis] [+files chip] [→]`. Inspection happens by
clicking through to Replay.

#### `FilesTouchedPanel`
Inline collapsible panel beneath the cards. Default-open ≤ 10 files, collapsed
default > 10; state persists per session in `sessionStorage`. Header:
`▾ FILES TOUCHED (N)` + optional `Group by agent` dropdown (default off — flat
list sorted by `lastAt` desc). Each row: `--type-mono-sm` left-ellipsised path,
op chip (`--type-micro`, `--bg-code`, color by op), count, `by <agent>`,
relTime, `↗` reveal-in-Finder icon. Click row → `revealItemInDir`; on
unsupported, degrade silently to copy-path-to-clipboard with a 1.5 s tooltip.

#### `ActivityMiniStrip`
40 px pinned-bottom strip; replaces the dense per-second timeline in the
primary view. Up to 4 horizontal rows: `main` always on top, then up to 3
sub-agents (one row each). Above 4 sub-agents the sub-agents merge into a
single `subs` row. 60 s window anchored at `now`. Dot color from canonical
kind palette; dot size fixed at `--dot-size-sm`. Hover → `Tooltip`; click →
`Open in Replay → at frame N`. `role="img"` with `aria-label` summarising
recent activity.

### Component extensions

- **`Badge`** gains two new variants:
  - `stuck` — `--state-stuck` dot, label color `--state-stuck`, no pulse.
  - `failed` — `--state-failed` dot, label color `--state-failed`, no pulse.
  Sustained pulse remains reserved for `live` and `waiting`. The single-shot
  STUCK transition pulse lives on the *card border*, not the badge.

- **`Row`** (sidebar variant): adds an `agent-viz.row.titleSource` data
  attribute (`first-message` | `cwd-basename` | `id-short`) so the hover
  Tooltip can explain which fallback produced the title.

### Keyboard additions

| Key | Action | Mode |
|---|---|---|
| `1` / `2` / `3` | Switch sidebar tab Active / Idle / Ended | Sidebar focused |
| `Enter` | Sidebar → focus center pane card list | Sidebar focused |
| `Enter` | Open selected card in Replay | Center pane (card focused) |
| `f` | Focus / expand FilesTouchedPanel | Center pane focused |
| `Esc` | Cascading: clear card selection → clear rollup filter → blur to sidebar | Center pane |

### What we deliberately did NOT add

- No new typography. `--type-body`/`--type-meta`/`--type-micro`/`--type-mono-sm` cover everything.
- No new motion tokens. STUCK pulse uses `--motion-standard`; counter pulses use `--motion-micro`.
- No new shape primitives. Status badges use the existing dot+label pattern; rollup chips reuse `KindFilterChip`.
- No multi-pass glow / bloom. STUCK pulse is single-layer opacity + scale.
- No persistent right-side files panel — Q-DESIGN-2 ships inline only; side-rail variant deferred.

---

## Iteration 3 — Step Inspector & DOM-Flow extensions (NEW — replay-node-graph iter-3, 2026-04-28)

The iter-2 FlowCanvas painted empty rectangles in the real Tauri shell because Canvas2D silently rejects `var(--*)` color strings, and the right `CurrentStepPanel` had no titled chrome / actions / context affordances. Iter-3 redraws the on-screen surface as DOM-nodes-over-Canvas2D-lane-bands, replaces the right panel with a real **STEP INSPECTOR**, and moves the mini-timeline to a top-of-page **SCRUB MAP**. Iter-2 tokens & components are preserved; iter-3 only adds.

### Iter-3 tokens

| Token | Value | Use |
|---|---|---|
| `--inspector-bg` | `--bg-panel` | Right inspector zone background (alias; lets future themes diverge) |
| `--inspector-title-h` | `32px` | Title bar height ("STEP INSPECTOR") |
| `--inspector-id-card-h` | `88px` | Identity card minimum height |
| `--inspector-id-card-bg` | `var(--current-kind) @ 8%` | Identity card background — computed per-kind via inline `--current-kind` |
| `--inspector-id-card-border` | `var(--current-kind)` 2px | Identity card 2px left border — computed per-kind |
| `--inspector-section-pad-y` | `8px` | Vertical padding inside ACTIONS / CONTEXT sections |
| `--inspector-action-chip-h` | `28px` | Action chip height |
| `--inspector-action-chip-bg` | `--bg-row-hover` | Action chip default fill |
| `--inspector-action-chip-bg-hover` | `--accent-soft` | Action chip hover fill |
| `--scrub-map-h` | `40px` | Top-of-page scrub map height |
| `--scrub-map-margin-x` | `24px` | Outer horizontal margin for scrub map |
| `--flow-node-stripe-w-default` | `4px` | Left-edge accent stripe width on FlowNode |
| `--flow-node-stripe-w-active` | `6px` | Left-edge stripe width when state=active |

### Iter-3 components

#### `<StepInspector>`
Replaces `CurrentStepPanel` in Flow view. Composes `<StepInspectorHeader>` + `<StepIdentityCard>` + `<NodeBody>` (reused) + `<StepActionsRow>` + `<StepContextRow>`. Width 380px (≥1280px viewport) / 320px (1024–1279px) / drawer (<1024px). Collapsible to 0 with `\`. `role="complementary"`, `aria-label="Step inspector — narrates the current playback step"`.

#### `<StepInspectorHeader>`
32px title bar with literal label `STEP INSPECTOR` (`--type-micro` uppercase, letter-spacing 0.08em, `--text-secondary`). Right-side `⌘\` collapse hint via `<KbdHint>`. 1px hairline below in `--border-hairline`. Never animates — it's the panel's identity statement and must feel rock-solid.

#### `<StepIdentityCard>`
88px kind-tinted card. Background `var(--inspector-id-card-bg)`, 2px left border `var(--inspector-id-card-border)`, `--radius-md`, 4px outer margin (12px inside the panel). Layout (top → bottom):
- Header row: `[KindIcon 16px][KIND label --type-title][step ordinal --type-meta right]`
- Primary line: `--type-body` (mono for paths/cmds), 1-line ellipsis
- Secondary line: `--type-meta --text-secondary`, e.g. `142 ms · ok`

Cross-fades over 200ms (`--motion-standard`) on `currentFrame` change: background-color and border-left-color animate together. `prefers-reduced-motion` clamps to 1 frame. `aria-live="polite"` throttled to 800ms during play.

#### `<StepActionsRow>`
Section labeled `ACTIONS` (`--type-micro --text-tertiary`). Body is a flex-wrap row of `<ActionChip>` instances + always-on `<PrevNextButtons>` docked right. Wraps to 2 rows in worst case (mcp_tool_call: copy args, copy result, prev, next).

Kind-aware chip set (see `02-design.md` § 2.3 of replay-node-graph for full table). All chips are real `<button>` elements with `aria-label` matching visible text.

#### `<ActionChip>`
28px chip, `0 10px` padding, 6px gap (icon · label). Background `--inspector-action-chip-bg`, 1px `--border-hairline`, `--radius-md`. Label `--type-micro` uppercase `--text-body`. Icon 14px in `--accent` for primary verbs, kind-color for kind-specific verbs. Hover → `--inspector-action-chip-bg-hover` + `--accent` text. Focus → 2px `--focus-ring` outset.

#### `<PrevNextButtons>`
Two 28×28 icon-only buttons, docked right in the ACTIONS row. Icon 16px `--text-secondary`. 1px `--border-hairline` always; hover fill `--bg-row-hover`. Keyboard: `←` / `→`. Explicit `aria-label="Previous step"` / `"Next step"`.

#### `<StepContextRow>`
Section labeled `CONTEXT`. Renders:
- Sub-agent breadcrumb (when active step is inside a band): `MAIN ▸ pm ▸ dev` in `--type-micro --text-secondary`, separators in `--text-tertiary`. Each crumb is a `<button>` jumping playhead to that band's dispatch.
- 1-line peek of frame N-1 and N+1: `[arrow][KIND label width 60px in kind-color][summary flex ellipsis][meta right]`. Each row is 20px tall, `--type-meta --text-secondary`. Hover → `--bg-row-hover`. Click → jump playhead one step.

When N-1 or N+1 doesn't exist, the row renders disabled at `--text-tertiary` with the label `start of session` / `end of session`.

#### `<ScrubMap>`
40px full-width strip above the lane canvas. Spans center + inspector zones with 24px outer margin. Replaces iter-2's `<MiniTimelineStrip>` at the top of the page (the underlying 3-tier rendering — per-frame ticks → bucketed → density heatmap — is reused verbatim).

New behaviors vs iter-2's mini-strip:
- Playhead vertical line in `--accent` extends the full strip plus a 1px hairline that drops 6px below into the canvas + inspector top edges (the unifying element).
- Hover preview tooltip (280×72) pops **below** the strip (was above).
- The toolbar's redundant inline scrubber is **removed**; this is the sole scrub surface.

#### `<FlowNode>` (DOM variant)
Absolutely-positioned `<article class="flow-node">` with `data-kind` and `data-state` attributes. Per-state CSS (see `02-design.md` § 1.3). Each instance sets inline `style={{ '--current-kind': KIND_META_HEX[kind] }}` so the kind-tinted gradient and border resolve via CSS. The `drawFlowNode` Canvas2D function from iter-2 is retained as a fallback / for offscreen-render test fixtures, but the on-screen renderer is this DOM component.

### Iter-3 constants (data, not tokens)

#### `KIND_META_HEX`
Literal-hex mirror of `KIND_META.color`, sourced from the design system's dark-theme palette. Source of truth for any Canvas2D consumer (lane bands, debug overlays, future minimap). DOM consumers continue to use CSS vars. See `02-design.md` § 1.4 for the full table.

#### `LANE_FILL_HEX`
Promoted from iter-2's anonymous `laneFill()` switch. Named export from `lanes.ts`. Same four hex values: `user #1B2F33`, `main #182B30`, `reason #1A2D31`, `tool #16282D`.

### Iter-3 keyboard additions

| Key | Action | Mode |
|---|---|---|
| `←` / `→` (when inspector focused) | Prev / Next step | Replay (Flow) |

(All other Replay shortcuts unchanged from iter-2.)

### Deprecated for Flow view

- `CurrentStepPanel` — replaced by `<StepInspector>`. Kept only if QA needs the old surface for regression diff; otherwise removed.
- Inline `<Scrubber>` *inside `AgentFlowToolbar`* — replaced by `<ScrubMap>` at the top of the page. The `<Scrubber>` component itself remains alive for Timeline (`T`) and Graph (`G`) views which still use the iter-1 toolbar layout.

### What we deliberately did NOT add

- No new color tokens — the canonical kind palette covers everything. `--current-kind` is a CSS custom property *channel*, not a new color.
- No new typography. `--type-title` / `--type-body` / `--type-meta` / `--type-micro` cover all inspector zones.
- No new motion tokens. `--motion-micro` and `--motion-standard` cover all iter-3 animations.
- No multi-pass glow / bloom. The active node's pulse ring + drop-shadow stays single-layer.
- No new shape primitives. FlowNode is the existing rounded-rect component family; only the rendering substrate changes (Canvas2D → DOM).

---

## Perf HUD tokens (dev-only — perf-monitoring iter-1, 2026-04-28)

The Perf HUD overlay is **outside the normal product design system**. It is dev tooling, mounted only when `?perf=hud` is in the URL (with `⌘⇧P` to toggle visibility once mounted). It does not inherit `--bg-panel`, `--type-meta`, or `--radius-lg` because it must visually read as "instrument, not chrome." See `docs/features/perf-monitoring/02-design.md` for the full design.

These tokens live here only so they're discoverable in the audit; component code references them directly without going through a semantic alias layer.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--perf-hud-bg` | `rgba(245,246,248,0.86)` | `rgba(10,11,13,0.82)` | HUD container background (with `backdrop-filter: blur(8px)`) |
| `--perf-hud-fg` | `#1B1C1F` | `#E8E9EC` | Default text + within-budget number |
| `--perf-hud-fg-dim` | `#6B6C72` | `#9A9CA0` | Header hint, micro labels, no-budget rows |
| `--perf-hud-good` | `#1F8A4C` | `#5DD382` | Comfortably under budget (≤ 70%) |
| `--perf-hud-ok` | `--perf-hud-fg` | `--perf-hud-fg` | Within budget (alias) |
| `--perf-hud-warn` | `#A36500` | `#FFD24A` | Over budget ≤ 50% |
| `--perf-hud-bad` | `#C4221C` | `#FF6E62` | Over budget > 50% |
| `--perf-hud-row-flash` | `rgba(0,0,0,0.08)` | `rgba(255,255,255,0.10)` | 1.5 s row highlight on new event |
| `--z-perf-hud` | `9000` | `9000` | z-index — above app chrome, below modals (which reserve 9100+) |

Contrast verified WCAG AA in both themes (warn light 5.7:1, bad light 6.0:1, warn dark 11.8:1, bad dark 5.4:1).

`prefers-reduced-transparency`: `--perf-hud-bg` collapses to opaque `#0E0F11` (dark) / `#F5F6F8` (light) and `backdrop-filter` is disabled. CSS-only.

### Components — additions

#### `<PerfHud />`
Self-contained dev-tooling component. Mounted only when `URLSearchParams.get('perf') === 'hud'`. Imports zero design-system components — the HUD is its own surface. Internally composes `<PerfHudRow />` × ≤10 and `<PerfHudFooterStrip />`. Subscribes to `src/perf/bus.ts` and polls `invoke('get_perf_buffer')` at 1 Hz. State persisted to `sessionStorage['agent-viz.perf-hud.hidden']` for `⌘⇧P` toggle. `position: fixed; right: 8px; bottom: 8px; z-index: var(--z-perf-hud);`.

### Keyboard additions

| Key | Action | Mode |
|---|---|---|
| `⌘ ⇧ P` | Toggle Perf HUD visibility (only when `?perf=hud` is in URL) | Global, dev-only |

### What we deliberately did NOT add

- No new typography token. The HUD's `font: 11px/14px var(--font-mono)` is inline, marking the surface as off-system.
- No new spacing tokens. `--space-2` (8 px) plus inline 4–6 px values cover the entire HUD.
- No new radius. Inline `border-radius: 2px` (deliberately not `--radius-sm`) marks the HUD as not-a-card.
- No new motion tokens. `--motion-standard` covers row flash and footer-strip toggle.
- No drag, no resize, no dismiss-to-pill. URL param is the install affordance; `⌘⇧P` is the visibility toggle. Iter-2 may revisit if dev usage demands it.

---

## Live Flow extensions (NEW — flow-live-activity iter-1, 2026-04-28)

The `⌘1 Flow` tab is reframed from "session replay scrubber" to "live agent
ops cockpit": a main agent strip on top, a horizontal swimlane of
`<LiveAgentTile>` instances for spawned subagents below, and a drag-resizable
files-touched ticker at the bottom. The shipped Replay surface (formerly at
`⌘1`) inherits the dagre + scrubber + Inspector experience verbatim at `⌘2`,
re-headered cosmetically only. This section adds **only** what the live
cockpit needs; the canonical kind palette / shape table / motion tokens /
Inspector chrome / `<NodeBody>` registry / `<FilesTouchedPanel>` /
`<MainAgentStrip>` / `<LivePill>` / `<NewSpansChip>` / `<KbdHint>` are all
reused.

### Tokens

| Token | Value | Use |
|---|---|---|
| `--live-tile-w-default` | `288px` | LiveAgentTile default width (≥ 1280px viewport) |
| `--live-tile-w-compact` | `256px` | LiveAgentTile compact width (1024–1279px viewport) |
| `--live-tile-h` | `168px` | LiveAgentTile height (fixed) |
| `--live-tile-pad` | `--space-3` (12px) | LiveAgentTile internal padding |
| `--live-tile-gap` | `--space-3` (12px) | Gap between tiles in swimlane row |
| `--live-main-strip-h` | `140px` | MAIN AGENT strip height — taller than session-agent-detail's 72px because it carries the active tool slot too |
| `--live-swimlane-h` | `188px` | Subagent swimlane row height |
| `--live-ended-strip-h` | `24px` | Collapsed ended-tile strip |
| `--live-ticker-h-default` | `220px` | Files ticker default height |
| `--live-ticker-h-min` | `120px` | Files ticker min after drag-resize |
| `--live-ticker-h-max` | `40vh` | Files ticker max after drag-resize |
| `--live-ctx-bar-h` | `6px` | Per-tile context bar height |
| `--live-ctx-warn-pct` | `70` | Amber threshold (numeric, consumed by JS for fill color + tick stroke position) |
| `--live-ctx-danger-pct` | `90` | Red threshold |
| `--live-tool-slot-h` | `32px` | Active tool slot row height |
| `--live-tool-slot-stack-max` | `3` | Max in-flight slots before "+N" chip |
| `--live-exit-grace-ms` | `30000` | Exited-tile grace period (ms) |
| `--live-exit-fade-window-ms` | `5000` | Last N ms of grace where opacity ramps 1 → 0.4 linearly |
| `--live-tail-reanchor-ms` | `200` | Swimlane right-edge re-anchor animation |
| `--live-newchip-lifetime-ms` | `2000` | +N-new chip total lifetime (200 in / 1600 hold / 200 out) — matches AC10 |
| `--live-perfhud-reserve-w` | `104px` | Right-padding reserve on last ticker row to avoid PerfHud overlap |
| `--live-perfhud-reserve-h` | `56px` | Bottom-padding reserve in ticker for the same reason |
| `--state-running-glyph-spin-ms` | `1000` | `◐` spinner rotation period for running tool slot |
| `--state-completed-fade-window-ms` | `5000` | `✓` opacity ramp 1 → 0.55 for completed-within-window slot |

No new color palette entries. No new typography. No new shape primitives in
the `Dot` family (tiles are panels, not dots). No multi-pass glow/bloom.
The `pulse-soft` keyframe is reused for the LIVE pill dot.

### Components — additions

#### `<LiveFlowShell>`
Top-level wrapper for `⌘1 Flow`. Composes `<SessionHeader>` (reused) +
`<LiveHeaderBar>` + `<MainAgentLiveStrip>` + `<SubagentSwimlane>` +
(optional) `<EndedTileStrip>` + `<LiveFilesTicker>`. Owns the rAF loop
that drives all `<ActiveToolSlot>` elapsed-time tickers via direct DOM
mutation (out-of-React) so React re-renders only fire on span events,
not on every 100ms tick. Subscribes to a new `useLiveFlowStore`
(reusing `src/replay/store.ts` selection atom per AC31).

#### `<LiveHeaderBar>`
Right-anchored 28px row inside the SessionHeader's row 1. Carries the
`<LivePill>` (extended states) + Pause/Resume button + slot for
`<NewSpansChip>`. Spacebar handler attached at this level when Flow is
focused; toggles pause/resume.

#### `<MainAgentLiveStrip>`
140px panel — taller variant of `<MainAgentStrip>` (session-agent-detail).
Composition: header row (MAIN AGENT label + status `<Badge>`) → active
tool slot (1+, stacks) → model + token line (`opus-4 · 38.4k → 5.1k`)
→ context bar. Click → opens `<NodeBody kind="subagent-live">` for the
main thread.

#### `<SubagentSwimlane>`
Horizontal flex container, `overflow-x:auto`, `scroll-snap-type: x mandatory`,
snaps on `--live-tile-w-default + --live-tile-gap`. Children =
`<LiveAgentTile>` instances. Live tail re-anchors right edge over
`--live-tail-reanchor-ms` (cubic-out). 16px `--bg-panel`-to-transparent
fade-mask on left edge when scrolled. `← N earlier` chip appears when
any tile has scrolled out of view.

#### `<LiveAgentTile>`
288×168px (default) / 256×168 (compact) / full-width (< 1024px viewport)
panel. `--bg-panel`, `--radius-lg`, 1px `--border-hairline`. Composition:
- Header row (28px): agent-type chip (`--font-mono --type-micro`) +
  spawn relative time (`+4.2s`) + status `<Badge>` right.
- Active tool slot(s) (`<ActiveToolSlot>`, 32px each, max 3 stacked,
  then "+N" chip).
- Model + token line (`--type-meta`): `<modelShort> · <inK> → <outK>`.
- Context bar (`<ContextBar>`, 6px) + label (`<usedK> / <maxK> (NN%)`
  in `--type-meta`).

States: default, hover (`--bg-row-hover`), selected
(`--bg-row-selected` + 2px `--accent` left strip), ended (text →
`--text-tertiary`, bar → 1px hairline only, opacity ramp 1 → 0.4 over
last `--live-exit-fade-window-ms` of grace). Failed badge (`--state-failed`
variant on the `<Badge>`) adds a 4px `--state-error` left stripe.

Click → opens Inspector with `<NodeBody kind="subagent-live">`.

#### `<ActiveToolSlot>`
32px row inside a tile. State-driven shape glyph + status text + (when
running) live elapsed-time ticker (100ms tick via shell-owned rAF, direct
DOM mutation). Stacks to a max of `--live-tool-slot-stack-max` slots
before collapsing into a "+N" chip.

State table (color-blind-safe channel multiplexing — shape + motion +
text + color, in that order of dominance):

| State | Shape glyph | Text | Animation | Background |
|---|---|---|---|---|
| `running` | `◐` rotating `--state-running-glyph-spin-ms` linear | `<tool> · 1.4s elapsed` (live ticker) | spinner only | `--bg-row-hover` |
| `just-completed` | `✓` static | `<tool> · 142 ms` | opacity 1 → 0.55 over `--state-completed-fade-window-ms` | none |
| `failed` | `✕` static | `<tool> · failed (exit 1)` | static | `--state-error @ 6%` + 1.5px `--state-error` outline on slot row |
| `awaiting-result` | `◌` hollow | `<tool> · awaiting…` | hollow ring slow-pulse 2.4s | `--state-waiting @ 6%` |

Click → opens Inspector with `<NodeBody kind="inflight-tool-call">` (or
the canonical kind body, with an in-flight banner if still running).

#### `<ContextBar>`
6px tall (`--live-ctx-bar-h`), full-tile-width minus padding.
`--gray-3` track. Fill tinted `--accent` (0–69%) → `--warn` (70–89%) →
`--state-error` (≥ 90%). A 1.5px tick stroke in `--text-secondary`
renders at the threshold transition position (clamped to
`[bar-end-2px, bar-end+2px]` band) so achromatic users see the
threshold without color cues. Unknown context window (model not in
the static table): track renders as 1px hairline only, label reads
`<usedK> / ?` with `?` in `--text-tertiary` italic.

#### `<EndedTileStrip>`
24px (`--live-ended-strip-h`) collapsed row at the bottom of
`<SubagentSwimlane>`. Lists exited subagents as `<agentType> · <relTime>`
chips, separated by 16px gaps, `--type-micro --text-tertiary`. Click a
chip → re-expands a frozen `<LiveAgentTile>` in-place for forensic
inspection. Hidden when zero exited subagents.

#### `<LiveFilesTicker>`
Composition wrapper around `<FilesTouchedPanel>` (extended with
`mode="live"`). Adds the segmented sort control (`last-touched ▾ |
count ▾`) in the header right, the live-window cap (50 visible rows
+ `+N more →` slide-up sheet), and the drag-resize handle on top.
Bottom-right reserves `--live-perfhud-reserve-w` × `--live-perfhud-reserve-h`
no-paint zone for PerfHud overlap (unconditional — no layout shift on
`?perf=hud` toggle). Persists height to
`localStorage['agent-viz.flow.tickerHeight']`.

#### `<LiveTickerResizeHandle>`
4px tall row-resize handle, `--gray-3`, full-width, between
`<SubagentSwimlane>` and `<LiveFilesTicker>` header. Cursor
`row-resize`. Bounds: `--live-ticker-h-min` to `--live-ticker-h-max`.
On window resize, persisted height re-clamped against `--live-ticker-h-max`
(40vh).

### Components — extensions

#### `<LivePill>` — new states
Adds two states beyond `live-auto` / `live-manual`:
- `paused` — `--bg-panel` fill, `--text-secondary` text, 1px
  `--border-strong`. Label: `▣ PAUSED · T-Xs`. The `▣` square glyph
  carries the shape channel (color-blind safety triple: color +
  shape + text).
- `ended` — `--bg-panel` fill, `--text-tertiary` text, 1px
  `--border-hairline`. Label: `■ ENDED`. Filled square glyph.

Both new states are static (no pulse). The 4px square glyph itself is
the third channel beyond color and motion.

#### `<FilesTouchedPanel>` — `mode` prop
Adds `mode: "session" | "live"` (default `"session"` for backwards
compatibility with session-agent-detail). When `"live"`:
- Header gains the segmented sort control.
- Cap of 50 visible rows; overflow opens an inline slide-up sheet.
- Registers `flow.live.files_ticker_repaint` perf marker on every
  render (consumed by PerfHud + `perf-budgets.json`).
- Op-mix glyph row capped at 8 visible glyphs with `+N` suffix.

#### `<NodeBody>` — three new kind extensions
Registered through the existing kind dispatch (no Inspector chrome
fork — AC22). All three live in `src/inspector/bodies/`.

- **`subagent-live`** — opened from a tile click. Composition:
  `<StepIdentityCard>` (kind=subagent_dispatch) + 3-stat aggregates
  strip (input / output / context %) + ACTIVE section (in-flight
  `<ActionChip>` rows) + RECENT timeline (last 8 spans owned by this
  agent, `<TimelineRow>` compact density) + a filtered inline
  `<FilesTouchedPanel>`.
- **`inflight-tool-call`** — opened from a tile's active tool slot.
  Reuses the canonical kind body (e.g., `<BashOutputPanel>`,
  `<DiffViewer>`) with an in-flight banner row (4px `--state-live`
  left stripe + `◐ RUNNING · Xs elapsed · pid <N>`). Body content
  streams as data arrives. On resolution, banner cross-fades to
  `✓ COMPLETED · X ms` over `--motion-standard`; body unchanged
  (no re-mount).
- **`file-touched-live`** — opened from a files-ticker row click.
  Identity card (kind=file_edit, primary=path) + vertical timeline
  of last 10 ops on that path within the live window. Each row is
  a compact `<TimelineRow>` clickable to drill to the canonical
  span body.

### Reuse from existing system

- `<SessionHeader>`, `<MainAgentStrip>`, `<FilesTouchedPanel>`,
  `<Badge>`, `<KindIcon>`, `<KindFilterChip>`, `<EmptyState>`,
  `<Tooltip>`, `<KbdHint>`, `<NewSpansChip>`, `<LivePill>`,
  `<TimelineRow>`, `<DiffViewer>`, `<BashOutputPanel>`,
  `<McpExchangePanel>`, `<StepIdentityCard>`, `<ActionChip>` — all
  used as-is or via the `mode`/extension props above.
- All density tokens, motion tokens, kind palette, kind shape table —
  reused identically.

### Keyboard additions

| Key | Action | Mode |
|---|---|---|
| `Space` | Toggle pause/resume of the live tail | Flow (cockpit focused) |
| `⌘⇧E` | Toggle "freeze exited tiles" (stops the 30s grace fade) | Flow |
| `↑` / `↓` | Move selection between MAIN strip ↔ subagent row ↔ files ticker | Flow |
| `←` / `→` | Move selection within subagent row or files ticker | Flow |
| `Enter` | Open Inspector for the selected tile / row | Flow |
| `Esc` | Cascading: clear selection → clear ticker filter → snap to live → blur to sidebar | Flow |

Spacebar's mapping in Flow does NOT collide with Replay's Space (play/pause)
because the two surfaces are different tabs; Space is always "the dominant
toggle" for the focused tab — consistent mental model.

### Accessibility additions

- Status conveyed via shape (◐ / ✓ / ✕ / ◌ / ▣ / ■) + motion + text +
  color. No information color-only, including the LIVE / PAUSED /
  ENDED pill states.
- Context-bar threshold transitions also marked by a 1.5px tick stroke
  (achromatic discriminability).
- `aria-live="polite"` on a hidden region announces subagent spawn /
  exit, throttled to 1 per 1.5s. Active-tool-slot text changes are
  NOT announced (too noisy).
- `prefers-reduced-motion`: `◐` spinner becomes static; opacity ramps
  clamp to 1 frame; live-tail re-anchor becomes a discrete jump;
  pulse → static.

### What we deliberately did NOT add

- No new color palette entries. Threshold tints for the context bar
  reuse `--accent` / `--warn` / `--state-error`.
- No new typography tokens. `--type-title` / `--type-body` /
  `--type-meta` / `--type-micro` / `--type-mono-sm` cover everything.
- No new shape primitives in the `Dot` family. Tiles are panels, not
  dots; the active-tool-slot's glyphs are text characters (`◐` `✓`
  `✕` `◌`), not new SVG primitives.
- No multi-pass glow / bloom. The single-channel `--state-error`
  outline on failed slots is the strongest visual emphasis we use.
- No new motion tokens. Existing `--motion-micro` / `--motion-standard`
  cover all transitions; new `--state-running-glyph-spin-ms` and
  `--state-completed-fade-window-ms` are component-local timing
  constants, not generalized motion tokens.
- No primary-button style upgrade (the design system still notes
  "no primary button style yet"). The session-ended state's "Open in
  Replay (⌘2) →" CTA reuses the existing `<button>` styling +
  `--accent` text + 1px `--accent` border — flagged as a RISK in
  `02-design.md` § 11. If a true primary-button style lands later,
  this CTA upgrades for free.


---

## Replay-detail-redesign extensions (NEW — replay-detail-redesign, 2026-05-06)

Iteration tightens the `AgentDetail` composition shipped by `session-agent-detail`
and `flow-live-activity`. Two existing components shrink, the rollup gains a
default-active "All" pill + an inline empty-recovery notice, and the strip
gains a last-action breadcrumb. **Zero new color, type, spacing, or motion
tokens** — every visual piece reuses tokens already in this file.

### Component revisions

#### `MainAgentStrip` (revised — was 72 px, now 48 px single-row)

- Height now 48 px (existing `--lane-h-default`); container chrome
  unchanged (`--bg-panel`, 1 px `--border-hairline`, `--radius-lg`,
  `--space-3` horizontal padding).
- Body row removed (`main-agent-intent` no longer rendered — the prompt
  lives in `SessionHeader` only).
- Single row layout: left = `[MAIN AGENT]` micro-label + status `Badge`
  + counter cluster (`<spans> spans · <files> files · <tokens> tok ·
  started <relTime>`); right (flex-1, ellipsises) = `LAST` micro-label
  + `<KindIcon 14px>` + kind label + ` → ` + summary + ` · ` + relTime.
- Counter numerals `--type-meta` `--text-body`; unit labels and middot
  separators `--text-secondary` / `--text-tertiary`. Numeral pulse on
  change uses `--motion-micro` opacity step (existing rule).
- Breadcrumb separator inside the crumb is `→` (single arrow glyph);
  separator before relTime is ` · ` (matches the counter row separator).
- Breadcrumb summary derivation is per-kind (bash → argv 60 chars,
  file_* → workspace-relative path left-ellipsised, subagent_dispatch
  → child agent type, mcp → `<server>.<tool>`, skill → skill name,
  web_* → host + first path segment, conversation → first 60 chars).
  No-data state collapses to `LAST   —` in `--text-tertiary`.
- New child `data-testid`s: `main-agent-counters`, `main-agent-last-action`.
  `data-testid="main-agent-strip"` retained.

#### `SubAgentRollup` (revised — adds "All" + recovery notice)

- Height 40 px unchanged. Sticky behavior unchanged.
- Leading chip is now `All · N` (`data-testid="rollup-all"`,
  `aria-pressed={subAgentStatusFilter === null}`,
  `aria-label="Show all sub-agents"`). It is the **default-active**
  filter on every cold session mount.
- `All` chip uses the canonical `KindFilterChip` recipe — same shape
  and selected-state visuals as bucket chips (`--accent-soft` fill +
  1 px `--accent` border + `--text-primary` label when selected;
  `--bg-panel` + `--border-hairline` + `--text-secondary` when not).
  `All` is intentionally **dot-less** to signal "no status filter."
- Bucket chips visually unchanged, with one refinement: the `stuck`
  bucket dot is rendered as a hollow ring (`--state-error` 1.5 px
  stroke, transparent fill) to distinguish "failed by silence" from
  `failed`'s solid `--state-error` dot. Implemented via
  `data-bucket="stuck"` selector — no new token.
- When `total === 0`, the rollup renders only the `All · 0` chip
  (no bucket chips, no `⋯ idle ▸` overflow).
- Filter resets to `null` on `selectedSessionId` change (per-session
  reset; no carry-over across sidebar selections). Locus is Dev's call;
  contract is observable behavior.

#### `RollupRecoveryNotice` (NEW micro-component — internal to `replay/`)

- Mounts inside `<SubAgentRollup>` (below the chip row, same sticky
  container) when the active non-null filter resolves to 0 cards *and*
  `subAgents.length > 0`. Adds 32 px to the rollup zone for its
  lifetime; never overlaps cards.
- 32 px tall, full rollup-width. Background `--bg-panel`, top hairline
  `--border-hairline`, `--space-3` horizontal padding.
- Body text `--type-meta` `--text-secondary`. Copy:
  `"No sub-agents are <bucket> right now."` (variant per bucket; "have
  failed" replaces "are failed" for grammar). Trailing `right now` is
  load-bearing — names the state as live, not a feature limitation.
- Right-aligned `[ Show all ]` pill button: 24 px h, `--accent-soft`
  fill, 1 px `--accent` border, `--type-micro` `--text-primary` label,
  `--radius-pill`, `--focus-ring` 2 px outset on focus.
- **Auto-recovery interaction**: 200 ms (`--motion-standard`) after
  mount, the filter resets to `null` automatically; the notice fades
  out (`--motion-standard` opacity, then 1 frame layout collapse) and
  cards re-populate. Clicking `[ Show all ]` cancels the timer and
  resets immediately. `prefers-reduced-motion` clamps both transitions
  to 1 frame (the layout reflow remains the meaning).
- `data-testid="rollup-empty-recovery"` on the notice container;
  `data-testid="rollup-empty-recovery-cta"` on the button.
- `aria-live="polite"` on the container, throttled to once per 2 s
  (matches the swimlane policy).

### Component extensions

- **`KindFilterChip`** gains a documented "no-dot" variant: when used
  for a meta-bucket (e.g., `All`) without a status identity, the chip
  renders without a leading dot. Same selected-state recipe; same
  hit-target; same focus ring. No new token.
- **`Badge`** semantics unchanged. The `stuck` variant's in-rollup-chip
  presentation as a hollow ring is a *chip* behavior, not a `Badge`
  behavior — `Badge.stuck` on a `<SubAgentCard>` continues to render
  a solid dot.
- **`EmptyState`** is reused for the `total === 0` empty grid with copy:
  > **No sub-agents yet**
  > When the main agent dispatches a Task, it will appear here.
  > (Hero icon: `git-branch`, 24 px, `--text-tertiary`.)

### Keyboard additions

| Key | Action | Mode |
|---|---|---|
| `Esc` (cascading, extends existing rule) | If `RollupRecoveryNotice` is visible → dismiss + reset filter. Else if non-null filter → clear filter (back to `All`). Else card deselect → blur to sidebar. | Center pane |

### What we deliberately did NOT add

- No new color tokens. The `stuck` hollow ring reuses `--state-error`.
- No new typography tokens. `--type-micro` / `--type-meta` cover the
  rollup, the strip, and the recovery notice.
- No new motion tokens. `--motion-micro` (chip + numeral transitions)
  and `--motion-standard` (auto-recovery beat + notice fade) cover
  every animation.
- No new shape primitives. `All` is a `KindFilterChip` body; the recovery
  notice is a flex row, not a card; the breadcrumb is text + `KindIcon`.
- No new badge variants. `last-action` is *not* a `Badge` — it is
  `KindIcon` + text inside `MainAgentStrip`, intentionally lighter than
  a chip to signal "live ticker" vs "categorical status."
- No primary-button upgrade. `[ Show all ]` reuses the established
  `--accent-soft` + `--accent` border recipe; if a true primary-button
  style lands later, this button upgrades for free.

---

## Replay-page-refactor-v2 extensions (NEW — 2026-05-06)

Two new presentational components on the Replay session-detail page —
`<CurrentActionBlock>` (live action callout, kind-tinted) and
`<SubAgentRosterStrip>` (fixed 5-card team roster) — introduce two new
**families** to the system: a kind-tint mix recipe and an agent-state
palette. No new color, type, or motion *primitive* tokens; everything
composes existing semantic tokens via `color-mix`.

### New tokens — kind tint recipe

| Token | Value | Use |
|---|---|---|
| `--kind-tint-current-action` | `color-mix(in srgb, var(--current-kind-color) 10%, var(--bg-panel))` | Background of `<CurrentActionBlock>`. Component sets `--current-kind-color` inline from `KIND_META[kind].color`. |
| `--bg-panel-elevated` | `var(--gray-2)` | Neutral wash one step elevated from `--bg-panel`; used by `<CurrentActionBlock>` empty state (no kind to tint with). Reuses the existing `--gray-2` raw value with a semantic alias. |

The 10% mix is **locked across all kinds** after Designer pre-flight: 8%
is sub-perceptible against the strip directly above; 12% reads as a
status semantic and collides with the `--state-*` palette. 10% gives a
ΔE ≈ 6 wash that is calm but unambiguous. The 3 px left accent on the
block carries the full kind color identity — the wash is just enough to
break horizontal banding.

### New tokens — agent-state palette

These are **semantic aliases** over existing `--state-*` tokens. They
exist so future Replay surfaces (Insights, multi-session board) can
re-derive role-card visuals without redefining the mapping per feature.

| Token | Aliases | Use |
|---|---|---|
| `--agent-state-active` | `var(--state-live)` | Border + dot for an active role card. |
| `--agent-state-recently-finished` | `var(--state-ended)` | Dot color for the 30 s cool-down state. |
| `--agent-state-error` | `var(--state-error)` | Border + role-name text for a failed role card. |
| `--agent-state-idle-ring` | `var(--text-tertiary)` | Hollow-ring dot stroke for idle cards. |

Card background tints are derived per-state:

| State | Background recipe |
|---|---|
| `idle` | `var(--bg-panel)` |
| `active` | `color-mix(in srgb, var(--agent-state-active) 8%, var(--bg-panel))` |
| `recently-finished` | `color-mix(in srgb, var(--agent-state-recently-finished) 12%, var(--bg-panel))` (12% so the just-finished gray reads as distinct from idle's plain panel) |
| `error` | `color-mix(in srgb, var(--agent-state-error) 8%, var(--bg-panel))` |

All four mixes verified WCAG AA against `--text-primary` / `--text-secondary`
in both themes (worst case 4.6 : 1, see `02-design.md` contrast table).

### Cool-down timing constant

| Constant | Value | Use |
|---|---|---|
| `--agent-cooldown-hold-ms` | `28000` (logical, not a CSS var — held by the `deriveRoleStatus` selector) | Steady-state duration of the `recently-finished` state before the fade begins. |
| `--agent-cooldown-fade-ms` | `2000` | CSS `transition-duration` on the role-card background when state flips `recently-finished → idle`. Linear easing. Locked in CSS at the role-card selector — NOT a `--motion-*` token because cool-down is a semantic event, not a UI transition. |

Total cool-down window = 30 s (28 s steady + 2 s fade), per AC13 of
`replay-page-refactor-v2 / 00-spec.md`. `prefers-reduced-motion` clamps
the 2 s fade to a 1-frame snap; the selector still holds the state
machine timing so AC13 passes regardless.

### Components

#### `CurrentActionBlock` (NEW)
Pure presentational. Renders the result of `deriveLastAction(spans)` in a
kind-tinted block between `<MainAgentStrip>` and `<SubAgentRollup>`.

- Min-height **64 px**, max-height **96 px** (3-line summary clamp).
- `--space-2` top + bottom, `--space-3` right, `--space-3` left after a
  3 px border-left accent in `KIND_META[kind].color`.
- Background: `--kind-tint-current-action` (10% kind on panel).
- Top + bottom hairline `--border-hairline`; no border-radius (visually
  continuous with strip + rollup).
- Row 1: `KindIcon` 14 px + uppercase `--type-micro` kind label in kind
  color; right-aligned `relTime` in `--type-meta` `--text-tertiary`.
- Row 2 (body): full untruncated `summary` in `--type-body` `--text-primary`,
  `white-space: pre-wrap`, `overflow-wrap: anywhere`, 3-line `-webkit-line-clamp`.
  `title` attribute carries full text for native tooltip when clamped.
- Empty state: `--bg-panel-elevated` background, `--border-hairline` accent,
  italic body `"Waiting for the agent's first action…"` in `--text-tertiary`.
- `role="status"`, `aria-live="polite"`, `aria-atomic="false"`, throttled 2 s.
- `data-testid="current-action-block"`, `data-kind={last?.kind ?? 'empty'}`.
- Motion: `transition: background-color var(--motion-standard) linear, border-left-color var(--motion-standard) var(--ease-out)`; summary text remounts via React `key` on action change.

#### `SubAgentRosterStrip` (NEW)
Pure presentational. Renders 5 (or N) role cards from a canonical roster.

- Container: 96 px tall (single row), `--bg-panel`, top + bottom hairline,
  `--space-3` H padding, `--space-2` V padding.
- Grid: `repeat(5, minmax(120px, 1fr))`, `gap: --space-2`. Below 720 px
  content width: `repeat(auto-fit, minmax(140px, 1fr))` — wraps to 2 rows.
- Card: 140 px wide, **80 px tall**, `--radius-md`, 1 px border (state-dependent),
  `--bg-panel` or kind-tinted background per state. `padding: 8px 10px`.
- Card layout (flex column, gap 4 px):
  - Header (16 px): 6 px state dot + 6 px gap + role name (`--type-micro` upper) + optional `×N` badge right-aligned.
  - Body (flex 1): `KindIcon` 12 px + kind label (`--type-micro`, kind color) + ` → ` + summary (`--type-meta` `--text-secondary`), single line ellipsis.
  - Footer (12 px): `relTime` or state copy in `--type-micro` `--text-tertiary`.
- States: `idle` / `active` / `recently-finished` / `error` per the
  agent-state palette table above. Active dot inherits `Badge.live` 1.5 s
  pulse animation.
- `×N` badge: 16 px tall pill, `--radius-pill`, `--accent-soft` fill,
  `--type-burst` `×N` label. Tooltip lists all N current actions.
- Hover: card background lifts to `--bg-row-hover` over `--motion-micro`.
  Cards are NOT interactive in iter-1 (no focus stop, no click handler).
- `role="region"`, `aria-label="Agent roster"` on container; `aria-live="polite"`
  shared across cards (throttled 2 s).
- Per-card: `role="status"`, `aria-label="<role>, <state>[, <kind> <summary>]"`;
  `data-testid="role-card"`, `data-role={role}`, `data-state={state}`.

#### `MainAgentStrip` (modified)
- Height **36 px** (was 48 px in `replay-detail-redesign`); top + bottom
  padding shrinks to `--space-1` (4 px) since only one row remains.
- The `last-action` div + `LastActionBody` subcomponent are **removed**.
  The `data-testid="main-agent-last-action"` is retired; LAST renders only
  in `<CurrentActionBlock>` now.
- Counter row, status badge, and label unchanged.

### Component extensions

- **`KindIcon`** unchanged. Used at 14 px in `<CurrentActionBlock>` row 1
  and at 12 px in role-card body row.
- **`Tooltip`** reused on role-card hover for active/error/recently-finished
  cards (400 ms delay); reused on `×N` badge for multi-active listing.
- **`Badge.live` pulse keyframe** reused on the active role card's state
  dot (1.5 s `pulse-soft` ease-in-out infinite). No new keyframes.

### Keyboard

No new shortcuts. Cards are non-interactive in iter-1; the `Esc` cascade,
`Tab` order, and existing replay-detail-redesign rules are unchanged.

### What we deliberately did NOT add

- **No new color primitives.** All colors derive from existing
  `--state-*` and `--kind-*` tokens via `color-mix`.
- **No new motion tokens.** The 2 s cool-down fade is a one-off CSS
  literal at the role-card selector — semantically a cool-down, not a
  UI transition.
- **No new font tokens.** `--type-micro` / `--type-meta` / `--type-body`
  cover all three slots in both new components.
- **No card hover-pop / drilldown.** Iter-1 cards are status displays.
  Per-role drilldown is a follow-up feature.
- **No Lead orchestrator card.** Lead lives in the parent session, not
  the subagent stream the roster reads from. Out of scope.
- **No animated card breathing / glow.** Active dot pulse is sufficient
  liveness signal; full-card animation would compete with the
  `<CurrentActionBlock>` text updates above.

---

## replay-two-tier-layout (2026-05-06) — tier-container family

The Replay session-detail page is a **two-tier topology** (parent main agent
+ team of sub-agents). To make that hierarchy read at a glance,
`<MainAgentTier>` and `<SubAgentsTier>` wrap their respective inner
components in rounded-panel chrome with distinct background washes, left-
edge accent stripes, and loud uppercase tier headers. **No new color
primitives, no new type tokens.** Two new wash recipes + two stripe-color
aliases + two padding aliases + a flat-mode fallback for
`prefers-reduced-transparency`.

### New tokens — tier wash recipes

| Token | Value | Use |
|---|---|---|
| `--bg-tier-main` | `color-mix(in srgb, var(--accent) 4%, var(--bg-panel))` | Background of `<MainAgentTier>`. Subtle blue cast — the main-agent tier is the protagonist of the page, so its wash leans toward the canonical macOS system-blue identity. |
| `--bg-tier-sub` | `color-mix(in srgb, var(--text-tertiary) 4%, var(--bg-panel))` | Background of `<SubAgentsTier>`. Calm gray cast — the sub-agents tier is the secondary subject; using `--text-tertiary` as the mix base avoids competing with `--kind-subagent` orange already used inside the tier. |
| `--bg-tier-main-flat` | `var(--gray-2)` | `prefers-reduced-transparency` fallback for `--bg-tier-main`. Solid neutral elevation. The left accent stripe carries tier identity in flat mode. |
| `--bg-tier-sub-flat` | `var(--gray-2)` | Counterpart fallback for `--bg-tier-sub`. |

The 4 % mix is **locked**. Verified against the inner
`<CurrentActionBlock>` 10 % kind-tint: the inner block's background is
mixed against `--bg-panel` (not against the parent tier wash) and fully
covers the wash beneath it, so the kind-tint reads at its designed
strength without compounding. 6 % begins to compete with the inner
block; 8 % loses the rounded-panel reading on the gray sub-agents tier.

### New tokens — tier accent stripes

| Token | Aliases | Width | Use |
|---|---|---|---|
| `--tier-accent-main` | `var(--accent)` | **3 px** `border-left` | Main-agent tier left identity stripe. Heavier stripe = primary subject. |
| `--tier-accent-sub` | `var(--text-tertiary)` | **2 px** `border-left` | Sub-agents tier left identity stripe. Thinner = secondary subject. |

The width difference (3 vs 2 px) is the secondary signal beyond color.
The eye reads "thicker stripe = more important" without instruction
(matches the macOS Activity Monitor process-tree convention).
`--kind-subagent` (orange) was rejected for the sub-agents tier accent
to avoid a "double-orange" reading with the orange `subagent_dispatch`
spans inside the tier.

### New tokens — tier padding rhythm

| Token | Value | Use |
|---|---|---|
| `--tier-padding-block` | `var(--space-3)` (12 px) | Outer top + bottom padding of both tier containers. |
| `--tier-padding-inline` | `var(--space-3)` (12 px) | Outer left + right padding of both tier containers. The 3 px / 2 px left accent stripe is *inset* (border-left), so the visible content column starts `--tier-padding-inline` past the stripe. |

Inner vertical gaps between a tier's children (header → strip, strip →
block, etc.) use `--space-2` (8 px). Inter-tier gap (between the two
tier containers — the topology breathing room) uses `--space-4` (16 px).

If QA finds a vertical-budget overflow at 1440 × 900 (first sub-agent
card clipping below the fold), the **fallback compaction** is to drop
`--tier-padding-block` from 12 px → 8 px (saves 16 px total) and
optionally tighten select inner gaps from 8 px → 4 px. Apply only when
measured overflow > 0; do not apply preemptively.

### Tier-header typography

**No new token.** Tier headers reuse `--type-micro` (11 px / 14 px,
0.02em letter-spacing, uppercase) with a one-property override:
`font-weight: 600` (instead of the default 500). Color
`--text-secondary`. This gives the tier header visible "punch" versus
the existing 500-weight uppercase labels inside the inner components
(kind label in `<CurrentActionBlock>`, role name in roster cards), and
the hierarchy reads top-down: tier header (11 / 600) > kind / role
label (11 / 500) > body text (13 / 400).

### Components

#### `MainAgentTier` (NEW)

Pure presentational wrapper. Composes `<MainAgentStrip>` and
`<CurrentActionBlock>` into a single visually-grouped panel.

- Container: `--bg-tier-main` background, `--radius-lg` corners,
  3 px solid `--tier-accent-main` border-left, `--tier-padding-block`
  vertical, `--tier-padding-inline` horizontal.
- Margin: 12 px top (below SessionHeader), 16 px bottom (the topology
  gap above SubAgentsTier).
- First child = tier header row (28 px): `MAIN AGENT` label
  (`--type-micro` weight 600, `--text-secondary`, uppercase) + inline
  status `<Badge>`. `data-testid="main-agent-tier-header"`,
  `id="main-agent-tier-label"`.
- Inner gaps between tier children: `--space-2`.
- Inner components (`<MainAgentStrip>`, `<CurrentActionBlock>`) get
  `background: transparent` when nested via descendant selector
  `.tier .main-agent-strip` so the tier wash shows through.
- `<section aria-labelledby="main-agent-tier-label">`.
- `data-testid="main-agent-tier"`.
- Mount motion: `opacity 0 → 1` over `--motion-standard`, ease-out.
  `prefers-reduced-motion` clamps to 1 frame.

#### `SubAgentsTier` (NEW)

Pure presentational wrapper. Composes `<SubAgentRollup>`,
`<SubAgentRosterStrip>`, and `<SubAgentCardList>`.

- Container: `--bg-tier-sub` background, `--radius-lg`, 2 px
  `--tier-accent-sub` border-left, shared `--tier-padding-*`.
- Margin: 16 px top (the topology gap), 12 px bottom.
- First child = tier header row (28 px): `SUB-AGENTS` label, same
  typography as main-agent tier header (AC12 — both headers MUST
  match in font / letter-spacing / case). No badge.
  `data-testid="sub-agents-tier-header"`, `id="sub-agents-tier-label"`.
- Scroll boundary: `overflow-y: auto` on the tier container so the
  card list scrolls inside the tier with the header / rollup / roster
  staying above. The legacy `agent-detail-cards` wrapper either
  disappears or becomes a `display: contents` shim.
- Inner components get `background: transparent` when nested.
- `<section aria-labelledby="sub-agents-tier-label">`.
- `data-testid="sub-agents-tier"`.
- Mount motion same as main-agent tier (fades in simultaneously).

#### `MainAgentStrip` (modified — minor)

- The visible `MAIN AGENT` text node is replaced by a visually-hidden
  `<span class="visually-hidden">MAIN AGENT</span>` (preserves AT
  semantics; visible label is now in the tier header).
- When nested in `.tier`, background becomes `transparent` (descendant
  selector). Outside a tier, retains its `--bg-panel`. No regression
  to standalone test renders.

#### `SubAgentRollup` (modified — minor)

- The leading `SUB-AGENTS` prefix label inside the rollup body is
  dropped. The tier header carries the identity now. Filter pills
  start at the left edge of the inner content column.
- Same `transparent` background trick when nested in `.tier`.

#### `SubAgentRosterStrip` (modified — minor)

- Same `transparent` background trick when nested. No other changes.

### Cross-tier rhythm (the 4-slot pattern)

Both tiers compose the same 4 slots so the user learns the pattern once:

| Slot | Main-agent tier | Sub-agents tier |
|---|---|---|
| 1. Tier header (loud, identity) | `MAIN AGENT` + status badge | `SUB-AGENTS` |
| 2. Aggregate (calm) | `<MainAgentStrip>` counters | `<SubAgentRollup>` filter pills |
| 3. Live focal | `<CurrentActionBlock>` | `<SubAgentRosterStrip>` |
| 4. Drill-in | (none, iter-1) | `<SubAgentCardList>` |

Future surfaces that introduce additional tiers (e.g. an Insights view)
should follow this same 4-slot composition for cross-feature consistency.

### What we deliberately did NOT add

- **No new color primitives.** Both tier washes derive from existing
  semantic tokens (`--accent`, `--text-tertiary`) via `color-mix`.
- **No new type tokens.** Tier headers reuse `--type-micro` with a
  weight override.
- **No new motion tokens.** The tier mount fade reuses
  `--motion-standard`.
- **No tier-header icons.** The existing `KindIcon` vocabulary is for
  *actions*; inventing agent-tier glyphs would open a thread that doesn't
  ship the layout fix. Text-only headers are sufficient.
- **No sticky tier headers** when the card list scrolls inside the
  sub-agents tier. The whole tier scrolls together; sticky introduces
  z-index and stacking questions worth deferring.
- **No collapsible tiers.** Always-expanded in iter-1. Adding a
  chevron is a separate UX question (defaults per persona, animation
  budget, keyboard semantics).
- **No tier-level action menu.** All controls remain inline on their
  existing components.

---

## Inspector-agent-conversation extensions (2026-05-06)

Added during the `inspector-agent-conversation` feature. Two patterns
promoted to cross-feature reuse: `ResizeHandle` (any side panel that
exposes width drag) and `IdentityBadge` (any surface that needs to call
out main-vs-sub agent identity above-the-fold).

### `ResizeHandle` (NEW — cross-feature pattern)

Standard treatment for vertical drag-to-resize edges on side panels.
First adopted by `inspector-agent-conversation`. Use anywhere a panel
exposes a width (or, rotated, a height) drag affordance.

Anatomy:
- Outer hit zone: 8 px wide, anchored to the panel's edge with -4 px
  overhang so the user can grab from just outside the panel.
  `cursor: col-resize`, `role="separator"`, `aria-orientation="vertical"`,
  `tabIndex={0}`, `aria-valuemin/max/now`, `aria-label="Resize <panel>"`.
- Inner stripe child: 1 px at rest (`--border-strong` @ 0.6),
  2 px on hover / focus / drag (`--accent` @ 0.7 → 0.9 active).
- Transition: `--motion-micro` on width, color, opacity. Reduced motion
  clamps to instant.
- Keyboard: `←/→` ±16 px, `Shift+←/→` ±64 px, `Home`/`End` to min/max.
- Double-click: snap to component-defined default.

Why hairline-with-rest-stripe and not a 3-dot grip glyph: matches
macOS first-party panels (Finder column splitter, Mail thread, Xcode
utility area). Discoverability comes from the always-visible 1 px
stripe + the wide hit zone, not from a foreign visual primitive.

Tokens: `--border-strong`, `--accent`, `--focus-ring`,
`--motion-micro`. No new tokens introduced.

Reference implementation: `src/inspector/inspector.css`
`.inspector-resize` + `.inspector-resize-stripe` (see
`docs/features/inspector-agent-conversation/02-design.md` §5).

### `IdentityBadge` (NEW — cross-feature pattern)

A small uppercase pill that calls out an agent's role (main vs. sub)
in chrome where the user needs persistent identity above-the-fold.
First adopted by `inspector-agent-conversation`'s Inspector header.
Reusable on any list row, header, or status surface where main/sub
distinction matters.

Anatomy:
- Height: 22 px. Padding: 0 8 px. Radius: `--radius-sm` (4 px).
- Typography: `--type-micro` weight 700, uppercase, letter-spacing 0.10em.
- Variants:
  - `main`: bg `--accent` @ 13%, fg `--accent`, border 1 px `--accent` @ 45%.
  - `sub`:  bg `--violet` @ 13%, fg `--violet`, border 1 px `--violet` @ 45%.
- Trailing text after the pill is rendered by the consumer (the
  agent's specific label, e.g. `subagent · designer`), not inside the pill.
- AT semantics: `aria-label="Main agent"` / `aria-label="Sub-agent"`
  on the wrapping element so screen readers speak it as a phrase, not
  a string of letters.

Why a small inline pill and not a full-width tinted strip: the
`PartialParseBanner` already owns the full-width strip slot at the top
of the right pane. A second strip would dilute that signal and waste
vertical real estate in panels whose primary failure mode is
"not enough room to read."

Tokens: `--accent`, `--accent-soft` (alias for `--accent` @ 13%),
`--violet`, `--type-micro`, `--radius-sm`. Two semantic alias
triplets recommended for future themability:

| Token              | Maps to                          | Use |
|--------------------|----------------------------------|-----|
| `--badge-main-bg`  | `--accent` @ 13% (`--accent-soft`) | Main-agent badge fill |
| `--badge-main-fg`  | `--accent`                       | Main-agent badge text + border |
| `--badge-main-bd`  | `--accent` @ 45%                 | Main-agent badge border |
| `--badge-sub-bg`   | `--violet` @ 13%                 | Sub-agent badge fill |
| `--badge-sub-fg`   | `--violet`                       | Sub-agent badge text |
| `--badge-sub-bd`   | `--violet` @ 45%                 | Sub-agent badge border |

Cross-reference: distinct from `Badge` (status pill —
live/idle/waiting/ended) and `SourceBadge` (adapter chip —
claude-code/codex-cli/cursor-agent). Identity, status, and source are
three orthogonal axes; each has its own pill family. Lists and headers
may compose all three side-by-side.

---

## Replay-content-density extensions (NEW — replay-content-density, 2026-05-06)

Hotfix iteration adding three semantic alias tokens, one cross-feature
text-formatting pattern, and one note on `Badge` reuse. No new color
values, no new motion, no new components.

### New alias tokens

| Token | Resolves to | Use |
|---|---|---|
| `--current-action-caption-color` | `--text-tertiary` | The "via dev →" attribution caption inside `CurrentActionBlock` when the parent's current action is drilled into a child sub-agent |
| `--current-action-drilled-border` | `<active-kind-color> @ 35%` | 1 px border tint on `CurrentActionBlock` when in `parent-drilled` state. Color is resolved per-render from the child action's `KIND_META[kind].color`; alpha is the constant 35% (matches `--border-hairline-stuck` precedent) |
| `--role-card-active-ring` | `--state-live` | 1 px outer ring (via `box-shadow: 0 0 0 1px var(--role-card-active-ring)`) on `RoleCard` when `status.state === 'active'`. Reuses the live-state green so users read it as "live", not "selected" — selection still uses `--focus-ring` (cyan accent) per the keyboard-focus contract |

### Terminal-style action line (NEW pattern)

A reusable single-line text format for "what is happening right now"
surfaces. First adopted by `CurrentActionBlock` Row B and the active
`RoleCard` body in `replay-content-density`. Use it anywhere the user
needs to read a single tool call at a glance and recognize it as the
same thing they would see in their terminal.

Format:

```
KindLabel(args)
```

Where:
- `KindLabel` is the verb-form name from the canonical kind table
  (Title-case, NOT all-caps): `Read`, `Edit`, `Write`, `Bash`, `Grep`,
  `Glob`, `Search`, `WebFetch`, `Task`, `Skill`, `MCP`, `Hook`,
  `Todo`. The all-caps `--type-micro` chip form (`READ`, `EDIT`, …)
  remains the taxonomy / badge form; the Title-case verb form is the
  human-action form. The two coexist on the same surface (taxonomy
  chip on the left, action line below).
- `args` is the per-kind summary, mirroring the rules in
  `deriveLastAction.summarize()`:

| kind | args format |
|---|---|
| `file_read` / `file_edit` / `file_write` | workspace-relative path, left-ellipsised to fit |
| `bash` | command (leading `$` stripped), right-ellipsised to fit |
| `grep` / `glob` | `pattern: '<p>'` (mirrors terminal keyword form) |
| `web_fetch` | `<host>/<first-segment>` |
| `web_search` | query string |
| `subagent_dispatch` | agentType, or first 24 chars of prompt, or `subagent` |
| `subagent_return` | `ok` or `failed` |
| `mcp_tool_call` | `<server>.<tool>` |
| `skill_invoke` | skill name |
| `hook_fired` | hook event name |
| `todo_update` | `N items` |
| `assistant_text` / `user_message` | first 60 chars, single line |

Visual rules:
- KindLabel renders in the kind's color (`KIND_META[kind].color`).
- Parentheses and `args` render in `--text-body`.
- Font: `--type-mono` (12 px / 18 px). The monospace cue is
  deliberate: it tells the user "this is real, like what you see in
  your shell" — closing the gap the user named verbatim
  ("terminal 显示的更具体 但是软件里面简单 信息空洞").
- Single line; CSS `text-overflow: ellipsis` for overflow. Hover
  tooltip surfaces the full untruncated text.
- When rendered inside a kind-tinted background wash (≤ 6% alpha
  fill — the existing pattern), the contrast against `--text-body`
  passes WCAG AA in both themes; verified for the
  `CurrentActionBlock` adoption.

### `Badge` — extended reuse note

`Badge` (existing status pill — `live` / `idle` / `waiting` / `ended`
/ `stuck` / `failed` / `done` / `active`) is now also used as a
**status mirror** inside two surfaces beyond cards:

1. Inside the `AgentConversationBody` empty-state slot — the badge
   sits to the right of the empty-state copy and answers "why is
   this transcript empty?" in <1 s.
2. Inside `<InspectorAgentHeader>` — the badge mirrors the selected
   sub-agent's card status at all times so the user can read status
   from the inspector header without re-finding the card.

The badge is rendered identically in all three locations (no new
variant); only the placement is new. No new tokens.

---

## Promotion candidates (deferred — main-agent-strip-counters-split, 2026-05-07)

These are local utility classes introduced by `main-agent-strip-counters-split`
(v0.4.12) that are deliberately **not** promoted to the design system in
iter-1 because they have only one consumer. Promote when `insights-usage`
(v0.6) ships its per-turn cost chart and gains a second consumer:

- `--type-cost` recipe — `--font-mono` + weight 600 + `tabular-nums` +
  `font-size: calc(--type-meta-size + 1px)`. Owner: `<CostFigure>`.
- `--tier-sep-color` — `--text-tertiary` at α 0.4, used as a tier-pipe
  separator (`│`) between MAIN/SUB/TOTAL groups inside a counter row.
- `<CostFigure>` component — renders `formatCost(cents)` per pew's
  four-tier precision (`$0.0042`/`$0.42`/`$42.00`/`$1,234`) or `—`
  for unknown-model.

Until then they live as local CSS in `replay.css` next to
`.main-agent-strip`.
