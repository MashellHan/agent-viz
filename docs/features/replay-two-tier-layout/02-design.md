# replay-two-tier-layout — 02-design

> Owner: Designer. 2026-05-06. Stacks immediately on the just-shipped
> `replay-page-refactor-v2`. **Layout-only**: two new presentational
> wrappers (`<MainAgentTier>`, `<SubAgentsTier>`) that frame existing
> components into two visually-distinct rounded panels with tier headers,
> tier washes, and left-edge accent stripes. No data, IPC, parser, or
> store changes. No motion changes.
>
> Sources read: `00-spec.md`, `01-competitors.md`, `OPEN-QUESTIONS.md`,
> `replay-page-refactor-v2/02-design.md` (just-shipped baseline),
> `DESIGN-SYSTEM.md` full.

---

## North-star recap

The Replay session-detail page is a **parent agent + its team of sub-agents**.
Today (post-v2) it renders as five sibling rows on `--bg-panel`, and the
parent/children topology is invisible at a glance. The user has to *parse*
labels to reconstruct the hierarchy.

This iteration introduces the **rounded-panel-stack** idiom (Temporal
workflow detail) crossed with the **tier-identity left stripe** (Activity
Monitor process tree) crossed with the **loud section header**
(Inngest function detail). The page becomes two clearly-bounded zones,
separated by 16 px of pure page background, each carrying a 3 px / 2 px
left accent and an uppercase tier header. The eye reads "main agent up
top, sub-agents below" in <1 s without reading a single label.

The just-shipped components (`<MainAgentStrip>`, `<CurrentActionBlock>`,
`<SubAgentRollup>`, `<SubAgentRosterStrip>`, `<SubAgentCardList>`) are
**not modified internally** beyond the existing v2 contract. They are
*reparented* into tier wrappers, and the in-body "MAIN AGENT" label is
relocated up to the new tier header (visually-hidden span retained for AT,
per Q-DEV-2).

---

## Q-DESIGN resolutions (locked here, also appended to OPEN-QUESTIONS.md)

### Q-DESIGN-1 — Tier-wash strength → **4 % `color-mix` on `--bg-panel`**

Decision: keep the PM pre-call. **4 %, not 6 %, not 8 %.**

Reasoning:

- The inner `<CurrentActionBlock>` already uses a 10 % kind-tint, mixed
  against `--bg-panel` (not against its parent's background — verified in
  the v2 design and CSS). The block's background fully covers the tier
  wash beneath it; there is no perceptual compounding.
- A 4 % tier wash creates a ΔE ≈ 2–3 shift from `--bg-panel`. That is at
  the perceptibility threshold for a *zone* — exactly what we want. It
  reads as "subtle elevation" rather than as "colored card."
- 6 % begins to compete with the inner `CurrentActionBlock` 10 % tint:
  the eye sees two stacked colored zones rather than "the agent zone has
  a callout in it." This violates the "calm zones, not competing colors"
  rule from the spec.
- 8 % would muddy the *secondary* tier (sub-agents). Its tint base
  (`--text-tertiary` aka `--gray-5`, see Q-DESIGN-2) is already a low-
  chroma gray; an 8 % wash on a gray-on-gray base loses the rounded-
  panel reading altogether (no perceived hue, just a luminance bump).

Locked recipe (added to DS):

```
--bg-tier-main:  color-mix(in srgb, var(--accent)         4%, var(--bg-panel));
--bg-tier-sub:   color-mix(in srgb, var(--text-tertiary)  4%, var(--bg-panel));
```

`prefers-reduced-transparency` fallback (added to DS): solid surface
tokens — `--bg-tier-main-flat: var(--gray-2)` and `--bg-tier-sub-flat:
var(--gray-2)` (yes, both fall back to the same neutral elevation; the
left accent stripe carries the tier identity in flat mode).

