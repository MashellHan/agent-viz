# Agent-Viz · Design System

> Designer owns this file. Updated whenever a new token, component, or pattern is introduced in a feature design.
> Last update: 2026-04-27 (session-foundation, iteration 1).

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

Letter-spacing: badges and `--type-micro` use `letter-spacing: 0.02em` (uppercase looks tighter on macOS otherwise). Titles are unspaced.

### Spacing — 4px base

`--space-1: 4px`, `--space-2: 8px`, `--space-3: 12px`, `--space-4: 16px`, `--space-5: 24px`, `--space-6: 32px`, `--space-7: 48px`.

Row vertical padding standard: `--space-2` (8px). Pane gutters: `--space-3` (12px). Window-edge inset: `--space-3` on left list (matches macOS Finder), `--space-4` on right pane.

### Radius

`--radius-sm: 4px` (badges, chips), `--radius-md: 6px` (rows on hover, buttons), `--radius-lg: 10px` (cards, modals), `--radius-pill: 999px` (status dots wrappers).

### Elevation / shadows

Desktop-subtle. Tauri webview has no native shadow casting on its own surfaces — keep these for popovers/menus only.

```css
--shadow-pop: 0 1px 2px rgba(0,0,0,0.06), 0 4px 12px rgba(0,0,0,0.08);
--shadow-modal: 0 8px 32px rgba(0,0,0,0.18);
```

Light hairlines do most of the structural work; we don't draw cards-on-cards.

---

## Iconography

We use **Lucide** (MIT, tree-shakable, matches macOS line-weight at 16px stroke 1.5). One library, one stroke width — never mix outline + filled in the same view.

Standard sizes: 14px (inline-with-text), 16px (row leading icon), 20px (toolbar), 24px (empty-state hero).

### AgentAction → icon mapping (canonical, used everywhere a span appears)

| `kind`                 | Icon (Lucide)        | Color token         | Rationale                                  |
|------------------------|----------------------|---------------------|--------------------------------------------|
| `user_message`         | `user`               | `--text-body`       | Conversation, the human turn               |
| `assistant_text`       | `message-square`     | `--text-body`       | Conversation, the assistant turn           |
| `assistant_thinking`   | `brain`              | `--text-secondary`  | Visually softer — it's interior monologue  |
| `file_read`            | `file-text`          | `--text-body`       | File-class                                  |
| `file_edit`            | `file-pen`           | `--accent`          | Side-effecting, deserves accent             |
| `file_write`           | `file-plus-2`        | `--accent`          | Side-effecting                              |
| `bash`                 | `terminal`           | `--text-primary`    | The action with the most weight             |
| `grep`                 | `search`             | `--text-secondary`  | Read-only search                            |
| `glob`                 | `folder-search`      | `--text-secondary`  | Read-only search                            |
| `todo_update`          | `list-checks`        | `--text-body`       | Planning artifact                           |
| `web_fetch`            | `globe`              | `--text-body`       | Network egress                              |
| `web_search`           | `search-code`        | `--text-body`       | Network egress + query                      |
| `mcp_tool_call`        | `plug-zap`           | `--kind-mcp` (teal) | First-class — colored                       |
| `skill_invoke`         | `sparkles`           | `--kind-skill` (violet) | First-class — colored                   |
| `subagent_dispatch`    | `git-branch`         | `--kind-subagent` (orange) | Indicates branching                  |
| `subagent_return`      | `git-merge`          | `--kind-subagent` (orange) | Indicates rejoining                  |
| `hook_fired`           | `webhook`            | `--kind-hook` (pink) | First-class                                |
| `tool_other`           | `wrench`             | `--text-secondary`  | Catch-all but legible                       |
| `unknown`              | `help-circle`        | `--text-tertiary`   | Honest about unknown — never invented        |

Icons are paired with a single-word `kind` label in `--type-micro` uppercase to the right of the icon, so the user learns the vocabulary by repetition.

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

