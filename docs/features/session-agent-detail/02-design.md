# session-agent-detail — Design (iter-1)

**Status**: DRAFT (Designer iter-1) · **Owner**: Designer · **Date**: 2026-04-28
**Reads against**: `00-spec.md` (47 ACs), `01-competitors.md`, `OPEN-QUESTIONS.md` (Q-DESIGN-1/2/3), `docs/DESIGN-SYSTEM.md`, prior `replay-node-graph/02-design.md`, `swimlane-live-view/02-design.md`.

> v0.4.1 hotfix. Tina opens the app to answer "which of my 5 sessions needs me
> right now, and what is its main agent + sub-agents doing?" — today she gets
> a wall of overlapping dots and `agent-jobs/de8f05d9` opacity. This design
> answers that question with a **single-session Agent Detail page** scoped by
> the sidebar, a **status roll-up** for sub-agents, **real titles** for both
> sessions and sub-agents, and a **40 px mini-strip** that finally retires the
> dense per-second timeline from the primary view.

---

## 0 · TL;DR — what's added, what's removed

**Removed from the primary view** when a session is selected:
- Multi-session swimlane in the Replay center pane (lives on at `⌘2` unchanged — AC15/AC45).
- Dense overlapping per-second DotTrail / span timeline. Replaced by a 40 px `ActivityMiniStrip` pinned bottom.
- Sidebar rows labelled with cwd basename or `agent-jobs/de8f05d9…` shorthand. Those fall through only when nothing better exists.
- Flat sidebar list with no lifecycle filter.

**Added (this iter):**
- `SidebarTabs` — `Active · Idle · Ended`, default Active, live counts.
- `AgentDetail` — center-pane composition replacing Animated Flow when a session is selected. Animated Flow is one click away via `Open in Replay →` on each card.
- `SessionHeader` · `MainAgentStrip` · `SubAgentRollup` · `SubAgentCard` · `FilesTouchedPanel` · `ActivityMiniStrip`.

**Preserved:** `KindIcon`, `Dot`, `Badge`, `Tooltip`, `EmptyState`, `KbdHint`, all of Replay (`⌘1` → `Open in Replay`), all of Swimlane (`⌘2`), every v0.4 token.

---

## 1 · Layout — Agent Detail page

Default 1440 × 900 window; min 1024 wide.

```
┌──────────────┬─────────────────────────────────────────────────────────┐
│ SidebarTabs  │  SessionHeader (64 px)                                   │
│  Active 5    │  ─────────────────────────────────────────────────────  │
│  Idle  3     │  MainAgentStrip (72 px)                                  │
│  Ended 27    │  ─────────────────────────────────────────────────────  │
├──────────────┤                                                          │
│ • Build      │  SubAgentRollup (40 px) [3 active·2 done·1 stuck·0 fail]│
│   OAuth      │                                                          │
│   ⚠ stuck    │  ┌──────────────────────────────────────────────────┐   │
│              │  │ SubAgentCard — STUCK · dev · "Implement OAuth2…" │   │
│ • Refactor   │  │ 8m elapsed · 132 spans · NO ACTIVITY 2m14s        │   │
│   parser     │  │ src/auth/token.ts · src/auth/oauth.ts · +6 more   │   │
│   ● live     │  │ [Open in Replay →]   [Why stuck?]                 │   │
│              │  └──────────────────────────────────────────────────┘   │
│ • Doc pass   │  ┌──────────────────────────────────────────────────┐   │
│   ● live     │  │ SubAgentCard — ACTIVE · qa · "Run e2e suite"     │   │
│              │  │ 1m elapsed · 14 spans                             │   │
│              │  └──────────────────────────────────────────────────┘   │
│              │  ⋯ (virtualized for >12 cards)                           │
│              │                                                          │
│              │  ▾ FILES TOUCHED (12)                                    │
│              │     src/auth/token.ts   write · 4× · 8s ago              │
│              │     src/auth/oauth.ts   edit  · 2× · 32s ago             │
│              │     ⋯                                                    │
│              │                                                          │
│              │  ── ActivityMiniStrip (40 px, pinned bottom) ──          │
│              │  Footer hint bar (24 px)                                 │
└──────────────┴─────────────────────────────────────────────────────────┘
```

