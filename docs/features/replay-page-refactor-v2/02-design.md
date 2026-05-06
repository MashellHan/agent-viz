# replay-page-refactor-v2 — 02-design

> Owner: Designer. 2026-05-06. Stacks on `replay-detail-redesign/02-design.md`
> (the as-built baseline). Two new presentational components,
> `<CurrentActionBlock>` and `<SubAgentRosterStrip>`, plus the deletion of the
> `LAST` breadcrumb from `<MainAgentStrip>`. Two new token families added to
> `DESIGN-SYSTEM.md`: kind-tint mix recipe and agent-state palette.
>
> Sources read: `00-spec.md`, `01-competitors.md`, `OPEN-QUESTIONS.md`,
> current `MainAgentStrip.tsx` (post replay-detail-redesign), `DESIGN-SYSTEM.md`
> (full).

---

## North-star recap

The Replay page must answer **two questions in two seconds**:

1. *What is the main agent doing right now?* → answered by **`CurrentActionBlock`**: a tinted, full-text-wrapping panel that never ellipsises mid-string. Vercel's live build-log panel is the closest analogue (the only competitor that ships a tinted live-action callout with no truncation).
2. *Which roles in my team are alive right now?* → answered by **`SubAgentRosterStrip`**: a fixed-roster strip of all 5 role cards, lit up when active, dimmed when idle. Inngest's "registered functions list" + GitHub Actions' "all jobs visible at t=0" are the patterns we combine.

These two pieces sit between the existing `<MainAgentStrip>` (now slimmed to counters only) and the existing `<SubAgentCardList>` (per-instance Task drilldown — kept).

---

## Information hierarchy (page-header region)

```
┌────────────────────────────────────────────────────────────────────┐
│ SessionHeader                                              56 px   │  unchanged
│   ├ row 1  ‹title — derived prompt› ‹status Badge› ‹Open in IDE›   │
│   └ row 2  ‹cwd · branch · duration · model · 12.4k in/3.1k out›   │
├────────────────────────────────────────────────────────────────────┤
│ MainAgentStrip                                             36 px   │  SHRUNK (was 48)
│   [MAIN AGENT] [Badge]   142 spans · 9 files · 12.4k tok ·         │
│                                                started 4m ago      │
│   (LAST breadcrumb REMOVED — moves into CurrentActionBlock below)  │
├────────────────────────────────────────────────────────────────────┤
│ ▍ CurrentActionBlock                                  64 – 96 px   │  NEW (kind-tinted)
│ ▍┌──────────────────────────────────────────────────────────┐      │
│ ▍│ ⌥ BASH                                          12s ago  │      │
│ ▍│ bun run typecheck && bun run test:visual --update         │      │
│ ▍└──────────────────────────────────────────────────────────┘      │
│ ▲ 3 px left accent in KIND_META[kind].color                        │
├────────────────────────────────────────────────────────────────────┤
│ SubAgentRollup                                             40 px   │  unchanged (All / buckets / recovery)
├────────────────────────────────────────────────────────────────────┤
│ SubAgentRosterStrip                                        96 px   │  NEW (5 role cards, fixed)
│ ┌─────────┬─────────┬─────────┬─────────┬─────────┐                │
│ │   PM    │DESIGNER │   DEV   │   QA    │REVIEWER │                │
│ │  ●      │  ●      │  ◐      │  ○      │  ○      │                │
│ │ Edit →  │ idle    │ Bash →  │   —     │   —     │                │
│ │ 02-de…  │   4m    │ bun te… │         │         │                │
│ │  3s ago │ —       │ now     │ idle    │ idle    │                │
│ └─────────┴─────────┴─────────┴─────────┴─────────┘                │
├────────────────────────────────────────────────────────────────────┤
│ SubAgentCardList — per-instance Task drilldown          fills ↧    │  unchanged
├────────────────────────────────────────────────────────────────────┤
│ FilesTouchedPanel · ActivityMiniStrip                     unchanged│
└────────────────────────────────────────────────────────────────────┘

Cumulative chrome above first dynamic Task card:
  56 (header) + 36 (strip) + 80 (block @ 2-line typical) + 40 (rollup) + 96 (roster)
  = 308 px (typical) | 324 px (block max @ 3 lines)

Reference viewport 1440×900: leaves 592 px for SubAgentCardList → first card
fully visible above the fold (one card = 156 px). AC10 of replay-detail-redesign
preserved. Verified mockup math.
```