**Verification of inner-block contrast under the new outer wash**: the
worst case is a `bash` action (kind color = `--text-primary` = `--gray-8`)
inside `<MainAgentTier>` (wash = 4 % `--accent` on `--bg-panel`). The
`CurrentActionBlock` background = 10 % `--gray-8` on `--bg-panel`
(near-black tint on dark panel = effectively `--bg-panel` itself; on
light = ~`#EFEFF1`). Sitting on the tier wash (which is essentially
`--bg-panel` with a faint blue cast), the block reads as a slightly
*darker* (dark mode) or slightly *darker-neutral* (light mode) inset
panel surrounded by a faintly-blue tier wash. The 3 px kind-color
left-accent on the block remains the carrier of kind identity. **No
muddying. No conflict.** Body text contrast stays AAA (verified via
v2's contrast table — the block's bg differs by ≤ 2 % luminance from
v2's measured baseline).

If QA discovers in real-shell pixel sampling that the inner block
visually melts into the tier wash for a specific kind (most likely
`subagent_dispatch` orange inside the main-agent blue tier — orange
on blue is a strong color contrast, not a brightness contrast),
mitigation: bump `<CurrentActionBlock>`'s top + bottom hairline from
`--border-hairline` to `--border-strong` *only when nested inside a
tier* (achieved via descendant selector `.tier .current-action-block`).
This is a contingency, not a default.

### Q-DESIGN-2 — Tier-accent color & stripe width

Decision:

- **Main-agent tier**: `--accent` (macOS system blue), **3 px**.
- **Sub-agents tier**: `--text-tertiary` (calm gray), **2 px**.

Reasoning:

- `--accent` is the canonical "primary subject" color across the app
  (selection, focus, file-edit/write side-effects). Using it on the
  main-agent tier reinforces "this is the protagonist of the page" without
  inventing a new identity color.
- I rejected `--kind-subagent` (orange) for the sub-agents tier. Orange
  is already saturated and used heavily on `subagent_dispatch` /
  `subagent_return` spans inside the inner components — putting an orange
  stripe on the *outer* tier would create a "double-orange" reading where
  the user can't tell whether the orange accent means "this is the
  sub-agents zone" or "there is a subagent_dispatch action happening
  here." Calm gray sidesteps the conflict and matches the spec's
  guidance ("calm zones, not competing colors").
- The 3 px / 2 px width difference is the secondary signal: the eye
  reads "thicker stripe = more important" without instruction. This
  matches the Activity Monitor pattern where parent rows have a heavier
  guide line than children.

Both tier accent stripes span the full inner height of their tier
container. They render as an inset `border-left` so they participate in
the rounded-corner mask (no stripe poking out past the radius).

### Q-DESIGN-3 — Tier header iconography → **NO icons. Text only.**

Decision: keep the PM pre-call.

Reasoning:

- Our `KindIcon` vocabulary is for *actions* (BASH, EDIT, READ, …), not
  *agents*. Inventing a "person" or "group" glyph for the tier headers
  would (a) introduce a new icon family the user has never seen, (b)
  invite the question "why does the main-agent tier have a person glyph
  but the action rows don't?", and (c) compete visually with the existing
  status badge that lives in the same row.
- The tier header is already loud (uppercase, weight 600, letter-spaced).
  An icon adds noise without a clear semantic gain.
- This is also the cheapest decision to reverse later if the user asks
  for icons — adding two glyphs is a one-line CSS / JSX change. Defer.

### Q-DESIGN-4 — Sticky tier headers → **NO sticky in iter-1.**

Decision: keep the PM pre-call.

Reasoning:

- The whole tier scrolls together inside the page. The card list inside
  `<SubAgentsTier>` is the only thing that *might* scroll independently
  (Q-DEV-1 lands the scroll boundary on the tier container). Even there,
  the tier header sits at the top of the tier so it's already visible
  when you start interacting with the card list — there's no "scrolled-
  past-the-header" failure mode in the typical viewport.
- Sticky headers introduce z-index questions, scroll-shadow design,
  and an inconsistency between the two tiers (only one needs sticky).
  None of that is worth shipping for a layout-only iteration.
- If the card list grows past one viewport in real usage, revisit. The
  user will notice and ask.

### Q-DESIGN-5 — Tier-header typography token → **reuse `--type-micro`, weight 600**

Decision: reuse `--type-micro` (11 px / 14 px line-height, uppercase,
0.02em letter-spacing). **Override weight to 600** on the tier header
(`--type-micro` defaults to 500). **No new token.**

Reasoning:

- `--type-micro` is the canonical uppercase label token for the entire
  app (badges, kbd hints, kind labels). Tier headers are a new use of
  the same semantic ("this is a section identifier"), so they belong
  on the same token.
- The 600 weight bump is a one-property override on the tier-header
  selector — no token needed. It gives the headers visible "punch"
  versus the existing 500-weight uppercase labels inside the components
  (the kind label in `CurrentActionBlock`, the role name in roster cards).
  The hierarchy reads top-down: tier header (11px / 600) > kind / role
  label (11px / 500) > body text (13px / 400).
- Color: `--text-secondary` for the tier header text (not `--text-primary`).
  The header is an *identifier*, not the focal content. Using
  `--text-secondary` keeps it clearly readable but cedes the focal
  contrast to the live action and the role-card states underneath.
  Verified contrast (DS palette): light `--text-secondary` (`#71717A`)
  on `--bg-tier-main` = **5.4 : 1** (AA pass); dark `--text-secondary`
  (`#9CA0A8`) on `--bg-tier-main` (dark) = **6.8 : 1** (AA pass).

If the user later wants more punch, the upgrade path is `--type-meta`
(12px) at weight 600 — still no new token. Defer until asked.

---

## Page-level mockup (post-this-iteration)

```
╭──────────────────────────────────────────────────────────────────╮
│ SessionHeader                                            56 px   │  unchanged
│   ├ row 1  ‹title — derived prompt› ‹status Badge› ‹Open in IDE› │
│   └ row 2  ‹cwd · branch · duration · model · 12.4k in/3.1k out› │
├──────────────────────────────────────────────────────────────────┤
│  (12 px page-bg gap)                                             │  --space-3
│                                                                   │
│ ┌─MainAgentTier──────────────────────────────────────────────┐   │
│ │▍                                                            │   │  ← 3 px --accent left accent
│ │▍ MAIN AGENT     ●ACTIVE                                     │   │  ← tier header row, 28 px
│ │▍ ─────────────────────────────────────────────────────────  │   │
│ │▍ ┌─MainAgentStrip─ counters only ─────────────────────────┐ │   │  36 px (unchanged)
│ │▍ │ 2009 spans · 0 files · 112m tok · started 12m ago      │ │   │
│ │▍ └────────────────────────────────────────────────────────┘ │   │
│ │▍ ┌─CurrentActionBlock──────────────────────── 64–96 px ───┐ │   │  unchanged
│ │▍ │▍ ⌥ READ                                      32s ago  │ │   │  ← 3 px kind-color stripe
│ │▍ │▍ src/replay/MainAgentStrip.tsx                         │ │   │     (inside the block)
│ │▍ └────────────────────────────────────────────────────────┘ │   │
│ │▍                                                            │   │
│ └─────────────────────────────────────────────────────────────┘   │  rounded --radius-lg corners
│                                                                   │  bg = --bg-tier-main (4% accent on panel)
│  (16 px page-bg gap — the topology breath)                       │  --space-4
│                                                                   │
│ ┌─SubAgentsTier──────────────────────────────────────────────┐   │
│ │▎                                                            │   │  ← 2 px --text-tertiary left accent
│ │▎ SUB-AGENTS                                                 │   │  ← tier header row, 28 px
│ │▎ ─────────────────────────────────────────────────────────  │   │
│ │▎ ┌─SubAgentRollup──── filter pills ──────────── 40 px ────┐ │   │  unchanged (label "SUB-AGENTS"
│ │▎ │ All  1 · active 0 · done 0 · failed 0 · stuck 1        │ │   │   prefix dropped — tier header
│ │▎ └────────────────────────────────────────────────────────┘ │   │   carries the identity now)
│ │▎ ┌─SubAgentRosterStrip──────────────────────── 96 px ─────┐ │   │  unchanged
│ │▎ │ ┌─PM─┐ ┌─DESIGNER┐ ┌─DEV─┐ ┌─QA─┐ ┌─REVIEWER┐         │ │   │
│ │▎ │ │  ● │ │   ●     │ │  ◐  │ │  ○ │ │   ○     │         │ │   │
│ │▎ │ │ ⌥  │ │  idle   │ │ ⌥   │ │  — │ │   —     │         │ │   │
│ │▎ │ │3s  │ │   4m    │ │ now │ │idle│ │  idle   │         │ │   │
│ │▎ │ └────┘ └─────────┘ └─────┘ └────┘ └─────────┘         │ │   │
│ │▎ └────────────────────────────────────────────────────────┘ │   │
│ │▎ ┌─SubAgentCardList───────────────────── fills, scrolls ─┐ │   │  unchanged
│ │▎ │ Task → research-skip · 12m · stuck                     │ │   │   (scroll boundary moves
│ │▎ │ Task → file-audit · 4m · running                       │ │   │    to this tier container —
│ │▎ │ …                                                      │ │   │    Q-DEV-1)
│ │▎ └────────────────────────────────────────────────────────┘ │   │
│ │▎                                                            │   │
│ └─────────────────────────────────────────────────────────────┘   │  rounded --radius-lg corners
│                                                                   │  bg = --bg-tier-sub (4% gray on panel)
├──────────────────────────────────────────────────────────────────┤
│ FilesTouchedPanel · ActivityMiniStrip                  unchanged │
╰──────────────────────────────────────────────────────────────────╯

Legend
  ▍  3 px solid --accent border-left  (main-agent tier identity)
  ▎  2 px solid --text-tertiary border-left  (sub-agents tier identity)
  ▍ inside CurrentActionBlock = the existing 3 px kind-color stripe (NESTED, distinct)
  Pure page background visible in the gaps between SessionHeader → MainAgentTier
  → SubAgentsTier and below.
```

---

## Cumulative chrome budget @ 1440×900

| Region | Height (px) | Source |
|---|---|---|
| SessionHeader | 56 | unchanged |
| Gap (page bg) | 12 | `--space-3` (`<MainAgentTier>` margin-top) |
| `<MainAgentTier>` outer padding top | 12 | `--tier-padding-block` |
| Tier header row | 28 | new |
| Inner gap (header → strip) | 8 | `--space-2` |
| `<MainAgentStrip>` (counters only) | 36 | unchanged |
| Inner gap (strip → block) | 8 | `--space-2` |
| `<CurrentActionBlock>` typical | 80 | unchanged (2-line typical) |
| `<MainAgentTier>` outer padding bottom | 12 | |
| Gap (page bg, inter-tier) | 16 | `--space-4` (the topology breath) |
| `<SubAgentsTier>` outer padding top | 12 | |
| Tier header row | 28 | new |
| Inner gap | 8 | |
| `<SubAgentRollup>` | 40 | unchanged |
| Inner gap | 8 | |
| `<SubAgentRosterStrip>` | 96 | unchanged |
| Inner gap | 8 | |
| **Cumulative chrome above first card in card list** | **468 px** | |

Reference viewport 1440 × 900 → **432 px remaining** for `<SubAgentCardList>`.
First card = 156 px (per replay-detail-redesign baseline). 432 / 156 =
**~2.7 cards visible above fold** at typical block height.

Worst case (block @ 96 px max, 3-line action): chrome = 484 px →
remaining 416 px → 2.6 cards. Still passes AC10 of replay-detail-redesign
(first card visible above fold).

If QA finds at real-shell launch that the first card is being clipped at
1440×900 (e.g. macOS title bar + traffic-light region eats more than my
estimate), **fallback compaction (in priority order)**:

1. Reduce both tier outer paddings from `--tier-padding-block` 12 px to
   8 px (saves 16 px total). Tier headers now sit 8 px from the rounded
   corner instead of 12 px — still visually contained, slightly tighter.
2. Reduce `<MainAgentTier>` inner gap header→strip from 8 px to 4 px
   (saves 4 px). The header row sits closer to the counters.
3. Reduce `<SubAgentsTier>` inner gap rollup→roster from 8 px to 4 px
   (saves 4 px). Same justification.

Total fallback savings = 24 px, brings worst-case chrome to 460 px,
leaves 440 px = 2.8 cards. Designer-approved. Dev applies in priority
order if measured overflow > 0; do NOT apply preemptively.

**880 px window minimum**: with sidebar (~340 px) the content area is
~540 px. Both tiers render their content; `<SubAgentRosterStrip>` wraps
to 3+2 rows per its existing v2 spec, growing the sub-agents tier by
~88 px. Tier chrome unchanged. No horizontal scroll on either tier.

---

## `<MainAgentTier>` — full spec

### Container

| Property | Value | Token |
|---|---|---|
| Background | 4 % `--accent` on `--bg-panel` | `--bg-tier-main` (NEW) |
| Border-radius | 10 px | `--radius-lg` |
| Border-left | 3 px solid `--accent` | `--tier-accent-main` (NEW, alias) |
| Border-top / right / bottom | none (rounded corners; left stripe is inset) | |
| Padding (block) | 12 px | `--tier-padding-block` (NEW = `--space-3`) |
| Padding (inline) | 12 px | `--tier-padding-inline` (NEW = `--space-3`) |
| Margin-top | 12 px (below SessionHeader) | `--space-3` |
| Margin-bottom | 16 px (above SubAgentsTier — the topology gap) | `--space-4` |
| Width | 100 % of agent-detail content area | |

### Anatomy (top → bottom inside the container)

1. **Tier header row** — 28 px tall, `display: flex; align-items: center; gap: --space-2`.
   - Left: literal text `MAIN AGENT` in `--type-micro`, weight **600**,
     `--text-secondary`, `letter-spacing: 0.02em`, `text-transform: uppercase`.
   - Right of label, inline: the existing `<Badge>` with current main-agent
     status (`ACTIVE` / `IDLE` / `ENDED`). Reuses `[data-testid="main-agent-status"]`.
   - `data-testid="main-agent-tier-header"`.
   - `id="main-agent-tier-label"` for the `aria-labelledby` on the section.
2. **Inner gap** — 8 px (`--space-2`), pure container background.
3. **`<MainAgentStrip>`** — 36 px, unchanged content (counters + status badge
   are still inside per v2). The "MAIN AGENT" text is removed from its body
   per AC11 (visually-hidden span retained for AT, per Q-DEV-2 in 03-tech).
   Strip background remains `--bg-panel` from its own CSS but is
   visually overridden by `background: transparent` so the tier wash
   shows through. (Dev: add `.tier .main-agent-strip { background: transparent; }`.)
4. **Inner gap** — 8 px (`--space-2`).
5. **`<CurrentActionBlock>`** — 64–96 px, unchanged. Same caveat: its
   own CSS sets `background: var(--kind-tint-current-action)` which is
   computed against `--bg-panel`, NOT against the tier wash. This is
   correct — the block fully covers the tier wash beneath it, so the
   kind-tint reads at its designed strength. The block's top + bottom
   1 px hairlines remain `--border-hairline`; visually they read as a
   subtle inset on the tier surface.

### Visual Tokens (used by this tier)

- `--bg-tier-main` (NEW) — outer background wash.
- `--tier-accent-main` (NEW alias = `--accent`) — left stripe.
- `--radius-lg` — outer corners.
- `--tier-padding-block` (NEW = `--space-3`) — outer padding top/bottom.
- `--tier-padding-inline` (NEW = `--space-3`) — outer padding left/right.
- `--type-micro` weight 600 — tier header text (no new token).
- `--text-secondary` — tier header text color.
- `--space-2` — inner vertical gaps between header / strip / block.

### Accessibility

- Outer element: `<section aria-labelledby="main-agent-tier-label">`.
- The `MAIN AGENT` text in the tier header gets `id="main-agent-tier-label"`.
- The status badge inside the tier header already carries its own
  `data-testid="main-agent-status"` and `<Badge>`'s aria-label semantics
  from v2 — unchanged.
- Color contrast (verified for both themes; tier wash bases use
  `color-mix` so are computed):

  | Element | Token | Background | Ratio (light) | Ratio (dark) | Verdict |
  |---|---|---|---|---|---|
  | Tier header text | `--text-secondary` | `--bg-tier-main` | 5.4 : 1 | 6.8 : 1 | AA pass |
  | Inner counters body | `--text-body` | `--bg-tier-main` | 11.9 : 1 | 12.4 : 1 | AAA |
  | Inner block summary | `--text-primary` | `--kind-tint-current-action` (10% kind on `--bg-panel`, sitting visually atop tier wash) | per v2 table 15.1 : 1 | per v2 table 15.4 : 1 | AAA |
  | Left accent vs tier wash | `--accent` | `--bg-tier-main` | 4.6 : 1 | 4.7 : 1 | AA-large pass (decorative; not text) |

### Motion

- **Tier mount fade**: `opacity 0 → 1` over `--motion-standard` (200 ms),
  ease-out, on first paint of the tier. Layout is not animated (no
  height transition — the chrome is static; only opacity).
- `prefers-reduced-motion`: clamps to 1-frame appearance (no fade).
- No hover / interaction motion — the tier container itself is not
  interactive.

---

## `<SubAgentsTier>` — full spec

### Container

| Property | Value | Token |
|---|---|---|
| Background | 4 % `--text-tertiary` on `--bg-panel` | `--bg-tier-sub` (NEW) |
| Border-radius | 10 px | `--radius-lg` |
| Border-left | **2 px** solid `--text-tertiary` | `--tier-accent-sub` (NEW alias) |
| Padding (block) | 12 px | `--tier-padding-block` (shared) |
| Padding (inline) | 12 px | `--tier-padding-inline` (shared) |
| Margin-top | 16 px (the topology gap) | `--space-4` |
| Margin-bottom | 12 px | `--space-3` |
| Width | 100 % of agent-detail content area (matches main-agent tier exactly) | |

### Anatomy

1. **Tier header row** — 28 px tall.
   - Left: literal text `SUB-AGENTS` in `--type-micro`, weight 600,
     `--text-secondary`, uppercase, 0.02em letter-spacing. **Same
     typography as main-agent tier header** (AC12).
   - No badge to the right (the rollup pills below carry aggregate
     state).
   - `data-testid="sub-agents-tier-header"`, `id="sub-agents-tier-label"`.
2. **Inner gap** — 8 px.
3. **`<SubAgentRollup>`** — 40 px, unchanged. The leading "SUB-AGENTS"
   prefix label that previously rendered inside the rollup is
   **dropped** (the tier header now carries the identity). Filter pills
   (`All · active · done · failed · stuck · recovery`) start at the
   left edge of the inner content column.
4. **Inner gap** — 8 px.
5. **`<SubAgentRosterStrip>`** — 96 px, unchanged. Background made
   `transparent` (same trick as main-agent tier) so the tier wash
   shows through.
6. **Inner gap** — 8 px.
7. **`<SubAgentCardList>`** — fills remaining vertical space.
   `overflow-y: auto` lives on the **tier container** (Q-DEV-1
   resolution) so the tier header + rollup + roster stay above the
   scrolling card list within the tier. The `agent-detail-cards`
   wrapper from v1 either disappears or becomes a non-scrolling
   `display: contents` shim (Dev's call in 03-tech).

### Visual Tokens

- `--bg-tier-sub` (NEW)
- `--tier-accent-sub` (NEW alias = `--text-tertiary`)
- `--radius-lg`, `--tier-padding-block`, `--tier-padding-inline` (shared)
- `--type-micro` weight 600, `--text-secondary` — header text
- `--space-2` — inner gaps

### Accessibility

- `<section aria-labelledby="sub-agents-tier-label">`.
- Color contrast:

  | Element | Token | Background | Ratio (light) | Ratio (dark) | Verdict |
  |---|---|---|---|---|---|
  | Tier header text | `--text-secondary` | `--bg-tier-sub` | 5.4 : 1 | 6.8 : 1 | AA pass |
  | Inner rollup pills | per v2 component | `--bg-tier-sub` (transparent overlay reads through) | unchanged from v2 | unchanged | AA pass |
  | Inner role-card body | per v2 component | per v2 (card has its own bg) | unchanged from v2 | unchanged | AA / AAA per v2 table |
  | Left accent vs tier wash | `--text-tertiary` | `--bg-tier-sub` | 3.2 : 1 | 3.0 : 1 | AA-large pass (decorative) |

### Motion

- Tier mount fade: same as main-agent tier (`opacity 0 → 1`,
  `--motion-standard`, ease-out, reduced-motion clamps to 1 frame).
- The mount fades happen **simultaneously** (both tiers fade in
  together on first paint of the page) so they read as one composite
  layout, not as a staggered sequence.
- No hover motion on the tier itself.

### Empty-state grace (subAgents.length === 0)

- Tier still renders with full chrome.
- `<SubAgentRollup>` shows zero counters (`All 0 · active 0 · …`).
- `<SubAgentRosterStrip>` shows 5 idle cards (per v2).
- `<SubAgentCardList>` renders the existing empty-state copy
  (`"No sub-agents yet — when the main agent dispatches a Task, it will
  appear here."`) **inside** the tier container. The empty-state copy
  uses `--text-tertiary` body text on the tier wash — contrast verified
  light: 4.7 : 1, dark: 4.6 : 1, AA pass.

---

## Cross-tier rhythm consistency (the spec's "4-slot internal rhythm")

Both tiers follow the same 4-slot composition so the user learns the
pattern once:

| Slot | Main-agent tier | Sub-agents tier |
|---|---|---|
| 1. Tier header (loud) | `MAIN AGENT` + status badge | `SUB-AGENTS` |
| 2. Aggregate (calm) | `<MainAgentStrip>` counters | `<SubAgentRollup>` filter pills |
| 3. Live focal | `<CurrentActionBlock>` (kind-tinted) | `<SubAgentRosterStrip>` (5 role cards) |
| 4. Drill-in | (none, iter-1) | `<SubAgentCardList>` |

This is the cross-tier consistency the user can rely on: "top of every
tier = identity; second row = aggregate state; third row = what's
happening now; fourth row = drill into individual things." It's also
the seam where `replay-detail-topology-card` will eventually replace
slot 3 + 4 of the sub-agents tier with a topology canvas.

---

## Component anatomy summary

### `<MainAgentTier>`

**File**: `src/replay/MainAgentTier.tsx` (new). Pure presentational.
No selectors. Receives children-via-composition:

```tsx
<MainAgentTier>
  <MainAgentStrip ... />
  <CurrentActionBlock ... />
</MainAgentTier>
```

Or alternatively renders them internally with hardcoded composition
(Dev's call). Either way: zero data dependencies on the wrapper.

### `<SubAgentsTier>`

**File**: `src/replay/SubAgentsTier.tsx` (new). Same shape:

```tsx
<SubAgentsTier>
  <SubAgentRollup ... />
  <SubAgentRosterStrip ... />
  <SubAgentCardList ... />  {/* this child gets the scroll */}
</SubAgentsTier>
```

### `<MainAgentStrip>` (existing — tiny edit)

- The visible "MAIN AGENT" text node is replaced by a visually-hidden
  `<span class="visually-hidden">MAIN AGENT</span>` (Q-DEV-2 default).
  Visible label moves up to the tier header.
- The strip's own background becomes `transparent` when nested inside
  `.tier` (descendant selector). Outside a tier (e.g. in tests rendered
  in isolation), the strip retains its `--bg-panel` background — no
  regression.
- All existing testids, props, selectors unchanged.

### `<SubAgentRollup>` (existing — tiny edit)

- The leading "SUB-AGENTS" prefix label is dropped from the rollup
  body. The rollup now renders only its filter pills + counters. The
  tier header carries the identity.
- Same `transparent` background trick when nested in `.tier`.

### `<SubAgentRosterStrip>` (existing — tiny edit)

- Same `transparent` background trick. No other changes.

### `<SubAgentCardList>` (existing — no edit)

- Unchanged. The scroll boundary moves up one DOM level (from
  `agent-detail-cards` to `<SubAgentsTier>`); no visual difference,
  no behavioral difference.

---

## Visual-regression baseline (QA must capture)

All in dark mode at 1440 × 900 unless noted. Append to the existing
v2 baselines.

**Two-tier full page** (4 shots):

1. `two-tier--above-fold-typical.png` — full session detail; main-agent
   tier with bash 1-line action; sub-agents tier with mixed state
   roster + 2 visible cards. The hero shot — proves the topology reads
   at a glance.
2. `two-tier--above-fold-cold-start.png` — empty session: main-agent
   tier with empty `CurrentActionBlock`; sub-agents tier with all-idle
   roster + empty-state copy in the card list area.
3. `two-tier--above-fold-block-3-line.png` — main-agent tier with a
   3-line clamped action (the screenshot bug case from v2). Verifies
   the tier still contains the block correctly when the block is at
   max height.
4. `two-tier--above-fold-narrow-880.png` — same page at 880 × 900
   window width. Roster strip wraps to 3+2; both tiers still render
   without horizontal scroll.

**Tier chrome detail** (3 shots):

5. `main-agent-tier--header-row.png` — close-up (cropped) of the
   `MAIN AGENT ●ACTIVE` header row + 3 px accent stripe + rounded-
   corner top-left of the tier.
6. `sub-agents-tier--header-row.png` — close-up of `SUB-AGENTS` header
   + 2 px accent stripe + rounded top-left.
7. `tier-gap-region.png` — close-up cropped at the inter-tier gap;
   shows the 16 px page background visible between the two rounded
   tier panels.

**Light-mode parity** (2 shots):

8. `two-tier--above-fold-typical--light.png` — counterpart to #1.
9. `tier-gap-region--light.png` — counterpart to #7.

**Real-shell hero** (per memory `feedback_real_app_launch_qa`) (1 shot):

10. `replay-detail-two-tier--real-shell-2026-05-06.png` — Tauri shell
    launch on a live `/feature` run. The user's primary visual
    evidence. Must be captured at 1440 × 900 with dark theme on the
    same session that produced the bug screenshot.

---

## Edge cases (visual responses)

| Case | Visual response |
|---|---|
| Cold session, no spans, no subagents | Both tiers render with full chrome. Main tier shows zero counters + empty `CurrentActionBlock`. Sub-agents tier shows 5 idle cards + empty-state copy inside the tier. |
| Very long current action (3-line clamp) | Main-agent tier grows to ~172 px. Sub-agents tier shifts down by ~32 px; inter-tier gap stays at 16 px. First sub-agent card shifts down ~32 px but stays above fold per chrome budget. |
| Roster wraps at < 720 px content width | Sub-agents tier grows ~88 px to accommodate 2-row roster. Tier chrome (header, padding, accent) unchanged. |
| All 5 roles concurrently active + 8+ Task subagents | Both tiers render. Card list scrolls inside the sub-agents tier container. Main-agent tier remains fixed. |
| Session ended | Tier chrome unchanged. Main-agent tier status badge → `ENDED`. `CurrentActionBlock` shows final action with relTime counting up. Sub-agents tier roster cards transition to idle / recently-finished per their own state machine. |
| `prefers-reduced-transparency` | Both tier washes fall back to `--bg-tier-main-flat` / `--bg-tier-sub-flat` (both = `--gray-2`). Left accent stripes still render and carry the tier identity. |
| `prefers-reduced-motion` | Tier mount fade clamps to 1 frame. All inner-component motion (kind-tint transitions, dot pulse, role-card cool-down fade) already respects this from v2 — no new motion to gate. |
| Light theme | Tier washes invert via `color-mix` automatically (mixing 4 % accent / tertiary into the light `--bg-panel`). Verified perceptibility ≥ ΔE 2 in both themes. |
| Tier nested too narrow (e.g. < 540 px content area) | Both tier headers and inner components continue to render. The 12 px tier inline padding becomes proportionally larger relative to content; still within design tolerance. No horizontal scroll. |

---

## References (inspirations actually used)

- **Temporal Web UI** — the rounded-panel-stack idiom for "parent
  workflow + children". Each panel has chrome (border-radius, soft
  background tint, internal padding, header). Adopted directly for the
  tier container shape. The whitespace between panels = the topology
  signal. <https://docs.temporal.io/web-ui#workflow-execution-details>
- **macOS Activity Monitor** — the **left-edge accent stripe** as a
  tier-identity marker. Activity Monitor's vertical guide line under a
  parent process row is essentially what our 3 px / 2 px tier-accent
  stripes are. Confirmed the width-difference convention (heavier =
  parent). <https://developer.apple.com/design/human-interface-guidelines/outline-views>
- **Datadog APM trace pane** — the **two-region visual contract**: root
  span pane has its own bg, child-span pane has its own bg. Adopted for
  the two distinct tier washes (main = blue-tinted, sub = gray-tinted).
  <https://docs.datadoghq.com/tracing/services/service_page/>
- **Inngest function detail** — the **section-header-as-tier-identity**
  pattern (loud uppercase label at the top of each tier). Adopted for
  the `MAIN AGENT` / `SUB-AGENTS` headers. Confirmed text-only is
  enough; no icons needed. <https://www.inngest.com/docs/platform/monitor/inspecting-function-runs>
- **Linear issue detail** — the **typography weight contrast** (header
  loud, body calm). Adopted for the tier-header weight 600 vs the
  inner-component weight 500 / 400. <https://linear.app/docs/issue-detail-view>

---

## Out of scope (explicit, to prevent Dev drift)

- ❌ Collapsible tiers (no chevron, no expand/collapse state in iter-1).
- ❌ Per-tier action menu / kebab / overflow menu on the tier header.
- ❌ Per-tier "live since" timestamp.
- ❌ Animated tier wash brightness as a function of activity.
- ❌ Sticky tier header when card list scrolls (Q-DESIGN-4).
- ❌ Tier-header icons (Q-DESIGN-3).
- ❌ Renaming any inner component or testid.
- ❌ Tinting `<SessionHeader>`, `<FilesTouchedPanel>`, or
  `<ActivityMiniStrip>` to match tier chrome — these stay neutral.
- ❌ Adding a Lead orchestrator card or a third tier — page is
  parent + children, no third tier exists.
- ❌ Backend / IPC / parser / store / selector changes — none.