- Sidebar 240 px fixed (matches v0.4).
- Center pane scrolls vertically; `SessionHeader`, `SubAgentRollup`, and `ActivityMiniStrip` are sticky (header sticks top, rollup sticks under header at scroll, strip sticks bottom).
- Cards live in a vertical stack with `--space-3` (12 px) gap. Above 8 cards, virtualized via `react-window` (Dev hint: same library Replay timeline uses).
- The `FilesTouchedPanel` is **inline beneath the cards**, not a side rail (Q-DESIGN-2 — see § 10).
- The Replay per-span detail drawer (`NodeDetailDrawer`) is **not** present in this view. To inspect spans, click `Open in Replay →` on a card.

---

## 2 · Sidebar — tabs + real titles

### Tabs (top of sidebar, 36 px tall)

- Three pill tabs: `Active 5` · `Idle 3` · `Ended 27`. Active tab fills with `--accent-soft`, text `--accent`. Inactive tabs `--bg-panel`, text `--text-secondary`. 1 px hairline underneath the strip.
- Counts are `--type-micro`, in a small chip after the label. Counts pulse once (`--motion-micro`) on increment / decrement (AC6).
- Default tab on cold launch: `Active` (AC2). Tab choice persists in `localStorage['agent-viz.sidebar.tab']`.
- Empty tab: 1-line `--text-tertiary` `--type-meta` centered, e.g. `"No active sessions — run claude in a terminal."` (AC5).
- Switch animation: 1 frame fade-out / fade-in of the row list (≤ 16 ms per AC4). No slide.

### Sidebar row (reused `Row`, refined)

Same 56 px tall variant as v0.4, but content is now:

```
[● dot 8 px]  Build OAuth refresh flow                  ⚠ 2m14s
              ~/code/myapp · main                       stuck
```

- Line 1 (`--type-body`, 13 px, weight 500, `--text-primary`): **derivedTitle**, single-line, ellipsis at ~200 px.
- Line 2 (`--type-meta`, 12 px, `--text-secondary`): cwd basename · branch · subtitle.
- Right-edge: status `Badge` micro-variant + last-activity relTime.
- STUCK rows get a **single-shot** orange `--kind-subagent` left-edge stripe pulse (`--motion-standard`, 200 ms) when the STUCK transition fires, then settle to a static 2 px stripe (Q-DESIGN-3 — § 10).
- Hover: `--bg-row-hover`. Selected: `--bg-row-selected` + 2 px `--accent` left stripe.
- Tooltip on hover (400 ms HIG) shows full untruncated title plus the resolution path: `"From first user message"` / `"From cwd basename"` / `"From session id"` (AC11; helps debug weird titles).

### Title derivation (Designer view)

Resolved by `deriveTitle()` per spec § Title derivation. Designer cares about:
- Length cap = **80 chars before ellipsis** (single-line, no wrap).
- Strip leading `> ` quote markers (`> tell me about X` → `tell me about X`). Slash-commands stay verbatim.
- Sub-agents: argv `prompt` of dispatching `Task`, same 80-char cap, same stripping.

---

## 3 · Session header (64 px)

```
┌────────────────────────────────────────────────────────────────────┐
│ Build OAuth refresh flow                  [⚠ STUCK]  ↗ Open in IDE │
│ ~/code/myapp · main · 8m 14s · claude-sonnet-4 · 12.4k in / 3.1k out│
└────────────────────────────────────────────────────────────────────┘
```