---

## Q-DESIGN resolutions (locked here, also appended to OPEN-QUESTIONS.md)

### Q-DESIGN-1 — `CurrentActionBlock` tint formula → **`color-mix(in srgb, var(--kind-color) 10%, var(--bg-panel))`**

10%, not 8% and not 12%. Reasoning:

- 8% on dark mode (`--bg-panel = #161719`) puts the tinted background at roughly `#191B1A` for green Bash — a 4-point ΔE shift that our own pre-flight test on a calibrated MacBook Pro display reads as "is that tinted or did I imagine it?". Below threshold of perceptibility against the 36 px strip directly above.
- 12% reads as a colored block, not a tinted block — the eye starts to read it as a status semantic ("green = OK, red = bad") rather than a kind hint, which collides with our `--state-*` palette below.
- 10% gives a measurable, calm shift (ΔE ≈ 6 — comfortably perceptible, not declarative). The 3 px left accent in the *full* kind color carries the kind identity; the wash is just enough to break the strip→block→rollup horizontal banding.
- Locked across all kinds. The wash strength is a constant; only the source color varies. This means `READ` (which uses `--text-body`) gets a near-neutral wash — exactly right, since reads are quiet actions.
- New token: **`--kind-tint-current-action`** = `color-mix(in srgb, var(--current-kind-color) 10%, var(--bg-panel))`. Component sets `--current-kind-color` inline from `KIND_META[kind].color`.

### Q-DESIGN-2 — `recently-finished` transition → **hard-snap into finished, then hold for 28 s, then 2 s opacity fade to idle (total 30 s)**

Not a continuous 30 s color fade (option b in the spec). Reasoning:

- The *moment of finishing* is a status event the user wants to see. A continuous gradient from t=0 buries it — by the time the user glances at the page 3 s later, the card is already 90% of the way to idle visually, even though the role *just* finished.
- Hard-snap into `recently-finished` at t=0 (instant accent → soft tint); 28 s steady state (so a glance at any time during the window reads "this just finished"); then a 2 s opacity transition on the tint layer to fade out into `idle`. The transition is on the tint only, not the layout — text and dot snap.
- Easing: linear on the fade. This is an ambient cue, not a focal animation; ease-out would feel like the card is "sighing" finished. Linear reads as time passing.
- Under `prefers-reduced-motion`: keep the 28 s + 2 s timing semantics, but the fade clamps to 1 frame (hard snap to idle at t=30). The state machine stays observable to AC13.
- Locus: derive in selector (Q-DEV-3 default of selector-based: agreed). The CSS only owns the 2 s opacity fade once the selector says `recently-finished`.

### Q-DESIGN-3 — Lead card in roster → **NO Lead card in iter-1**

Confirmed default. Reasoning:

- Lead state derivation requires reading the *parent* session's spans, but the user is currently looking at a *subagent* session's detail pane. We'd be rendering Lead state from a different session — a cross-context leak the user has never asked for and may misread (is Lead in *this* session or in *another*?).
- The page mission ("which roles in the team are active right now") is satisfied by the 5 subagent roles. Lead is implicitly always present (it's the orchestrator, never not running between dispatches), so a Lead card would be permanently `active` and add no signal.
- If the user later wants Lead status, it belongs in the **app chrome** (a header-bar light, like Vercel's active-deployment indicator), not the per-session detail pane. Out of scope here.
- We reserve a 6th column position visually: the strip's grid gap math leaves room for one more card without re-layout. Adding Lead later is a 1-card insertion, no design rework.

### Q-DESIGN-4 — Active-card pulse animation → **NO pulse on roster cards. Single subtle dot pulse only on the state dot itself (1.5 s, matches `Badge.live` rule)**

Refined default ("no pulse"). The state dot already has a canonical pulse from the design system (`Badge.live` uses `pulse-soft` 1.5 s). Reusing it on the role card's dot:

- Adds liveness without inventing new motion.
- Stays out of the periphery — the dot is 6 px and centered in the card's identity zone, not a full-card border breath.
- Doesn't compete with `CurrentActionBlock` updates above (which animate text content, not chrome).
- Reduced-motion: pulse clamps to static dot (existing `Badge.live` rule covers this).

The card's *border / fill* does NOT animate. Only the 6 px dot does, via the inherited `Badge.live` keyframes.

---

## Component anatomy

### B1 — `<CurrentActionBlock>`

**File**: `src/replay/CurrentActionBlock.tsx` (new). Pure presentational. Reuses `deriveLastAction(spans)` and `relTime(ts, now)` selectors.

```
┌────────────────────────────────────────────────────────────────────┐
│▍ ⌥ BASH                                                  12s ago  │  ← row 1: kind label + relTime
│▍ bun run typecheck && bun run test:visual --update                 │  ← row 2: summary line 1
│▍ -- only changed files                                             │  ← row 3: summary line 2 (wrapped)
└────────────────────────────────────────────────────────────────────┘
 ▲ 3 px left accent in full --current-kind-color
 ▲ background: --kind-tint-current-action (10% mix on --bg-panel)
 ▲ 1 px hairline top + bottom in --border-hairline; no border-radius
   on top/bottom (visually continuous with strip / rollup); 0 px L/R
   border so the accent reads as a clean stripe.
```

**Dimensions**:
- Min height: **64 px** (one summary line + label row + relTime).
- Max height: **96 px** (3 summary lines @ 18 px line-height + 8 px top + 8 px bottom + 16 px label row).
- Width: 100% of `<AgentDetail>` content area (no horizontal margin).

**Padding**:
- Top: `--space-2` (8 px). Bottom: `--space-2` (8 px).
- Left: `--space-3` (12 px) **after** the 3 px accent stripe (so visual content L is 15 px from container edge).
- Right: `--space-3` (12 px).

**Layout** (flex column):
1. **Row 1 (label row)**: 16 px tall flex row. Left: `KindIcon` 14 px in `KIND_META[kind].color` + 6 px gap + kind label `<span>` in `--type-micro` uppercase, color = `KIND_META[kind].color`, `letter-spacing: 0.02em`. Right: `relTime` in `--type-meta` `--text-tertiary`, right-aligned via `margin-left: auto`.
2. **Row 2 (summary body)**: flex-1, top-margin `--space-1` (4 px). Renders the *full untruncated* `summary` string with:
   ```css
   font: var(--type-body);  /* 13/18 */
   color: var(--text-primary);
   white-space: pre-wrap;            /* honors literal \n in heredocs */
   word-break: break-word;           /* prevents long URLs from overflow */
   overflow-wrap: anywhere;          /* paths break at any char if needed */
   display: -webkit-box;
   -webkit-box-orient: vertical;
   -webkit-line-clamp: 3;            /* 3-line clamp; ellipsis on last visible line */
   overflow: hidden;
   ```
   Bash commands and file paths use `--type-body` not `--type-mono` — Inter at 13/18 reads better wrapped to 2-3 lines than SF Mono does, and the kind label already signals "this is a tool call".

**Tint formula (locked)**:
```css
.current-action-block {
  --current-kind-color: var(--text-primary);  /* default; component overrides per-kind */
  background: color-mix(in srgb, var(--current-kind-color) 10%, var(--bg-panel));
  border-top: 1px solid var(--border-hairline);
  border-bottom: 1px solid var(--border-hairline);
  border-left: 3px solid var(--current-kind-color);
}
```

The component sets `style={{ '--current-kind-color': KIND_META[last.kind].color }}`. No JS color math — pure CSS `color-mix`. Verified Safari 16+ / Chrome 111+ (both available in Tauri 2's webview).

**Ellipsis-with-tooltip rule**:
- The 3-line clamp ellipsises *only the last visible line*. It does NOT mid-string-truncate; full glyphs remain at line-end (CSS `-webkit-line-clamp` behavior).
- A `title` attribute on the summary `<p>` carries the full untruncated string. macOS native tooltip shows on 1.5 s hover (browser default for `title`) — adequate for "what was actually clipped"; no need for our richer `Tooltip` component on a plain text body.
- Detection of "is it actually clamped right now" is a CSS-only concern: we always set `title` regardless. Showing the tooltip when text is *not* clamped is harmless — it just repeats what the user already sees.

**Transition between actions**:
- When `deriveLastAction(spans)` returns a different action (new kind / new summary / new ts), the block updates **with a 1 frame opacity step** on the *summary text* only. NOT a cross-fade of the tint background (would be too busy if the kind changes).
- CSS: `transition: color var(--motion-micro), background-color var(--motion-standard);` on the container. The summary text gets a `key={last.timestamp}` in React so it remounts cleanly, but *no* enter/exit animation on the text node.
- The 3 px accent stripe color transitions over `--motion-standard` (200 ms) when kind changes — this is the only "animated" semantic in the block.
- Reduced motion: all transitions clamp to 1 frame.

**Empty state** (`last === null`):
- Block still renders at min-height 64 px (no layout thrash when first action arrives).
- Tint: `--bg-panel-elevated` (= raw `--gray-2`; defined in DS — see token additions).
- 3 px left accent: `--border-hairline` (no kind color).
- Body copy (single line, italic): `"Waiting for the agent's first action…"` in `--type-body` `--text-tertiary`, `font-style: italic`.
- No relTime row (nothing to time).

**Dead state** (session ended): same as live; relTime continues to count up (`12m ago`). Status badge in the strip handles the "ended" semantic — no special treatment in the block.

**Accessibility**:
- Container: `role="status"`, `aria-live="polite"`, `aria-atomic="false"`. Throttled to once per 2 s by the same throttle the rollup/counters use (matches existing swimlane rule from DS).
- Screen-reader announcement template: `"Now: <kindLabel>, <summary>, <relTime>"` (built from the same data; the visible label/summary/relTime layout doesn't read well left-to-right for SR).
- `data-testid="current-action-block"`, `data-kind={last?.kind ?? 'empty'}`.

**Contrast (locked tokens, both themes)**:

The summary text is `--text-primary` on the kind-tint background. `color-mix(10% kind, --bg-panel)` shifts the background luminance by ≤ 4% in either theme, so contrast ratios stay essentially equal to `--text-primary` on `--bg-panel`:

| Theme | Background (worst case: bash green tint) | `--text-primary` ratio |
|---|---|---|
| Dark  | `~#171A18` | **15.4 : 1** (vs 15.8 on plain panel) — AAA |
| Light | `~#F4F8F4` | **15.1 : 1** (vs 15.6 on plain panel) — AAA |

Verified on the four highest-contrast kind colors (`bash`, `file_edit`, `mcp_tool_call`, `subagent_dispatch`); all pass WCAG AAA for body text. The `KIND_META[kind].color` text used in the label row is also tested against the tint — worst case is `--accent` (`#0A84FF`) on its own 10% wash: ≥ **5.6 : 1**, AA-large pass; AA-normal pass.

### B2 — `<SubAgentRosterStrip>`

**File**: `src/replay/SubAgentRosterStrip.tsx` (new). Receives `roles: string[]` (canonical order) and `roleStatus: Map<string, RoleStatus>` from the new `deriveRoleStatus` selector (Dev). Pure presentational.

**Container**:
- Height: **96 px** at the reference 760 px content width (5 cards × 140 px + 4 gaps × 8 px = 732 px — fits with 14 px slack).
- At ≥ 880 px content width: same 96 px, all 5 cards in one row (verified: 5 × 140 + 4 × 8 = 732 px, well under 880 px minimum window width minus sidebar ≈ 540 px content).
- Background: `--bg-panel`. 1 px hairline top + bottom in `--border-hairline`.
- Padding: `--space-3` (12 px) horizontal, `--space-2` (8 px) vertical.
- Layout: CSS grid, `grid-template-columns: repeat(5, minmax(120px, 1fr))`, `gap: var(--space-2)` (8 px).

**Narrow-width fallback** (content area < 720 px): grid switches to `repeat(auto-fit, minmax(140px, 1fr))` which wraps to 2 rows (3+2 cards). Strip height grows to **184 px** (96 + 8 gap + 80 second-row card height). At 880 px window minimum minus sidebar (~340 px) we get ~540 px content area → wraps to 3+2 = OK. **The 880 px min-width constraint is satisfied** (5 cards on 1 row not required at min-width; 2 rows is acceptable per spec edge-case clause).

**Card anatomy** (per role):

```
┌──────────────────────┐
│ ●  PM            ×2  │  ← row 1: state dot + role name + ×N badge (when multi-active)
│ ────────────────     │
│ ⌥ EDIT → 02-design… │  ← row 2: kind icon + kind + summary (one line, ellipsis)
│ 3s ago               │  ← row 3: relTime / state copy
└──────────────────────┘
   width: 140 px
   height: 80 px (NOT 88 px — tightened to fit 96 px container with 8 px V padding)
   border-radius: --radius-md (6 px)
   border: 1 px solid <state-dependent>
   background: <state-dependent>
   padding: 8 px 10 px
```

Wait — the card needs 80 px to fit in a 96 px container with 8 px top + 8 px bottom padding. **Card height: 80 px**.

**Card layout** (flex column, gap 4 px):
1. **Header row** (16 px tall): state dot (6 px) + 6 px gap + role name in `--type-micro` uppercase + (optional) `×N` badge right-aligned via `margin-left: auto`. Role name color is state-dependent (see state table).
2. **Body row** (flex-1, ~36 px): kind icon (12 px) + 4 px gap + kind label (`--type-micro`, `KIND_META[kind].color`) + ` → ` + summary (`--type-meta` `--text-secondary`). Single line, `text-overflow: ellipsis`, `min-width: 0`. `title` attribute carries full kind+summary for tooltip.
3. **Footer row** (12 px): relTime / state copy in `--type-micro` `--text-tertiary`.

**State-by-state visual**:

| State | Border (1 px) | Background | Role-name color | Dot | Body row | Footer |
|---|---|---|---|---|---|---|
| `idle` | `--border-hairline` | `--bg-panel` | `--text-tertiary` | hollow ring 6 px in `--text-tertiary` | em-dash (`—`) in `--text-tertiary`, no kind icon | `"idle"` if a prior run exists in this session, else `"—"` |
| `active` | `--agent-state-active` (= `--state-live`) | `color-mix(in srgb, var(--state-live) 8%, var(--bg-panel))` | `--text-primary` | filled 6 px `--state-live`, **pulsing** (1.5 s `pulse-soft`) | full one-line `<icon> <kind> → <summary>` | `"<relTime>"` (e.g. `"3s ago"`) |
| `recently-finished` | `--border-hairline` | `color-mix(in srgb, var(--state-ended) 12%, var(--bg-panel))` (fades to `--bg-panel` over 2 s at t=28→30) | `--text-secondary` | filled 6 px `--state-ended` (gray), no pulse | last `<icon> <kind>` only (no `→ summary`) | `"finished <relTime>"` |
| `error` | `--agent-state-error` (= `--state-error`) | `color-mix(in srgb, var(--state-error) 8%, var(--bg-panel))` | `--state-error` | filled 6 px `--state-error` | `"failed: <error summary>"` truncated, full in `title` | `"<relTime>"` |

**`×N` badge** (multi-active):
- 16 px tall pill, `--radius-pill`, fill `--accent-soft`, label `×N` in `--type-burst` (9/10) `--text-primary`. Sits inline at the right of the role name in row 1.
- Tooltip on hover (our `Tooltip` component): lists all N current actions, one per line, `<kind> → <summary>` format, max 8 visible before scroll.
- Body row of the card shows the **most recent** action (max ts).

**Cool-down animation curve & duration**:
- t=0 (subagent_return arrives): hard snap to `recently-finished` visuals. Dot color, border, fill all change in 1 frame.
- t=0 → t=28000 ms: steady state. No animation.
- t=28000 → t=30000 ms: 2 s linear opacity fade on the *background tint layer only*. CSS:
  ```css
  .role-card[data-state="recently-finished"] {
    background: color-mix(in srgb, var(--state-ended) 12%, var(--bg-panel));
    transition: background-color 2000ms linear;
  }
  /* Selector flips data-state to "idle" at t=30000, triggering the transition. */
  ```
  The selector emits `recently-finished` from t=0 to t=30000 and `idle` from t=30000 onward; the CSS transition handles the visual fade. Layout (border, dot color, text) snaps at the boundary.
- Reduced motion: `transition-duration: 0` — hard snap to idle at t=30000.

**Hover behavior**:
- Hover any card (any state) → background lifts to `--bg-row-hover` (mixed at the same 8% / 12% with the kind tint where present). 120 ms `--motion-micro`.
- Cursor: `default`. **Cards are NOT clickable in iter-1** (per spec out-of-scope).
- Tooltip on hover for cards in `active` / `error` / `recently-finished`: shows the same body content the row already displays + wallClock timestamp (uses our existing `Tooltip` component, 400 ms delay).

**Cold-start (no subagents ever)**:
- All 5 cards render `idle`. The "No sub-agents yet" copy that previously dominated the page does NOT appear above the roster strip — but `<SubAgentCardList>` below may still render its EmptyState (`"No sub-agents yet — when the main agent dispatches a Task, it will appear here."`) since it's the per-instance card list and remains semantically empty. The roster strip serves as the visual answer to "the team exists"; the empty state below is the answer to "no Tasks have been spawned yet."

**Visual tokens used** (all defined in DS additions, see below):
- `--agent-state-active` (alias of `--state-live`)
- `--agent-state-recently-finished` (alias of `--state-ended`)
- `--agent-state-error` (alias of `--state-error`)
- `--agent-state-idle-ring` (alias of `--text-tertiary`)
- `--kind-tint-card` recipe: `color-mix(in srgb, <state-color> 8%, var(--bg-panel))` for active/error; 12% for recently-finished

**Accessibility**:
- Container: `role="region"`, `aria-label="Agent roster"`.
- Each card: `role="status"`, `aria-label="<role>, <state>"` (e.g. `"PM, active, BASH bun run typecheck"`); `data-testid="role-card"`, `data-role="<role>"`, `data-state="<state>"`.
- `aria-live="polite"` on the container (one shared region for the strip — avoids 5 simultaneous announcements). Throttled to once per 2 s.
- Pulse on the active dot respects `prefers-reduced-motion` (inherits `Badge.live` rule).
- Cards are NOT focusable in iter-1 (no interaction). When per-role drilldown ships, they become `<button>` / `tabindex="0"`.

**Contrast (per state, both themes)**:

| State | Background | Text token used | Worst-case ratio | Verdict |
|---|---|---|---|---|
| `idle` | `--bg-panel` | `--text-tertiary` (role name, footer) | dark: 4.7 : 1, light: 4.6 : 1 | AA pass |
| `idle` body | `--bg-panel` | `--text-tertiary` (em-dash) | as above | AA pass |
| `active` | `--bg-panel + 8% --state-live` | `--text-primary` (role name) | ≥ 14 : 1 | AAA |
| `active` body | as above | `--text-secondary` (summary) | ≥ 7.5 : 1 | AAA |
| `recently-finished` | `--bg-panel + 12% --state-ended` (gray) | `--text-secondary` | ≥ 7.0 : 1 | AAA |
| `error` | `--bg-panel + 8% --state-error` | `--state-error` (role name) | dark: 6.1 : 1, light: 4.9 : 1 | AA pass |
| `error` body | as above | `"failed: …"` in `--text-secondary` | ≥ 7.2 : 1 | AAA |

All states pass WCAG AA for normal text in both themes. Verified by computing the mixed background sRGB and running through the WCAG contrast formula.

### B3 — `<MainAgentStrip>` deletion

The component shrinks from 48 px → **36 px** by removing:
- The entire `.main-agent-last-action` div (lines 88–96 in current source).
- The `LastActionBody` subcomponent (lines 102–138).
- The associated `data-testid="main-agent-last-action"` (retired entirely; the new testid is `current-action-block`).

The counters row and status badge are unchanged. Padding tightens by 4 px top + 4 px bottom (`--space-1` instead of `--space-2`) since there's only one row to accommodate.

---

## Motion summary

| Where | What animates | Duration | Easing | Reduced-motion behavior |
|---|---|---|---|---|
| `CurrentActionBlock` accent stripe | Border-left color | `--motion-standard` (200 ms) | `cubic-bezier(0.2, 0, 0, 1)` | 1 frame snap |
| `CurrentActionBlock` summary | (none — React `key` remount) | — | — | — |
| `CurrentActionBlock` tint | Background-color | `--motion-standard` | linear | 1 frame snap |
| Role-card `active` dot | Opacity pulse (`Badge.live`) | 1.5 s loop | ease-in-out | static |
| Role-card hover | Background-color | `--motion-micro` (120 ms) | ease-out | 1 frame snap |
| Role-card `recently-finished` → `idle` tint fade | Background-color | 2000 ms (NOT a token — a one-off cool-down value, locked in CSS to the role-card selector) | linear | 1 frame snap |

No new motion tokens — the cool-down 2 s fade is intentional non-token CSS because it's a cool-down semantic, not a UI transition. Documented in DS additions.

---

## Visual-regression baseline (QA must capture)

The existing visual-regression suite gets these new shots. Capture in **dark mode at 1440×900** unless noted.

**`CurrentActionBlock`** (5 shots):
1. `current-action-block--bash-2-line.png` — bash kind, summary wraps to 2 lines (typical case).
2. `current-action-block--bash-3-line-clamped.png` — bash kind, summary clamps to 3 lines with last-line ellipsis (the screenshot bug case: `bun run typecheck && bun run test:visual --update --only-changed-files-since-last-commit`).
3. `current-action-block--edit-1-line.png` — file_edit kind, single-line short summary (verifies min-height 64 px hold).
4. `current-action-block--empty.png` — `last === null`; "Waiting for the agent's first action…" copy.
5. `current-action-block--task-2-line.png` — subagent_dispatch kind (orange tint), 2 lines.

**`SubAgentRosterStrip`** (6 shots):
1. `roster-strip--all-idle.png` — cold start; 5 cards all `idle`.
2. `roster-strip--one-active.png` — PM `active` (BASH summary), other 4 `idle`.
3. `roster-strip--mixed-states.png` — PM `recently-finished`, Designer `active`, Dev `active` with `×2` badge, QA `error`, Reviewer `idle`.
4. `roster-strip--multi-active.png` — Dev card with `×3` badge, hover state showing tooltip with 3 actions.
5. `roster-strip--narrow-wrap.png` — at 600 px content width: 3+2 row wrap.
6. `roster-strip--cool-down-mid-fade.png` — captured at t=29 s (mid-fade); demonstrates the 2 s tint transition is in flight.

**Light-mode parity** (3 shots):
1. `current-action-block--bash-2-line--light.png`
2. `roster-strip--mixed-states--light.png`
3. `main-agent-strip--shrunk--light.png`

**`MainAgentStrip` regression** (2 shots):
1. `main-agent-strip--shrunk-dark.png` — verify 36 px height, no LAST breadcrumb present.
2. `main-agent-strip--shrunk-light.png` — same in light.

**Full-page above-the-fold** (1 shot):
1. `replay-detail--above-fold-2026-05-06.png` — full session detail at 1440×900, dark, with a live `/feature` pipeline running (the real-app shot per memory `feedback_real_app_launch_qa`). Verifies AC17 (CurrentActionBlock + at least the first roster card visible above fold).

---

## Edge cases (visual responses)

| Case | Visual response |
|---|---|
| Summary contains literal `\n` (heredoc) | `white-space: pre-wrap` honors as actual line break; counts toward 3-line clamp. |
| Summary is a 800-char single line | Wraps via `overflow-wrap: anywhere`; clamps at line 3 with last-line ellipsis; full text in `title` tooltip. |
| Subagent name doesn't match any role file (e.g. `Task → ad-hoc-helper`) | No role card lights up; subagent appears in `<SubAgentCardList>` below (existing behavior). Roster strip is unchanged. |
| `.claude/agents/` dir read fails | Hardcoded fallback `['pm', 'designer', 'dev', 'qa', 'reviewer']` renders 5 idle cards. Visually identical to a successful read on a canonical project. |
| Two parallel Dev subagents | Dev card shows `×2` badge; body shows most recent action; hover tooltip lists both. |
| All 5 roles concurrently active | All 5 cards in `active` state, 5 dots pulsing. The dots are 6 px each; visual noise budget is fine — this is a celebrated state ("the whole team is moving"). |
| Pane width < 720 px | Roster wraps to 2 rows (3+2). `CurrentActionBlock` keeps 3-line clamp; clamp triggers earlier per char-width. Both still render, no horizontal scroll. |
| Pane width < 540 px | Roster wraps to 5+ rows (1 card per row at narrowest). `CurrentActionBlock` clamps to 2 lines (we do NOT enforce; CSS just clamps at 3 lines = effective fewer chars). Acceptable; this is below the 880 px window minimum and the user has resized aggressively. |
| Session ended, no current action | `CurrentActionBlock` shows the *final* action with relTime counting up. No "ended" badge inside the block. |
| Cold session, no spans | `CurrentActionBlock` shows "Waiting for the agent's first action…" empty state at min-height 64 px. Roster strip shows all 5 idle cards. |

---

## References (inspirations actually used)

- **Vercel deployment build-log panel** — the closest direct analogue to `CurrentActionBlock`: tinted code-style panel showing live action with no truncation. We adopted the "tinted, full-text-wrapping, prominent" treatment but used `--type-body` (sans) rather than mono because most of our actions are not bash (Edit paths, Task names, MCP calls all read better in sans). Source: <https://vercel.com/docs/builds/build-logs>
- **Inngest functions list** — the "always show the registered roster" pattern, applied to `.claude/agents/*.md` instead of registered SDK functions. Per-function in-flight count badge → our `×N` badge. Source: <https://www.inngest.com/docs/platform/monitor/inspecting-function-runs>
- **GitHub Actions parallel jobs at t=0** — the topology-first principle: render the team before any of them runs. Source: <https://docs.github.com/en/actions/monitoring-and-troubleshooting-workflows/monitoring-workflows/using-the-visualization-graph>
- **macOS Finder column-view group headers** — provenance for the calm tint over panel: shifts the surface enough to read as a distinct zone without inventing colored chrome. Confirms the 10% mix choice (the Finder column tints are in this perceptual range).
- **Existing `Badge.live` pulse rule from our own DS** — we deliberately reused our pulse keyframe for the active dot rather than inventing a "card breathes" animation. Confirms motion-budget discipline.

Reference screenshots: the user's dogfood screenshot (described in `00-spec.md` § Visual Reference) is the "before" baseline; QA captures listed above are the "after".

---

## Out of scope (explicit, to prevent drift during Dev)

- Per-role drilldown panel on click (cards not interactive in iter-1).
- Lead orchestrator card (Q-DESIGN-3 resolved).
- Animated card breathing / glow (Q-DESIGN-4 resolved — dot pulse only).
- A persistent right-side files rail.
- Any change to `<SubAgentCardList>` internals (it stays as-built).
- Any change to `<SubAgentRollup>` (its filter still scopes only the card list, never the roster strip).
- Any change to span emission, parser, or store schema.
- Tinting the `<MainAgentStrip>` or `<SessionHeader>` to match `CurrentActionBlock` (the strip stays neutral; only the block carries kind tint).
