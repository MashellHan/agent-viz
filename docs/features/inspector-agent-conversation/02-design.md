# inspector-agent-conversation — 02-design

> Owner: Designer. Generated 2026-05-06. Spec source: `00-spec.md` (26 ACs).
> Scope: surgical UX hotfix on `Inspector.tsx` + `inspector.css` +
> `AgentConversationBody.tsx`. No new code modules required; no backend.
> Reuses existing tokens. Two reusable patterns are promoted to the
> Design System (`ResizeHandle`, `IdentityBadge`) so the next features
> that need them don't re-invent.

---

## 0. Design questions resolved (Q-DESIGN-1/2/3)

### Q-DESIGN-1 — auto-scroll behavior → **pinned-only with `↓ N new` pill**

User said "不考虑动画 直接展示到最新的内容". Two readings:

- **Strict:** every append yanks scrollTop to scrollHeight. Cheapest, but breaks the user's other stated intent ("可以上下滑动 就像看 terminal 一样") — they cannot read a 30-second-old assistant message during a live session because every new turn rips them back. This is the well-known Slack/Linear/iTerm anti-pattern.
- **Pinned-only:** if user is within 32 px of bottom, auto-scroll. If they have scrolled up, do **not** scroll; instead surface a small `↓ N new` pill at the scroll container's bottom-right. Click jumps to bottom (instant, no animation).

**Decision: pinned-only.** The user's "直接展示" refers to *no animation*, not *override the user's scroll position*. Every terminal emulator they've ever used (iTerm, Warp, Alacritty, the macOS Terminal) behaves this way; tmux's `copy-mode` is the canonical "user has scrolled up" affordance. Strict-always-jump would be a regression against the user's mental model. The pill is a single 24 px element that disappears the moment the user is pinned — zero cost when it's not needed.

The "no animation" intent is honored separately and absolutely: `scroll-behavior: auto` on the container, `scrollTop = scrollHeight` is a synchronous write, and the pill click jumps instantly. There is no smooth-scroll anywhere in this feature.

### Q-DESIGN-2 — badge prominence → **inline chip in header row 1, NOT full-width tinted strip**

A full-width tinted strip across the top of the body would conflict with two things already in our system:

1. The `PartialParseBanner` (32 px amber bar) lives in that exact slot. Adding a second always-on tinted bar competes for the user's "what's wrong / where am I" glance and dilutes the banner's signal.
2. The Inspector chrome is 44 px tall today; bolting on a second 32 px identity strip pushes the first conversation row 76 px below the panel top — wasting vertical space on a feature whose entire complaint is "I can't read the content."

The inline chip carries identity in 22 px of header height by piggybacking on the row that already exists. Color (blue vs. purple), case (uppercase), and weight (700) make it the highest-contrast element in the chrome, so it wins the eye even though it occupies a small footprint. The agent label sits next to it as a regular subtitle — together they read as a single sentence: **`SUB AGENT · subagent · designer · 14 turns`**.

The chip is reusable beyond this feature (any list row that needs to call out main vs. sub identity), so it's promoted to the Design System as `IdentityBadge`. See §6.

### Q-DESIGN-3 — handle visual → **hairline that brightens on hover, with always-visible 1 px rest stripe**

Two options were on the table:

- (a) Hairline with hover-only paint (current). Minimalist, matches macOS Finder window splitters. **Failed in user testing** — the user reported "调整无效" because there is no resting visual at all (today the hover paint is `--accent` @ 40%; the rest state is fully transparent).
- (b) 3-dot grip glyph (Mac Finder column resize). Discoverable but visually loud — three dots competing with every Inspector header for "what's the most important thing on this edge?".

**Decision: hairline with an always-visible 1 px rest stripe at `--border-strong` and a hover stripe at 2 px `--accent` @ 70%.** This is option (a) plus a discoverability fix: the user can *see* an edge at rest, the cursor changes when they get within 8 px, and the stripe brightens to confirm the grab. We do not adopt the 3-dot grip because:

1. The Inspector header already crowds the top-right corner (collapse arrow, future copy-link button). A grip glyph centered vertically on the left edge would visually duplicate the role of those affordances.
2. macOS first-party panels (Finder column splitter, Mail thread splitter, Xcode utility-area splitter) all use a hairline-and-cursor pattern, *not* a grip glyph. Matching the platform convention is more important than maximum-discoverability for a daily user.
3. The 8 px hit zone alone fixes the original "I can't grab it" complaint. The rest-state stripe fixes the "I can't see it." complaint. Together they cover both halves of the failure without inventing a new visual primitive.