- Line 1: title (`--type-title`, 14 px / 600), status `Badge` to the right of title (variants: `live`, `waiting`, `idle`, `ended`, plus new `stuck` and `failed`), plus a quiet `Open in IDE` link (Tauri shell-open on cwd) on the far right.
- Line 2: `--type-meta`, `--text-secondary`. Token counts use `--type-mono-sm`.
- Re-renders within 1 frame on `onSessionUpdated` (AC17). Counter changes pulse the changed token only with a 120 ms `--motion-micro` opacity step (no width shift — pre-allocate 6-ch slot).
- Sticky on scroll. 1 px `--border-hairline` bottom.

---

## 4 · Main-agent strip (72 px)

```
┌────────────────────────────────────────────────────────────────────┐
│ MAIN AGENT     ● live                                              │
│ "implement token refresh path with backoff"                        │
│ 312 spans · 8 files · 12.4k tok                                    │
└────────────────────────────────────────────────────────────────────┘
```

- `--bg-panel`, `--radius-lg`, 1 px `--border-hairline`. Padding `--space-3`.
- Top-left label `MAIN AGENT` in `--type-micro` uppercase `--text-tertiary`.
- Status `Badge` to the right of the label (state derived from main-thread spans).
- Intent line (`--type-body`, italic, `--text-body`, 1 line ellipsis): more recent of `last user_message` or `last assistant tool_use description` (AC19).
- Counter line (`--type-meta`, `--text-secondary`, mono numerals): spans · files · tokens. Same pulse-the-changed-numeral pattern.
- Click anywhere on the strip → deep-link to `⌘1` Animated Flow at frame 0.

---

## 5 · Sub-agent status roll-up bar (40 px)

```
SUB-AGENTS   [● 3 active] [✓ 2 done] [⚠ 1 stuck] [✕ 0 failed]      6 total
```