### `KindIcon`
- Thin wrapper around Lucide that takes a `kind: AgentAction['kind']` and applies the canonical icon + color from the table above. Single source of truth — Dev imports this everywhere they show an action.

### `KbdHint`
- `--type-micro`, monospace, 1px border, 2px radius, `--gray-3` background. Used in the footer hint bar.

### `EmptyState`
- Centered, 24px hero icon in `--text-tertiary`, headline in `--type-display`, body in `--type-body` `--text-secondary`, optional CTA.

### `PartialParseBanner`
- A first-class state, not a toast (per Q1). 32px tall thin bar at the top of the right pane: amber dot + text "12 entries unparsed in this session" + a "View raw" link that opens the source jsonl path. Dismissible per session, never auto-hidden.

### `Tooltip`
- macOS-native style: `--bg-panel` with `--shadow-pop`, 11px text, max-width 280px. 400ms hover delay (matches macOS HIG).

---

## Interaction patterns

### Animation timing

- `--motion-micro: 120ms` (hover, focus ring)
- `--motion-standard: 200ms` (panel transitions, badge swaps)
- `--motion-expressive: 360ms` (rare — only for first-render reveals)

Easing default: `cubic-bezier(0.2, 0, 0, 1)` (macOS-flavored ease-out).

`prefers-reduced-motion`: all transitions clamp to 0ms; pulses replaced with static dots.

### Pulse (for live / waiting badges)
```css
@keyframes pulse-soft {
  0%, 100% { opacity: 1; }
  50%      { opacity: 0.45; }
}
/* live: 1.5s ease-in-out infinite; waiting: 2.4s */
```

### Keyboard shortcuts (global table)

| Key            | Action                                              | Owner feature        |
|----------------|-----------------------------------------------------|----------------------|
| `↑` / `↓`      | Move selection in focused list                      | session-foundation   |
| `j` / `k`      | Vim-style move (mirror of arrows)                   | session-foundation   |
| `Enter`        | Focus right pane / open span detail                 | session-foundation   |
| `Esc`          | Move focus back to list / clear filter              | session-foundation   |
| `⌘ F`          | Focus filter input in left list                     | session-foundation   |
| `⌘ R`          | Force re-scan of `~/.claude/projects/`              | session-foundation   |
| `⌘ ⇧ D`        | Toggle dark mode                                    | session-foundation   |
| `g g` / `G`    | Jump to top / bottom of focused list                | session-foundation   |
| `?`            | Open shortcuts cheatsheet overlay                   | session-foundation   |

The footer hint bar shows the 3–4 most relevant shortcuts for the focused pane, contextually.

---

## Accessibility baseline (non-negotiable)

- Every interactive element keyboard-reachable in a logical tab order: filter → list → right pane → footer.
- WCAG AA contrast: text ≥ 4.5:1, UI ≥ 3:1. The semantic palette is built to satisfy this in both themes; check on every new token.
- Focus visible always — `--focus-ring` is 2px outset, never `:focus { outline: none }`.
- Status badges convey meaning by **icon + color + text**, never color alone (color-blind safe).
- `aria-live="polite"` region on the right pane announces "N new spans" when streaming, throttled to once per 2s.
- All Lucide icons used as the only label get `aria-label`; otherwise `aria-hidden="true"`.
- Pulse animations respect `prefers-reduced-motion`.

---

## Theming

App defaults to system theme via `prefers-color-scheme`, overridable from the toolbar (`⌘ ⇧ D`). Theme is persisted in `localStorage` under `agent-viz.theme` (`'system' | 'light' | 'dark'`).

Tauri vibrancy: enable `NSVisualEffectMaterial.sidebar` on the left pane window region (Tauri 2 supports via `tauri-plugin-window-vibrancy`). Right pane stays opaque to keep code readable.

---

## What's intentionally not in the system yet

- Charts / sparklines (lands with Insights, v0.6).
- Modals beyond the shortcuts cheatsheet (no destructive actions in v0.2).
- Drag-drop (no use case yet).
- A primary-button style (v0.2 has no commit-style actions).

These will be added by the feature that needs them, with rationale.