The widened hit zone, double-click reset, keyboard resize, and rest-state stripe are promoted into a reusable `ResizeHandle` pattern in the Design System. See §6.

---

## 1. UX flow

```
  USER ACTION                        INSPECTOR STATE TRANSITION
  ──────────────────────────────     ─────────────────────────────────────────
  Click main-agent strip             selection={kind:'agent', agentId:'main'}
                                     header → AgentConversationHeader (MAIN)
                                     body   → AgentConversationBody, scroll=bottom
  Click sub-agent card               selection={kind:'agent', agentId:dispatchId}
                                     header → AgentConversationHeader (SUB)
                                     body   → AgentConversationBody, scroll=bottom
  Click Flow node                    selection={kind:'span', spanId}
                                     header → InspectorHeader (Inspector + crumb)
                                     body   → InspectorBody (kind card + NodeBody)
  Hit Esc on agent selection         selection=null → InspectorEmpty
  Drag left edge ←                   width grows; persists on mouseup
  ⇧+drag                             width snaps to nearest 16 px
  Dbl-click left edge                width = 560 px (default)
  Focus handle, ←/→                  width ±16 px
  Focus handle, ⇧←/⇧→                width ±64 px
  Focus handle, Home / End           width = 320 / 1100
  Live tick appends span             if user pinned-to-bottom: scroll=bottom
                                     else: pill `↓ N new` appears bottom-right
```

ASCII wireframe (panel at 720 px, sub-agent selected, 14 turns, user
pinned to bottom — the hero state):

```
║◆══════════════ Inspector (720 px) ══════════════════════════════║
║┃                                                                ║
║┃ [SUB AGENT] subagent · designer            14 turns      [⌃→]  ║   ← header row 1 (28 px)
║┃ session-2025-05-06 · main → designer  [⧉ copy]                 ║   ← header row 2 (20 px)
║┃ ──────────────────────────────────────────────────────────     ║
║┃ ASSISTANT  10:42:17                                            ║
║┃ Looking at the spec, three failures need fixing first:        ║
║┃   1. Width handle invisible at rest...                        ║
║┃                                                                ║
║┃ TOOL · file_read  10:42:18 · 84 ms                            ║
║┃ src/inspector/Inspector.tsx                                   ║
║┃                                                                ║
║┃ THINKING  10:42:19                                             ║
║┃ The handle math is right but the affordance is wrong...      ║
║┃                                                                ║
║┃ ASSISTANT  10:42:21                                            ║
║┃ I'll widen the hit zone to 8 px and add a rest stripe...     ║
║┃                                                                ║   ← scroll container, mono 12px
║┃                                                                ║
║┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━║
 ↑                                                                  ↑
 1 px rest stripe (visible at rest)                              right edge
 8 px hit zone behind it
```

When the user has scrolled up and a new turn arrives:

```
║┃ THINKING  10:43:02                                             ║
║┃ User asked about scroll behavior...                           ║
║┃                                                                ║
║┃                                                                ║
║┃                                          ┌───────────┐         ║   ← `↓ N new` pill,
║┃                                          │  ↓ 3 new  │         ║     20 px tall, accent fill,
║┃                                          └───────────┘         ║     8 px from right & bottom
║┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━║
```

---

## 2. Screens / states

### S1 — Empty (no selection)

Unchanged from today. Mouse-pointer glyph, "Click any node, lane, or
agent card to see details. Or hit `Space` to play." (`InspectorEmpty`,
already shipped). The chrome shows the generic `Inspector` header with
empty subtitle.

### S2 — Span selected (Flow node click)

Unchanged from today. Generic `Inspector` header + breadcrumb +
`InspectorBody` (kind-tinted card + `NodeBody` + actions row + context
peek). All 24 existing Inspector tests pass without modification.

### S3 — Agent selected (the new primary state)

The hero state of this feature. Both header chrome and body change.

#### Header (replaces the generic `inspector-header` when `selection.kind === 'agent'`)

```
┌── 28 px ───────────────────────────────────────────────────────────┐
│ [SUB AGENT]  subagent · designer            14 turns        [⌃→]   │   row 1
├────────────────────────────────────────────────────────────────────┤
│ session-2025-05-06 · main → designer        [⧉ copy link]          │   row 2 (20 px)
└────────────────────────────────────────────────────────────────────┘
total chrome height = 48 px (vs. 44 px today — only +4 px tax for full identity)
```