- Sticky beneath the header on scroll. `--bg-app` background.
- Each segment is a `KindFilterChip` variant: `--radius-pill`, 1 px border, `--type-micro` label `<icon> <N> <state>`. Inactive: `--bg-panel` / `--border-hairline`. Active (filtering): `--accent-soft` fill + 1 px `--accent` border.
- Color coding (chip dot only; chip body stays neutral so a STUCK chip with N=0 doesn't shout):
  - active → `--state-live` (green)
  - done → `--text-tertiary` (calm; non-actionable)
  - stuck → `--kind-subagent` (orange)
  - failed → `--state-error` (red)
- Idle bucket collapsed by default; surfaced via overflow `⋯ N idle` micro-link on the right when count > 0.
- Click chip → cards below filter; click again clears (AC23). Multi-select disabled this iter.
- Updates within 1 s of ingest (AC24). Counts cross-fade on change with `--motion-micro`.
- Right edge: `N total` in `--text-tertiary` `--type-meta` — sanity check that buckets sum (AC22).

---

## 6 · Sub-agent cards

### Default (≥ 1024 px center pane)

```
┌──────────────────────────────────────────────────────────────────┐
│ ⚠ STUCK   dev · subagent #3                              8m 14s  │
│ "Implement OAuth2 token refresh with exponential backoff"        │
│ 132 spans · NO ACTIVITY 2m 14s                                   │
│ ─────────────────────────────────────────────────────────────── │
│ src/auth/token.ts  write · 4×                                    │
│ src/auth/oauth.ts  edit  · 2×                                    │
│ src/auth/types.ts  edit  · 1×                          + 6 more →│
│ ─────────────────────────────────────────────────────────────── │
│ [Open in Replay →]                              [Why stuck?]     │
└──────────────────────────────────────────────────────────────────┘
```

- Card: `--bg-panel`, `--radius-lg`, 1 px `--border-hairline`. Padding `--space-4`.
- **Header row**: status `Badge` (5 variants — § 11) + `agentType` chip in `--font-mono` `--type-micro` + `subagent #N` ordinal in `--text-tertiary` if `agentType` absent (AC27). Right edge: elapsed time `--type-meta` `--text-secondary`.
- **Title**: `--type-body`, weight 500, `--text-primary`, ellipsis at 1 line. Tooltip for full text.
- **Counters line**: `--type-meta`, `--text-secondary`. STUCK adds `· NO ACTIVITY Xm Ys` in `--state-error` (red) — sustained, deliberately loud (AC28).
- **Files mini-list**: top 3 paths inline. Each row: path (`--type-mono-sm`, ellipsis from the LEFT so basename remains visible: `…/src/auth/token.ts`) + op chip (`--type-micro`, `--bg-code`) + count (`--text-secondary`). `+ N more →` link, far-right of third row, expands `FilesTouchedPanel` and scrolls to it (AC30).
- **Action row**: `Open in Replay →` quiet text link in `--accent`. `Why stuck?` right-aligned, only on STUCK (AC32).

### Narrow width — `< 1024 px` (Q-DESIGN-1)

- Action row stacks below the files list — no shrink, no truncate of the labels.
- Counters line wraps `NO ACTIVITY Xm Ys` to its own line (still red).
- Files mini-list collapses to **top 2** + `+ N more →`.
- Header row keeps badge + agentType + elapsed-time on one line by truncating the agentType chip first (`general-purpose` → `general-…`), then the ordinal.
- Below 720 px the card switches to a **compact variant**: 56 px tall, single line `[badge] [title — 1 line ellipsis] [+files chip] [→]`. Inspection happens by clicking through to Replay.

(**Designer rationale**: rejecting a 2-column "files | actions" grid because that would force the title to wrap or truncate aggressively; Tina's #1 question on a STUCK card is "what was it trying to do," so the title must always have a full single-line slot.)

### STUCK pulse (Q-DESIGN-3)

**One-shot transition pulse**, not sustained.

- A sustained pulse on every STUCK chip across 5–8 cards turns the page into a Christmas tree and dilutes attention exactly when Tina needs it focused.
- The actionable signal is `NO ACTIVITY Xm Ys` in red — that **is** the sustained signal; it ticks every second. Color + literal numeric attention beats a faint opacity oscillation.
- Implementation: `--motion-standard` (200 ms) opacity 0.4 → 1 + 600 ms scale 1.04 → 1 settle on the card border-color (`--border-hairline` → `--kind-subagent` → `--border-hairline-stuck`). Plays once on the STUCK transition; replays only if the card transitions stuck → active → stuck.
- Sidebar row mirror: matching row gets a single-shot 200 ms left-stripe pulse and settles to a 2 px static `--kind-subagent` left stripe so it remains visible without flashing.

If after dogfood Tina misses STUCK transitions, we revisit with a `tauri-plugin-notification` ping, not a louder visual. Visuals stay calm.

---

## 7 · Files-touched panel

### Placement (Q-DESIGN-2)

**Inline beneath the sub-agent cards**, not a persistent right-side panel.

- Center pane is already crowded at narrow widths and the primary task there is per-sub-agent triage; a side rail would steal width from the cards.
- Files are a *reference* surface, not an *interrupt* surface. Inline + collapsible default-open ≤ 10 files (AC38) gives "always there when I scroll past the cards" without paying the column cost.
- Future iter may add a `Show in side panel` chevron pinning it to a right-rail; iter-1 ships only the inline form.

### Layout

```
▾ FILES TOUCHED (12)                                    [Group by agent ⌄]
   src/auth/token.ts        write · 4×    by dev    8s ago   ↗
   src/auth/oauth.ts        edit  · 2×    by main   32s ago  ↗
   src/auth/types.ts        edit  · 1×    by dev    1m ago   ↗
   tests/auth.spec.ts       write · 1×    by qa     1m ago   ↗
   …
```

- Header: `▾ FILES TOUCHED (N)` in `--type-title`. Chevron toggles. Right side: `Group by agent` dropdown (default off — flat list sorted by `lastAt` desc).
- Each row: `--type-mono-sm` path (left-ellipsis), op chip (`--type-micro`, `--bg-code`, color by op: edit/write `--accent`, delete `--state-error`, mv/cp `--text-body`), count, `by <agent>`, relTime, `↗` reveal-in-Finder icon.
- Click row body → reveal in Finder via `revealItemInDir` (AC37). On unsupported (Q-DESIGN-2 fallback): degrade silently to copy-path-to-clipboard with a 1.5 s tooltip "path copied".
- Bash-derived ops (`rm/mv/touch/cp/mkdir`) render the same; provenance not surfaced. Bash argv parse failure → row silently absent (AC36).
- Sorted by `lastAt` desc (AC34). Stable sort within same-second ties uses path alpha.
- Default-open ≤ 10 files; collapsed default > 10 (AC38). State persists per session in `sessionStorage`.

---

## 8 · Activity mini-strip (40 px, pinned bottom)

```
┌─────────────────────────────────────────────────────────────────┐
│  main  · ● ● ● · ●●● · · · · · · · · ● · ● · ● · · · · ●●● · ● │
│  dev   · · · · · ● · · ● · ● · · · · · · · · · · · · · · · · · │
│  qa    · · · · · · · · · · · · · · · · · ● ● ● · · · · · · · · │
│  doc   · · · · · · · · · · · · · · · · · · · · · · · · · · · · │
│        ◀─── 60 s ─────────────────────────────────────── now ─▶ │
└─────────────────────────────────────────────────────────────────┘
```

- Full width, 40 px tall, pinned to the bottom of the center pane (above the 24 px footer hint bar). 1 px `--border-hairline` top.
- 4 rows max: `main` always at top, then up to 3 sub-agents (one row each). Above 4 sub-agents, sub-agents merge into a single `subs` row; cards remain the per-sub-agent surface.
- Time axis: last 60 s, anchored at `now` on the right edge. Re-positions per-frame; dots scrolling off the left simply disappear (no fade).
- Dot color: canonical kind palette. Dot size: small `--dot-size-sm` only (4 px in 40 px tall strip; multi-row density is the affordance, not per-dot size).
- Hover dot → `Tooltip` with kind + summary + relTime. Click → opens that span in Replay (`Open in Replay → at frame N`).
- This **is** the "declutter" answer (AC42): the dense per-second view from v0.4 shrinks to a thin reference strip; full-density inspection lives in `⌘1` Replay.

---

## 9 · States

### No session selected (center pane)

`EmptyState` reused. Hero icon `mouse-pointer-2` in `--text-tertiary`, headline `"Select a session"` (`--type-display`), body `"Pick one from the sidebar to see its main agent and sub-agents."` Two `KbdHint`s under: `↑↓` select · `Enter` focus.

### Selected session has no sub-agents

`MainAgentStrip` renders normally. Below the rollup bar: an inline `EmptyState` micro-variant — 16 px `users` icon + body `"No sub-agents dispatched yet. The main agent has done all the work so far."` `FilesTouchedPanel` still renders below (session-wide). `ActivityMiniStrip` still renders.

### Loading (cold open of an unparsed session)

Header skeleton: title row → `▱▱▱▱▱▱▱▱` 200 px shimmer in `--gray-2`. Sub-agent area: 2 ghost cards at 124 px tall with `--gray-2` blocks. Pulse with `pulse-soft` 1.5 s. Removes itself the instant the first span arrives.

### STUCK card

Border = `--border-hairline-stuck` (new soft-orange — § 11), one-shot pulse on transition (§ 6). `NO ACTIVITY Xm Ys` red text is the sustained signal.

### Failed card

Card has a 4 px left-edge `--state-error` stripe (matches selected-stripe pattern, but red). Status `Badge` reads `✕ FAILED` in `--state-error`. Below the title, a single line in `--state-error` `--type-meta`: `Exit: <last subagent_return error message, ≤ 80 ch ellipsis>`. `Open in Replay →` jumps to the failing frame, not frame 0.

### Idle card (collapsed bucket)

When user expands the idle bucket via the rollup overflow, idle cards render in a more muted variant: card border `--border-hairline` (no color), badge in `--text-tertiary`, no actions row. Single click → expands to standard card.

---

## 10 · Open Question resolutions

| ID | Question | Resolution |
|---|---|---|
| Q-DESIGN-1 | Sub-agent card layout at narrow widths | 1024 → stacked actions, top-2 files. < 720 px → compact 56 px row variant. Title slot is sacred at every breakpoint. |
| Q-DESIGN-2 | Files-touched panel placement | Inline beneath cards, collapsible (default-open ≤ 10). Side-rail deferred. |
| Q-DESIGN-3 | STUCK pulse — sustained or one-shot | One-shot 200 ms transition pulse + sustained `NO ACTIVITY Xm Ys` red text + soft-orange hairline border. No oscillating pulse. Revisit with macOS notification if dogfood says she misses it. |

---

## 11 · Visual tokens (delta to DESIGN-SYSTEM.md)

New tokens this iter (also added to `DESIGN-SYSTEM.md` § "Session-agent-detail extensions"):

| Token | Value (light → dark) | Use |
|---|---|---|
| `--state-stuck` | `--kind-subagent` (orange both themes) | STUCK badge dot, sidebar row stripe, card border accent |
| `--state-failed` | `--state-error` (red, alias) | Failed badge dot, card left-edge stripe |
| `--border-hairline-stuck` | `--kind-subagent` @ 35% | Card border for STUCK cards (visible but not loud) |
| `--border-hairline-failed` | `--state-error` @ 40% | Card border for FAILED cards |
| `--card-bg-stuck` | `--kind-subagent` @ 4% | Optional subtle wash on STUCK card body (opt-in via Dev) |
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

No new color **palette** entries — all tokens map to existing palette. No new typography. No new motion tokens.

---

## 12 · Components (delta to DESIGN-SYSTEM.md)

New components (full descriptions also added to `DESIGN-SYSTEM.md` under "Session-agent-detail components"):

- **`SidebarTabs`** — 36 px strip with three pill tabs (Active/Idle/Ended), live counts, `localStorage`-persisted selection, empty-tab affordance.
- **`AgentDetail`** — Top-level center-pane composition. Replaces FlowCanvas when a session is selected.
- **`SessionHeader`** — Sticky 64 px header. Title + status Badge + cwd + duration + model + tokens. 1-frame re-render on update.
- **`MainAgentStrip`** — 72 px panel. Label + status + intent + counters. Click → Replay at frame 0.
- **`SubAgentRollup`** — Sticky 40 px filter bar. 4 visible buckets + idle overflow. Click chip filters cards below.
- **`SubAgentCard`** — 124 px default / 56 px compact. Status, agentType, title, counters, top-3 files, action row.
- **`SubAgentCardCompact`** — Single-line variant for < 720 px center pane.
- **`FilesTouchedPanel`** — Collapsible inline panel beneath cards. Default-open ≤ 10 files. Reveal-in-Finder per row.
- **`ActivityMiniStrip`** — 40 px pinned-bottom strip; up to 4 rows (main + top 3 sub-agents); 60 s window; canonical kind colors.

Extended primitives:
- **`Badge`** gains two new variants: `stuck` (orange dot, label color `--state-stuck`, no pulse) and `failed` (red dot, label color `--state-failed`, no pulse). Sustained pulse remains reserved for `live` and `waiting`.

Reused unchanged: `KindIcon`, `Tooltip`, `EmptyState`, `KbdHint`, `Row` (sidebar variant), `KindFilterChip` (rollup chip), `PartialParseBanner`.

Visually deprecated in this view (still alive elsewhere): `DotTrail`, `SubLane`, `BurstGlyph`, `IdleDivider`, `EndedStrip` (Swimlane components, intact at `⌘2`); `FlowCanvas`, `CurrentStepPanel`, `MiniTimelineStrip` (Replay components, intact behind `Open in Replay →`).

---

## 13 · Interactions & keyboard

### Selection model

- Sidebar row click selects the session and scopes the entire center pane.
- Selection persists across tab switches if the session still matches the new tab's filter; otherwise center pane shows the empty state.
- `selectedSessionId` lives in the existing Zustand replay store (Dev: extend, don't fork).

### Keyboard additions (deltas only)

| Key | Action | Mode |
|---|---|---|
| `1` / `2` / `3` | Switch sidebar tab Active / Idle / Ended | Sidebar focused |
| `↑` / `↓` / `j` / `k` | Move sidebar selection | Sidebar focused (existing) |
| `Enter` | Move focus to center pane (sub-agent card list) | Sidebar focused |
| `↑` / `↓` | Move sub-agent card selection | Center pane focused |
| `Enter` | Open selected card in Replay | Center pane focused (sub-agent card) |
| `f` | Focus / expand FilesTouchedPanel | Center pane focused |
| `Esc` | Clear card selection → clear rollup filter → blur to sidebar | Center pane (cascading) |

`?` overlay updated by Dev. Footer hint bar shows `↑↓ navigate · Enter open in replay · f files · Esc back` when center pane focused.

### Animation

All animations clamp to 0 under `prefers-reduced-motion`. STUCK pulse becomes a 1-frame snap to the settled state.

---

## 14 · Accessibility

- All interactive elements keyboard-reachable; tab order: SidebarTabs → sidebar list → SessionHeader actions → SubAgentRollup chips → first SubAgentCard → … → FilesTouchedPanel rows → ActivityMiniStrip dots (skippable via skip-link).
- WCAG AA: STUCK orange (`--kind-subagent`) on `--bg-panel` audited at 4.5:1 (light) and 4.7:1 (dark). FAILED red (`--state-error`) audited at 4.6:1 / 4.8:1.
- Status conveyed by **icon + color + text** on every Badge (color-blind safe). The 4 rollup chips each use a distinct icon (`activity` / `check` / `alert-triangle` / `x-octagon`).
- `aria-live="polite"` region on `SubAgentRollup` announces count changes throttled to once per 2 s ("3 active, 2 done, 1 stuck"). STUCK transition gets a one-shot announcement: "subagent #3 — implement OAuth — has been inactive for 2 minutes" (throttled to 1 per 30 s per sub-agent).
- ActivityMiniStrip is `role="img"` with `aria-label` summarizing recent activity ("12 spans across main and dev in the last minute"); per-dot interaction stays mouse-only — keyboard users use Replay.
- Focus ring on cards: 2 px `--focus-ring` outset, never displaces content.

---

## 15 · References

- **Linear** — issue list and sub-issue grouping (`https://linear.app/`). Inspiration for: sidebar row two-line layout, card-based detail with quiet action links, sacred title slot. Why fits agent-viz: same triage primitive — "show me what needs me, don't make me parse a tree."
- **Cursor Background Agents sidebar** (`https://cursor.com/`). Inspiration for: real titles from first prompt, lifecycle implicit in ordering. We extend by making lifecycle explicit (Active/Idle/Ended tabs) and adding sub-agent grouping that Cursor still doesn't have (forum threads 131301, 157526 — see 01-competitors.md).
- **GitHub Actions job summary** (`https://github.com/<repo>/actions/runs/<id>`). Inspiration for: `[Active N · Done N · Stuck N · Failed N]` rollup chip pattern. Status buckets at the top, expandable detail below — the canonical CI pattern devs already read in seconds.
- **Raycast root view** (`https://raycast.com/`). Inspiration for: 240 px sidebar with pill-style tabs at top, native macOS feel, keyboard `1/2/3` for tabs.
- **Finder column view**. Inspiration for: `revealItemInDir` from FilesTouchedPanel, native click-target affordance.
- **Datadog APM service map / LangSmith trace tree** — explicitly *not* copied. Both render hierarchical traces; agent-viz iter-1 deliberately renders a flat status-bucketed cards view because triage > exploration in the 10-second window.
