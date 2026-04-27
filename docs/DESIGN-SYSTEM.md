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