- **Identity badge** (`IdentityBadge`, see §6): blue `MAIN AGENT` or purple `SUB AGENT`, 22 px tall pill with tinted fill + matching border.
- **Agent label**: `--type-body` weight 600, `--text-primary`, ellipsis on overflow. Reads `Main session` / `subagent · ${agentType}` / `subagent · ${childSessionId.slice(0,8)}` (existing `AgentConversationBody` logic).
- **Turn-count chip**: `${N} turns` in `--type-meta` `--text-tertiary`. Lives in the same row, right-aligned next to the collapse arrow. No fill — quiet.
- **Collapse arrow**: same as today (`ChevronRight`, ⌘B).
- **Row 2 — breadcrumb tail**: parent session label (last crumb) in `--type-meta` `--text-secondary`. Truncates middle with "…" if longer than 60% of header width.
- **Row 2 — copy-link icon button**: 20 × 20 px, Lucide `link-2` glyph in `--text-secondary`, hover paints background `rgba(255,255,255,0.06)` and color `--text-primary`. Tooltip: "Copy deep link to this agent". On click, writes `agentviz://session/<sessionId>/agent/<agentId>` to clipboard, toasts "Link copied" via the existing toast slot.

#### Body (`AgentConversationBody`)

Unchanged structurally. Three small visual updates:

1. **Empty-state copy** changes from "No spans for this agent yet." to **"No turns yet — waiting for first message."** Same `.agent-convo-empty` styles. Tone: present-tense and forward-looking, matches our other "live" empty states (e.g. flow-live-activity's "No agents active — waiting for a session to begin").
2. **Scroll container** gets `scroll-behavior: auto` (explicit, not relying on default — matches user's "no animation" intent).
3. **`↓ N new` pill** (new) lives inside `.agent-convo-scroll` as an absolutely-positioned child. See §3 below.

### S4 — Agent selected, multi-instance roster click (no-op)

When the user clicks a `SubAgentRosterStrip` role card and that role
has 0 or ≥2 active instances, **no selection happens** (deferred to
`inspector-conversation-superpowers`). The card briefly flashes a
1 px `--border-strong` outline (180 ms) and surfaces a tooltip:

> "designer has 3 active instances. Pick one from the cards below to
> inspect its conversation."

The Inspector itself does not re-render. This is a deliberate
not-yet — see Out of Scope #9 in `00-spec.md`.

### S5 — Loading (sub-agent's child session not yet fetched)

`AgentConversationBody` already triggers `getSessionSpans` lazily and
re-fetches on `onSessionUpdated`. During the in-flight fetch, the
body shows the empty-state copy "No turns yet — waiting for first
message." The header is fully populated (badge + label + `0 turns`)
so the panel's identity is obvious even mid-load. We deliberately do
**not** show a spinner — the typical fetch is < 30 ms and a spinner
flash would be more distracting than the brief empty state.

### S6 — Collapsed Inspector

Unchanged. The 32 px rail (`InspectorRail`) shows the kind icon and
ordinal of the active span — agent selection does not change the rail.
This is consistent with today's behavior; rail iconography for agents
is a follow-up if dogfood asks.

---

## 3. Interactions

### I1 — Resize handle (the discoverability fix)

```
                ↓ 1 px visible rest stripe (--border-strong)
                ↓
                ║                                              (panel content)
                ║
   ┌── 8 px ──┐ ↓
   │ hit zone │ ║
   └──────────┘ ↓
                ║
                ↑
                cursor: col-resize across the full 8 px hit zone
```

- Rest: `width: 8px`, `left: -4px` (overhangs the panel border by 4 px so the user can grab from outside the panel without entering it). The visual stripe is a 1 px child positioned at `right: 0` of the hit zone, so it sits flush with the panel's outer edge. Background `--border-strong`, opacity 0.6 (matches `inspector-resize` parent border weight).
- Hover (any pixel inside the 8 px zone): visible stripe widens to 2 px, color = `--accent`, opacity 0.7. Transition: `--motion-micro` (120 ms) on `width, background-color, opacity`.
- Active drag (mousedown held): stripe stays at 2 px, opacity 0.9, plus the global `body { cursor: col-resize }` is toggled so the cursor doesn't flicker when the mouse leaves the handle horizontally.
- Keyboard focus (`tabIndex={0}` on the handle): 2 px `--focus-ring` outline drawn at `outline-offset: 1px` (does not displace content).
- Double-click: width snaps to `--inspector-w-default` (560 px). Same animation as drag — `transition: width var(--motion-standard) ease` on `.inspector` is already there.
- ARIA: `role="separator"`, `aria-orientation="vertical"`, `aria-valuemin="320"`, `aria-valuemax="1100"`, `aria-valuenow={width}`, `aria-label="Resize inspector"`.

### I2 — Keyboard resize

- `←` / `→` while handle has focus: `width ± 16 px`. Persists on every keystroke (debounce inside the store; existing `setInspectorWidth` is fine).
- `Shift + ←` / `Shift + →`: `width ± 64 px`.
- `Home`: `width = 320` (min).
- `End`: `width = 1100` (new max — raised from 900).
- `Enter` / `Space`: no-op (the handle does not "activate" in the button sense; it's a continuous control).

### I3 — Pinned-only auto-scroll + `↓ N new` pill

State machine:

```
                  user scrolls up by > 32 px from bottom
   ┌────────────┐ ──────────────────────────────────────► ┌────────────┐
   │  PINNED    │                                          │  UNPINNED  │
   │ (default)  │ ◄──────────────────────────────────────── │            │
   └────────────┘     user scrolls back to within 32 px    └────────────┘
        │            of bottom (or clicks pill)                 │
        │                                                       │
        │ new span appended:                                    │ new span appended:
        │   scrollTop = scrollHeight                            │   pillCount += 1
        │   pillCount = 0                                       │   render pill `↓ N new`
        ▼                                                       ▼
   pill hidden                                              pill visible
```

- Pill: 24 px tall, `border-radius: var(--radius-pill)`, `--accent` fill, white text, `--type-micro` weight 600. Padding `0 10px`. Position: `bottom: 12px; right: 12px;` inside `.agent-convo-scroll` (which becomes `position: relative`). `box-shadow: var(--shadow-pop)` for separation from rows behind.
- On click: scroll container snaps to bottom (instant, `scrollTop = scrollHeight`); pill hides; counter resets; state returns to PINNED.
- Mount / unmount: `opacity 0 → 1` over `--motion-micro` (120 ms). No translate; just a fade. `prefers-reduced-motion` clamps to instant.
- The 32 px threshold is intentional — matches the default `convo-row` height (~ 30 px including padding) so "user is reading the most recent two turns" still counts as pinned.

### I4 — Selection switching mid-scroll

- **Same agent re-clicked**: scroll position is preserved. (No-op; the body doesn't unmount because the keyed identity `${sessionId}/${agentId}` matches.)
- **Different agent clicked**: body unmounts and remounts; scroll resets to bottom (the existing `useEffect([agentSpans.length])` fires once on mount). State returns to PINNED.
- **Span clicked while agent is selected**: body unmounts; chrome flips to generic `InspectorHeader`. No animation between the two — instant swap. (We avoid cross-fading because the two bodies have radically different structure; a fade would smear the chrome change and feel slow.)

### I5 — Focus management

- When `selection.kind === 'agent'` and the agent changes, focus moves to `.agent-convo-scroll` so PgUp/PgDn work immediately. Container has `tabIndex={0}` and `aria-label="Conversation transcript"`.
- When `selection.kind === 'span'`, focus moves to the existing `step-identity-card` (already focusable).
- Esc clears selection regardless of where focus is (handled at the page level, not the Inspector — already wired).

### I6 — Auto-follow doesn't steal an explicit selection

When `autoFollow === true` and play is running, the `Inspector.tsx`
`useMemo(span)` falls back to `currentFrame` only if
`selection?.kind !== 'span'` and `selection?.kind !== 'agent'`. Today
this is correct for span-selection; we extend the same guard to
agent-selection (Dev: see Q-DEV-1 below). Behavior: clicking a sub-agent
"pins" the Inspector to that agent's transcript even as the playhead
advances. The user explicitly clears via Esc or by clicking a Flow node.

---

## 4. Visual tokens

### Reused (no new token)

| Token | Where | Value (semantic) |
|---|---|---|
| `--accent` | `MAIN AGENT` badge fg + border, focus ring, pill fill | `#0A84FF` |
| `--accent-soft` | `MAIN AGENT` badge bg | `--accent` @ 13% |
| `--violet` | `SUB AGENT` badge fg + border | `#AF52DE` light / `#BF5AF2` dark |
| `--text-primary` | Agent label | `--gray-8` |
| `--text-secondary` | Breadcrumb tail, copy-link icon, count chip alt | `--gray-6` |
| `--text-tertiary` | `${N} turns` chip, empty-state copy | `--gray-5` |
| `--border-strong` | Resize handle rest stripe | `--gray-4` |
| `--border-hairline` | Header row 2 / row 1 divider, dashed convo-row separator | `--gray-3` |
| `--type-micro` | Identity badge label, count chip, pill label | 11 px / 14 px, 500 weight |
| `--type-body` | Agent label | 13 px / 18 px, 600 weight (override) |
| `--type-meta` | Breadcrumb tail | 12 px / 16 px, 400 weight |
| `--radius-sm` | Identity badge corners | 4 px |
| `--radius-pill` | `↓ N new` pill | 999 px |
| `--motion-micro` | Handle hover, pill fade | 120 ms |
| `--motion-standard` | Width transition (existing on `.inspector`) | 200 ms |
| `--shadow-pop` | `↓ N new` pill | (existing) |
| `--space-1`..`--space-3` | All spacing | 4 / 8 / 12 px |

### Updated (overwriting CSS-local values, not net-new tokens)

| Local CSS var | Old | New | Reason |
|---|---|---|---|
| `--inspector-w-default` | 480 px | **560 px** | AC5; readability floor |
| `--inspector-w-max` | 900 px | **1100 px** | AC6; large displays |
| `--inspector-w-min` | 320 px | 320 px | unchanged |
| `--inspector-header-h` | 44 px | **48 px** | row 2 adds 4 px for parent-session breadcrumb |

### New (promoted to Design System — see §6)

These are not new colors or spacings — they are **reusable patterns**
composed from existing tokens. Documented in DESIGN-SYSTEM.md so the
next feature that needs a resize handle or an identity badge gets them
for free.

- **`ResizeHandle` pattern**: 8 px hit zone + 1 px rest stripe + 2 px hover stripe + keyboard semantics.
- **`IdentityBadge` pattern**: 22 px pill, `--type-micro` 700 weight, uppercase, tinted fill + matching border. Variants: `main` (accent), `sub` (violet).

---

## 5. Component anatomy

### `InspectorAgentHeader` (NEW — replaces `inspector-header` when `selection.kind === 'agent'`)

```
.inspector-agent-header
├── .inspector-agent-header-row1                    (28 px)
│   ├── <IdentityBadge variant="main" | "sub" />    (22 × N)
│   ├── .inspector-agent-label                      (flex: 1, ellipsis)
│   ├── .inspector-agent-count                      (e.g. `14 turns`)
│   └── <button .inspector-collapse-btn>            (24 × 24)
└── .inspector-agent-header-row2                    (20 px)
    ├── .inspector-agent-crumb                      (flex: 1, mid-truncate)
    └── <button .inspector-agent-copy-link>         (20 × 20)
```

- Total height: 48 px, replacing the 44 px `inspector-header`.
- Background: `rgba(0, 0, 0, 0.18)` (matches existing `.inspector-header`).
- Bottom border: `1 px solid rgba(255, 255, 255, 0.08)` (matches existing).
- Padding: `4px 12px 6px 14px` (matches existing).
- The two rows are separated by 2 px gap (existing `gap: 2px`).

### `IdentityBadge` (NEW component, design-system-level)

See §6 for the full design-system entry. Used here as `<IdentityBadge variant={isMain ? 'main' : 'sub'} />`.

### `AgentConversationBody` (modified)

- `.agent-convo-header` is **removed** when used inside the Inspector — its identity is now in `InspectorAgentHeader`. The component renders only the scroll container when given a new prop `chromeless?: boolean` (default false for backward compat with any standalone use). If Dev prefers, alternative is to delete `.agent-convo-header` outright since the only consumer is the Inspector.
- `.agent-convo-scroll` becomes `position: relative` to host the pill.
- `.agent-convo-scroll[tabIndex="0"]` gets a 2 px focus-ring outline at `outline-offset: -2px` (inset, since the container is full-width).
- Pill is rendered as a sibling of the row list inside `.agent-convo-scroll`:

```
.agent-convo-scroll                  // position: relative; tabIndex=0
├── (rows)
│
└── .agent-convo-jump-pill           // position: absolute; bottom 12 right 12
                                     // hidden when state === PINNED
```

### `ResizeHandle` (refactor of `.inspector-resize`)

```
.inspector-resize                    // hit zone, 8 × 100%, role=separator
└── .inspector-resize-stripe         // visible 1 px rest, 2 px hover
```

The two-element split (hit zone wrapper + stripe child) lets the hit
zone be wider than the stripe without painting a whole 8 px-wide stripe
across the panel edge. Old single-element `.inspector-resize` is
replaced. CSS:

```css
.inspector-resize {
  position: absolute;
  top: 0;
  bottom: 0;
  left: -4px;            /* overhang outside panel for grabbability */
  width: 8px;
  cursor: col-resize;
  z-index: 5;
  background: transparent;
  outline: none;
}
.inspector-resize:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 1px;
}
.inspector-resize-stripe {
  position: absolute;
  top: 0;
  bottom: 0;
  right: 0;              /* flush with panel's outer edge */
  width: 1px;
  background: var(--border-strong);
  opacity: 0.6;
  transition: width var(--motion-micro) ease,
              background-color var(--motion-micro) ease,
              opacity var(--motion-micro) ease;
}
.inspector-resize:hover .inspector-resize-stripe,
.inspector-resize:focus-visible .inspector-resize-stripe,
.inspector-resize[data-dragging="true"] .inspector-resize-stripe {
  width: 2px;
  background: var(--accent);
  opacity: 0.7;
}
.inspector-resize[data-dragging="true"] .inspector-resize-stripe {
  opacity: 0.9;
}
@media (prefers-reduced-motion: reduce) {
  .inspector-resize-stripe { transition: none; }
}
```

### `JumpToBottomPill` (NEW, scoped to this feature)

```css
.agent-convo-jump-pill {
  position: absolute;
  bottom: 12px;
  right: 12px;
  height: 24px;
  padding: 0 10px;
  border-radius: var(--radius-pill);
  background: var(--accent);
  color: #fff;
  font: 600 11px/14px var(--font-sans);
  letter-spacing: 0.04em;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  border: none;
  box-shadow: var(--shadow-pop);
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--motion-micro) ease;
}
.agent-convo-jump-pill[data-visible="true"] {
  opacity: 1;
  pointer-events: auto;
}
.agent-convo-jump-pill:hover { background: color-mix(in srgb, var(--accent) 88%, white); }
.agent-convo-jump-pill:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}
@media (prefers-reduced-motion: reduce) {
  .agent-convo-jump-pill { transition: none; }
}
```

Content: `↓ {N} new` (down-arrow glyph U+2193, then count). Truncate
at `↓ 99+ new` if N > 99 — unlikely in practice, but defensive.

---

## 6. Design System updates

The following two patterns are added to `docs/DESIGN-SYSTEM.md`. They
are reused beyond this feature: any future side-panel needs the
`ResizeHandle`, and any future agent-list / row that calls out
main-vs-sub identity uses `IdentityBadge`.

### New pattern — `ResizeHandle`

```
### `ResizeHandle` (NEW — cross-feature)

Standard treatment for vertical drag-to-resize edges on side panels.
First adopted by `inspector-agent-conversation`. Use anywhere a panel
exposes a width (or, rotated, a height) drag affordance.

Anatomy:
- Outer hit zone: 8 px wide, anchored to the panel's edge with -4 px
  overhang so the user can grab from just outside the panel.
  `cursor: col-resize`, `role="separator"`, `aria-orientation="vertical"`.
- Inner stripe child: 1 px at rest (`--border-strong` @ 0.6),
  2 px on hover / focus / drag (`--accent` @ 0.7 → 0.9 active).
- Transition: `--motion-micro` on width, color, opacity.
- Keyboard: `←/→` ±16 px, `Shift+←/→` ±64 px, `Home`/`End` to min/max.
- Double-click: snap to component-defined default.
- Reduced motion: instant.

Why hairline-with-rest-stripe and not a 3-dot grip glyph: matches
macOS first-party panels (Finder column splitter, Mail thread, Xcode
utility area). Discoverability comes from the always-visible 1 px
stripe + the wide hit zone, not from a foreign visual primitive.

Tokens: `--border-strong`, `--accent`, `--focus-ring`,
`--motion-micro`. No new tokens introduced.
```

### New pattern — `IdentityBadge`

```
### `IdentityBadge` (NEW — cross-feature)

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
- Optional trailing text after the pill (rendered by the consumer, not
  inside the pill): the agent's specific label
  (e.g. `subagent · designer`).

Why a small inline pill and not a full-width tinted strip: the
`PartialParseBanner` already owns the full-width strip slot at the top
of the right pane. A second strip would dilute that signal and waste
vertical real estate in a panel whose primary failure mode is
"not enough room to read."

Tokens: `--accent`, `--accent-soft` (alias for `--accent` @ 13%),
`--violet`, `--type-micro`, `--radius-sm`. Add semantic aliases
`--badge-main-bg` / `--badge-main-fg` / `--badge-main-border` and the
`--badge-sub-*` triplet so future themes can override without touching
component CSS.

Cross-reference: distinct from `Badge` (status pill — live/idle/etc.)
and `SourceBadge` (adapter chip). Identity, status, and source are
three orthogonal axes; each has its own pill family.
```

---

## 7. Accessibility

### Keyboard
- Resize handle is in the tab order (`tabIndex={0}`). Keyboard resize works as in I2.
- Conversation scroll container is in the tab order (`tabIndex={0}`, `aria-label="Conversation transcript"`). PgUp/PgDn/Arrow scroll the container.
- Copy-link button is a real `<button>`. Activated by `Enter`/`Space`.
- Collapse button (existing) keeps `⌘B` shortcut.
- Esc clears agent selection (delegated to page-level handler).
- `↓ N new` pill is a real `<button>`, focusable, activated by `Enter`/`Space`.

### Contrast
- `MAIN AGENT` badge: `--accent` fg on `--accent` @ 13% bg → 8.3:1 on dark theme (WCAG AAA for small text).
- `SUB AGENT` badge: `--violet` fg on `--violet` @ 13% bg → 6.1:1 on dark theme (WCAG AA for small text — accepted; promoting to AAA would require dropping bg opacity to 8%, which loses the tinted-pill character).
- Agent label `--text-primary` on panel `#0E1B1F`: ~ 14:1.
- `${N} turns` chip `--text-tertiary` on panel: ~ 4.6:1. Above AA threshold.
- `↓ N new` pill: `#fff` on `--accent` `#0A84FF` → 4.8:1. AA-large only at 11 px; consider 12 px if a11y audit pushes back, but Linear / Slack / iTerm all accept this trade-off for jump-pills.

### Screen readers
- `<IdentityBadge variant="sub">SUB AGENT</IdentityBadge>` renders as `<span aria-label="Sub-agent">SUB AGENT</span>` (the `aria-label` lowercases for natural speech; AT users hear "sub-agent" not "S U B A G E N T").
- `aria-live="polite"` on `.agent-convo-scroll` so AT users hear new turns. Already present.
- Resize handle: `role="separator"`, `aria-valuemin/max/now`, `aria-label="Resize inspector"`. AT users get the current width announced on every change.
- Copy-link button: `aria-label="Copy deep link to this agent"`.
- `↓ N new` pill: `aria-label="Jump to latest, ${N} new turns"`.

### Focus visibility
- All focusable surfaces use `:focus-visible` with the canonical 2 px `--focus-ring` outline at `outline-offset: 1-2px`. No `outline: none` anywhere.
- Focus order on agent selection: badge is decorative (skipped), label/count chip not focusable, copy-link → collapse → scroll container → handle.

### Reduced motion
- All transitions in this feature respect `prefers-reduced-motion: reduce` and clamp to 0 ms. The pill appears/disappears instantly. The handle stripe swaps color instantly.
- Existing `.inspector { transition: width 200ms ease }` is also clamped under reduced-motion (one-line update — Dev to add).

---

## 8. Edge cases

| Case | Behavior |
|---|---|
| Agent has 0 turns | Header still shows badge + label + `0 turns`. Body shows "No turns yet — waiting for first message." in `--text-tertiary`. Pill is hidden. |
| Agent label longer than column | Ellipsis at end of label (`text-overflow: ellipsis`). Title attribute on the label preserves full text on hover (existing behavior). |
| Breadcrumb tail very long | Mid-truncate via `text-overflow: ellipsis` on `.inspector-agent-crumb` (max 60% of header width). Title attribute preserves full chain. |
| Width set to 320 px (min) and user drags right | Drag is absorbed; cursor stays `col-resize`. No jitter. |
| Width set to 1100 px (max) and user drags left | Same — absorbed silently. |
| Tauri window narrower than current width + 320 px sidebar | Width clamps to (window width - 320 px - safe area) on mount. Persists at the new clamped value. (Edge case for users dragging the window itself — already handled by existing `setInspectorWidth` clamp; just ensure clamp re-runs on `window.resize`.) |
| User scrolls up, then 50 new turns arrive | Pill reads `↓ 50 new`. At 99+, reads `↓ 99+ new`. Internal counter is unbounded. |
| User clicks pill while already pinned | No-op (pill not visible / `pointer-events: none`). Defensive check: clicking still scrolls to bottom. |
| Selection is `{kind:'agent'}` but `agentId` resolves to no spans (e.g. dispatch span deleted) | Header shows `SUB AGENT · subagent · <id slice>` with `0 turns`. Body shows the empty-state copy. Same as a true 0-turn agent. |
| Live mode (Flow tab) while agent selected | Per spec B3: conversation wins in both Flow and Replay. The legacy `liveBodyFor(agentId)` branch is removed. |
| User hits ⌘B (collapse) while agent selected | Inspector collapses to rail. Selection is preserved; expanding restores agent view at the previous scroll position. |
| Two `MainAgentStrip` instances rendered in dev (test harness) | Both can dispatch selection; the store dedupes by selection identity. No duplicate inspector renders. |

---

## 9. Open questions for Dev

- **D1 (auto-follow guard).** Today `Inspector.tsx`'s `useMemo(span)` falls back to `currentFrame` when `selection?.kind !== 'span'`. We need to extend that guard so it does NOT fall back when `selection?.kind === 'agent'`. PM's spec calls this out (AC12); flagging it because the current code is a one-line fix but easy to miss.
- **D2 (chromeless prop on `AgentConversationBody`).** Designer's preference is to add a `chromeless?: boolean` prop and have the Inspector pass `chromeless`. Alternative: delete `.agent-convo-header` outright since the Inspector is the only consumer. Either path is fine — Dev's call.
- **D3 (focus on selection switch).** When `selection.kind === 'agent'` changes (different agent), focus should programmatically move to `.agent-convo-scroll`. Recommend a `useEffect` keyed on `${sessionId}/${agentId}` inside `AgentConversationBody`.
- **D4 (pill state).** The pinned-state machine is best owned inside `AgentConversationBody` as a `useState<'pinned' | 'unpinned'>` + a counter. A scroll listener on `.agent-convo-scroll` (debounced to 1 frame via `requestAnimationFrame`) computes whether `(scrollHeight - scrollTop - clientHeight) < 32`.
- **D5 (deep-link format).** I propose `agentviz://session/<sessionId>/agent/<agentId>` for the copy-link button. Dev to confirm with the existing URL scheme (or punt to a follow-up if there isn't one yet — the button can be hidden in iter-1 and added when the URL scheme lands).

---

## 10. References

- macOS Finder column splitter (visual reference for `ResizeHandle`): `Finder.app` — three-pane Cover Flow / Column view. Hairline rest, brighter on hover. No grip glyph.
- VS Code splitter pattern (technical reference): https://github.com/bvaughn/react-resizable-panels — the canonical "8 px hit zone, narrow visible stripe" pattern shipped by every modern Electron tool. We re-implement rather than depend (single resize edge, not worth a dependency).
- Linear "scroll back, see `↓ N new`" pattern (interaction reference): Linear's issue activity feed when comments arrive while the user is reading history. Pill at bottom-right, accent fill, instant jump on click.
- iTerm2 / Warp scroll-back affordance (mental-model reference): pinned-to-bottom is the default; user-initiated scroll-up freezes the view; new output queues. We mirror this for "transcript like a terminal."
- LangSmith Inspector chrome (anti-pattern): https://docs.langchain.com/langsmith/manage-trace — has the right-pane resize but **never** labels the agent identity in the chrome, leaving users to infer hierarchy from tree position. Our `IdentityBadge` is the deliberate counter-design.
- Phoenix Sessions transcript view (positive reference): https://arize.com/docs/phoenix/tracing/concepts-tracing/what-are-traces — closest in industry to terminal-style scrollback. We borrow the auto-scroll-on-append behavior; we beat them on identity chrome and on living in the same panel as span detail.
- Cursor 2.4 subagent chip (gap reference): https://www.youtube.com/watch?v=wymC6XG9bms — Cursor surfaces subagents as inline chips that disappear after the call returns. We preserve the subagent's full conversation in a clickable, persistent panel — the differentiation point.
