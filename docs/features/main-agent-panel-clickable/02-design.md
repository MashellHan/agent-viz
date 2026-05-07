# main-agent-panel-clickable — 02-design

> Owner: Designer. Generated 2026-05-07. Source of truth for the visual +
> interaction spec for the v0.4.9 hotfix. Resolves Q-DESIGN-1/2/3 from
> `00-spec.md`, forwards Q-DEV-5 (testid taxonomy) to Dev. Reuses existing
> tokens; **no new tokens introduced** (one DESIGN-SYSTEM.md entry adds the
> tablist component recipe by reference, no token additions).

---

## UX Flow

### B1 — Main Agent panel becomes the click target

```
┌──────────────────────────────────────────────────────────────────────┐
│ ▎ MAIN AGENT  [ACTIVE]                       3 spans · 2 files · …   │ ← strip (presentational)
│                                                                       │
│   ┌──────────────────────────────────────────────────────────────┐   │
│   │ ⚙ Tool · ReadFile  src/replay/AgentDetail.tsx     12s ago   │   │ ← CurrentActionBlock
│   └──────────────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────────────┘
   ↑ entire panel is one click target → setSelection(main agent)
   ↑ left edge: 3 px --tier-accent-main stripe (tier identity, unchanged)
   ↑ outer border: 1 px --border-hairline (idle) → hover/selected per below
```

User flow:
1. User scans the Replay page, sees a rounded card chrome on the parent agent.
2. Mouse enters the panel anywhere → cursor flips to `pointer`, **1.5 px
   solid `--focus-ring` outline** appears around the entire panel border.
3. User clicks anywhere — header chrome, strip, current-action body, empty
   padding — `setSelection({kind:'agent', agentId:'main'})` fires once.
4. Inspector swaps to `<AgentConversationBody>` for the main agent.
5. Panel renders **selected state**: 2 px solid `--focus-ring` outline (no
   layout shift — stays an `outline`, never a `border` swap). The 3 px
   left tier stripe stays.

### B2 — Sub-agents tablist replaces chip row

```
┌─ SUB-AGENTS ─────────────────────────────────────────────────────────┐
│                                                                       │
│  ┌──────────────────────────────────────────────────┐    12 total    │
│  │ Active 3 │ All 12 │ Done 8 │ Failed 1            │                │ ← tablist
│  └────▔▔▔▔──┴────────┴────────┴─────────┘                            │
│        └ 1.5 px --accent underline (selected)                         │
│                                                                       │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │ <SubAgentCard>  …                                              │  │
│  │ <SubAgentCard>  …                                              │  │
│  │ <SubAgentCard>  …                                              │  │
│  └────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────┘
```

User flow:
1. Page loads / session switches → Active tab is preselected
   (`aria-selected="true"`, filled bg, underline). Counts visible inline.
2. User glances at counts; clicks `Failed 9` to see what's stuck.
3. List re-renders with stuck + failed cards; tab underline shifts.
4. If a tab has 0 cards (and isn't the user's currently-selected tab),
   it's `aria-disabled` + 50% opacity. Active is **never** auto-disabled.

---

## Screens / States

### B1 — `<MainAgentTier>` panel states

| State | Visual | Token reuse |
|---|---|---|
| **Default (idle)** | 1 px `--border-hairline` border, `--bg-tier-main` background, 3 px left stripe `--tier-accent-main`. | unchanged |
| **Hover** | + `outline: 1.5px solid var(--focus-ring)` with `outline-offset: -1.5px` (sits flush, no shift). Cursor: `pointer` everywhere inside. | `--focus-ring` |
| **Keyboard focus** | Same `outline: 1.5px solid var(--focus-ring); outline-offset: -1.5px` — **identical to hover** so keyboard users get the same affordance. (Sub-agent card precedent: `outline: 2px solid var(--focus-ring)` — we drop to 1.5 px because the panel is much larger; equal visual weight at a larger size.) | `--focus-ring` |
| **Selected** (Inspector points at main) | `outline: 2px solid var(--focus-ring); outline-offset: -2px` + the 3 px left stripe (always). `data-selected="true"`. The 2 px outline visually wins over the 1.5 px hover ring without layout shift. | `--focus-ring` |
| **Selected + hover** | Outline stays at 2 px (selected wins). Cursor still `pointer` (clicking again is a harmless idempotent reselect). | — |
| **Active (live agent, not selected)** | Same as default. Liveness is conveyed by the `[ACTIVE]` badge inside the strip and the `CurrentActionBlock` content — the panel chrome stays neutral. We deliberately do **not** add a third ring color for liveness; would compete with selection ring and tier stripe. | — |

### B1 — Inner `<CurrentActionBlock>` is unchanged
- Keeps its kind-tinted background and 1 px `--current-action-drilled-border`.
- It is now visually nested inside a clickable surface; the inner block's own visual hierarchy is preserved because the panel-level outline sits **outside** the CurrentActionBlock's inner border (no overlap).
- No hover-tint change on the CurrentActionBlock itself (the outer panel ring is the affordance — adding a second hover layer would feel busy).

### B2 — Tablist states (per tab)

| State | Background | Text color | Underline | Cursor |
|---|---|---|---|---|
| **Default unselected** | `transparent` | `--text-secondary` | `transparent` (reserved 1.5 px) | `pointer` |
| **Hover unselected** | `--bg-row-hover` | `--text-primary` | `transparent` | `pointer` |
| **Selected** | `--bg-elevated` | `--text-primary` | 1.5 px solid `--accent` | `default` |
| **Disabled** (count = 0, not currently selected) | `transparent` | `--text-tertiary` | `transparent` | `not-allowed` (`opacity: 0.5`, `aria-disabled="true"`) |
| **Keyboard focus** (any) | adds `outline: 2px solid var(--focus-ring); outline-offset: -2px` | per state | per state | per state |

The 1.5 px underline space is **always reserved** (transparent on unselected) so selection does not cause a 1.5 px vertical layout shift inside the rollup row.

### B2 — Empty state per tab

When the selected tab resolves to 0 cards, `<SubAgentCardList>` renders the per-tab copy from `00-spec.md` AC21, styled with the existing
`.sub-agent-card-list-empty-quiet` recipe (centered, `--text-tertiary`,
`--type-meta`, ~24 px vertical padding). One-line copy, no CTA button — switching tabs is the recovery path.

---

## Interactions

### B1 — Click & keyboard
- Click target: the entire `<section data-testid="main-agent-tier">` element.
- Cursor: `pointer` on hover via CSS `cursor: pointer` on the section
  (inherits to children unless overridden — the inner `[ACTIVE]` badge
  keeps `cursor: default` because clicking it does nothing today, but it
  still bubbles to the section so the click registers).
- Keyboard: `tabIndex={0}`, `role="button"`, `aria-pressed={isSelected}`.
  Enter and Space fire `setSelection`; Space `e.preventDefault()` to stop
  page scroll.
- Inner controls (badge, future overflow menu) call `e.stopPropagation()`
  per AC8 — defensive even though no inner controls have onClick today.
- Hover ring transition: `outline-color 80ms ease` (`--motion-micro`).
  No transition on `outline-width` (avoids a visible "ring grow" on
  selection change — width swap from 1.5→2 px should feel instant).

### B2 — Tab activation
- Mouse: click activates immediately. No hover delay.
- Keyboard (WAI-ARIA tabs pattern, **manual activation**):
  - Left/Right: move roving focus, do **not** activate. (Manual
    activation, not automatic — we're not changing remote panes on
    every arrow-key keystroke; the user explicitly commits via Space/Enter.)
  - Home/End: jump roving focus to first/last enabled tab.
  - Space/Enter: activate the focused tab (`setSubAgentStatusFilter`).
  - Tab key: moves focus out of the tablist into the card list.
  - `tabIndex` is `0` only on the active tab; others are `-1` (roving).
- Disabled tabs are skipped by Left/Right/Home/End.
- Underline transition: `transform 120ms ease-out` on a sliding
  `::after` pseudo would be elegant but adds complexity; **v0.4.9 ships
  with a static underline swap** (no slide animation). Logged as a
  follow-up polish in OPEN-QUESTIONS.

---

## Visual Tokens

**No new tokens.** All values reference existing DESIGN-SYSTEM.md tokens:

| Where | Token | Value source |
|---|---|---|
| Panel hover/focus outline color | `--focus-ring` | existing (line 70) |
| Panel selected outline color | `--focus-ring` | existing |
| Panel left stripe color | `--tier-accent-main` | existing (line 1722) |
| Panel background | `--bg-tier-main` | existing (line 1706) |
| Panel border (idle) | `--border-hairline` | existing |
| Tab selected bg | `--bg-elevated` | existing |
| Tab selected underline | `--accent` | existing |
| Tab unselected text | `--text-secondary` | existing |
| Tab selected text | `--text-primary` | existing |
| Tab disabled text | `--text-tertiary` | existing |
| Tab hover bg | `--bg-row-hover` | existing |
| Outline transition | `--motion-micro` (80 ms) | existing |
| Tab corner radius | `--radius-sm` (4 px, top-only via `border-radius: 4px 4px 0 0`) | existing |

### Dark/light parity
- `--focus-ring` already resolves correctly in both themes (it is
  `--accent`, which in turn maps to system blue tokens that pass WCAG AA
  in both modes).
- `--bg-elevated` for the selected tab pill: in light mode this is a
  near-white panel above `--bg-tier-sub`'s gray cast → ~5:1 contrast
  with `--text-primary`. In dark mode it's a dark elevated surface above
  the slightly-darker tier wash → contrast preserved. Verified
  conceptually against the recent contrast bug (sidebar tab regression)
  by reusing the same `--bg-elevated` token that fix landed on.
- The 1.5 px hover outline on `--bg-tier-main` (which already has a 4%
  blue cast) needs `--focus-ring` to read clearly: `--focus-ring` is
  full `--accent` (not soft), giving it ~3:1 contrast against both
  themes' tier wash. OK.

---

## Components

### Reused (no changes)
- `<MainAgentStrip>` — becomes presentational; loses its `role="button"`,
  `tabIndex`, `onClick`, `onKeyDown`, `data-selected`. Still keeps
  `data-testid="main-agent-strip"` for test stability.
- `<CurrentActionBlock>` — unchanged.
- `<SubAgentCard>` — unchanged. Existing solid hover border + 2 px
  focus outline pattern is the precedent we mirror on `<MainAgentTier>`.
- `<RollupRecoveryNotice>` — **removed from rendered output** per AC25;
  Dev may delete the file (recommended) or leave as unused export.

### Modified
- `<MainAgentTier>` — gains `role="button"`, `tabIndex={0}`,
  `aria-label`, `aria-pressed`, `onClick`, `onKeyDown`,
  `data-selected`, `data-testid="main-agent-tier"`, `data-clickable-host="tier"`.
  CSS: cursor pointer, hover/focus/selected outlines as specified above.

### Replaced
- Chip row inside `<SubAgentRollup>` → **`<SubAgentTabs>`** (new
  internal component; not exported as a design-system primitive yet —
  see DESIGN-SYSTEM.md update note below). Renders `<div role="tablist">`
  containing 4 `<button role="tab">` elements. No external API change
  to `<SubAgentRollup>`.

### Tab DOM recipe
```
<div role="tablist" aria-label="Sub-agent status filter" class="sub-agent-tabs">
  <button role="tab"
          aria-selected="true"
          aria-controls="sub-agent-card-list"
          tabIndex={0}
          data-testid="sub-agent-tab-active"
          data-bucket="active"
          class="sub-agent-tab is-selected">
    <span class="sub-agent-tab-label">Active</span>
    <span class="sub-agent-tab-count" aria-hidden="true">3</span>
    <span class="visually-hidden">3 sub-agents</span>
  </button>
  …
</div>
```

---

## Resolutions to Open Design Questions

### Q-DESIGN-1 — Hover ring style on the MainAgentTier wrapper

**Decision: 1.5 px solid `--focus-ring` outline, no background tint.**

Considered:
- (a) 1 px outline-color shift on the existing border. **Rejected** — the
  existing border is `--border-hairline` (very low-contrast); shifting it
  to `--focus-ring` would barely register against the tier wash, and
  doesn't read as "interactive ring."
- (b) 2 px ring + bg-tint. **Rejected** — bg-tint on hover would compete
  with the kind-tint that the inner `<CurrentActionBlock>` already paints,
  creating a busy double-tint on the most prominent surface.
- (c) **Chosen**: 1.5 px solid `--focus-ring` outline with `outline-offset:
  -1.5px` (sits inside the 1 px border edge, no layout shift). The 1.5 px
  width is intentional — at the panel's ~700 px width, a 2 px ring would
  feel heavy compared to the 2 px ring on a 320 px sub-agent card.
  Visual weight ratio matches.

**Keyboard focus parity**: focus uses **the same** 1.5 px outline as
hover (not the 2 px sub-agent-card precedent). At panel scale this is
correct; the larger surface area carries the affordance with less
stroke. Selected state escalates to 2 px for visual disambiguation
(hover ≠ selected).

### Q-DESIGN-2 — Tab count badge style

**Decision: Inline number, no pill, no parenthetical, no separator.**
Format: `Active 3` (label + space + number, no `·`, no `()`).

Considered:
- (a) Pill on right of label (`Active [3]`). **Rejected** — adds 14+ px
  of horizontal cost per tab; with 4 tabs in a narrow column this
  wastes ~56 px and forces label truncation risk. Also a second visual
  element competing with the selection underline for "what's active".
- (b) Inline parenthetical `Active (3)`. **Rejected** — the parens read
  as "side note", which underplays a count that's the user's primary
  signal for which tab to click.
- (c) **Chosen**: bare number after label, separated by a single space,
  rendered with `--text-tertiary` color and `--type-meta` weight (the
  label uses `--text-primary` and `--type-body` when selected,
  `--text-secondary` when unselected). Visual hierarchy: label > count.
  Density: minimum cost per tab. Matches the GitHub PRs `Open 7 / Closed 213`
  pattern from `01-competitors.md`. Matches ROADMAP-row counter style as
  PM noted.

When the count changes during live updates, only the number text
re-renders; the surrounding tab chrome stays put. `aria-live` is **not**
set on the count (would over-announce); the live region lives on the
card list itself.

### Q-DESIGN-3 — Failed tab visual when count includes merged stuck

**Decision: Single unified number `Failed 9`.** No split, no sub-badge.
Add a `title` attribute (HTML tooltip) on the Failed tab itself:
`"Includes sub-agents currently classified as stuck."`

Considered:
- (a) Split sub-badge `Failed 7 (2 stuck)`. **Rejected** — visually
  signals "two parallel buckets here" which is exactly the noise we
  removed by merging. Also fragile: if the classifier fix lands
  mid-iteration the parenthetical becomes wrong without a follow-up
  ship. And it raises a "wait, what's the difference?" question we
  don't want users to investigate today.
- (b) **Chosen**: unified number. The merge is intentionally invisible
  in the count UI — that's the point. The `title` tooltip provides an
  audit trail for the curious user without being demanding. When
  `replay-subagent-status-classifier-fix` lands and false-positive
  stuck collapses into Done, the Failed number will silently correct
  itself; no UI change required (one of the merits of the unified
  approach — the migration is invisible to the user).
- (c) Color-distinguished number (e.g., orange when count > raw
  failed). **Rejected** — same problem as (a), more subtle.

If/when the user explicitly asks for split visibility, escalating
to (a) is one PR away — copy the count selector logic, render two
spans. We're choosing the reversible-toward-richer path, not the
locked-in-simple path.

---

## Accessibility

### B1 — Tier panel
- `role="button"` on `<section data-testid="main-agent-tier">`.
- `aria-label="Main agent — open conversation in Inspector"` (per AC5).
- `aria-pressed={isSelected}`.
- `tabIndex={0}`. Focus visible (1.5 px `--focus-ring` outline).
- Enter / Space activate. Space `preventDefault` to suppress page scroll.
- The visually-hidden "MAIN AGENT" SR span inside `<MainAgentStrip>` is
  removed (per AC10). Screen-reader announcement on focus:
  "Main agent — open conversation in Inspector, button". Pressed state
  read via `aria-pressed`.
- Inner `[ACTIVE]` badge stays as a passive `aria-label`'d span (no
  separate stop in tab order; bubbles into the panel click).

### B2 — Tablist
- `role="tablist"` with `aria-label="Sub-agent status filter"`.
- 4 `role="tab"` buttons, each with `aria-selected`, `aria-controls`
  pointing to the card list region's `id`.
- The card list region gets `role="tabpanel"` with `aria-labelledby`
  pointing to the active tab's id (one tabpanel that re-renders on tab
  change — simpler than 4 separate panels and matches our actual data
  flow).
- Roving `tabIndex` (active tab is `0`, others `-1`).
- Disabled tabs: `aria-disabled="true"` (kept in DOM for arrow-key
  layout stability — arrow keys skip them).
- Per-tab count: included in the visible label only. SR users hear
  "Active, 3 sub-agents, tab" via the visually-hidden suffix span.
  We do not put `aria-label="Active 3"` on the button (would mis-read
  as "Active 3 tab"); instead the visible "3" is `aria-hidden` and the
  hidden span carries the semantic count + unit.

### Contrast checklist (verify in QA)
- Tab unselected text `--text-secondary` on `--bg-tier-sub`: ≥ 4.5:1.
- Tab selected text `--text-primary` on `--bg-elevated`: ≥ 7:1.
- Tab disabled text `--text-tertiary` at 50% opacity on `--bg-tier-sub`:
  may dip below 4.5:1 — acceptable per WAI for disabled controls
  (WCAG 1.4.3 explicitly exempts disabled).
- Panel hover/selected `--focus-ring` on `--bg-tier-main`: ≥ 3:1
  (UI component contrast).

---

## Edge Cases

| Case | Behavior |
|---|---|
| `subAgents.length === 0` (no Task dispatches yet) | Tablist still renders, all 4 tabs show `0`. All tabs except Active are `aria-disabled` (count 0). Active stays selected; empty-state copy "No sub-agents are active right now…" shows in card list. Per AC20 Active is never auto-disabled. |
| Active tab transitions from N → 0 mid-session (last active sub-agent finishes) | **No auto-flip** (per Q-DESIGN-2 spec recommendation). Active stays selected, card list swaps to empty-state copy. User intent stays honored; auto-flip would yank context. |
| Sub-agent count exceeds 3 digits (e.g., `999+`) | Count text caps at `999+` to avoid breaking tab width. Selector logic in Dev. |
| Selected main agent, then user clicks a sub-agent card | Inspector swaps; main panel selected ring drops to 0 (default state) on the next render; sub-agent card gains its selected ring. Only one selected ring active at a time across the page. |
| Click on `[ACTIVE]` strip badge | Bubbles to panel handler; same effect as panel click (per AC8 the badge will `stopPropagation` only if it gains its own onClick later — today it has none, so the bubble is desired). |
| Long current-action text causes panel to grow tall | Outline still wraps the full grown panel (outline tracks border-box). No truncation enforced at this layer — `CurrentActionBlock` owns its own truncation. |
| `prefers-reduced-motion` | Outline transitions fall to 0 ms (`--motion-none` fallback already wired in DESIGN-SYSTEM.md motion section). Tab activation is instant either way. |
| `prefers-reduced-transparency` | Panel falls back to `--bg-tier-main-flat` (already specified in DESIGN-SYSTEM.md line 1708). Outline still renders normally. |
| Light mode contrast bug guard | All token choices reuse tokens that landed correctly post-recent contrast fix; no raw hex colors, no rgba literals introduced. |
| QA mock fixture has Failed = 0 and Stuck = 9 | Failed tab shows `Failed 9` (per merge), is enabled and selectable; Active stays default with empty-state copy. Hero screenshot from `00-spec.md` AC26 captures this exact state. |

---

## References

### Patterns reused (internal)
- `<SubAgentCard>` solid hover border + focus outline → directly inspired
  the panel hover/selected ring (with stroke down-weighted from 2 px to
  1.5 px for the larger surface).
- `<MainAgentTier>` 3 px left stripe + tier wash → kept as tier identity,
  separate dimension from selection.
- ROADMAP row counters → bare-number-after-label format reused on tabs.

### Competitors (from `01-competitors.md`)
- **Linear issue rows**: full-row click target with subtle bg-tint hover;
  drove our "panel ring, not bg-tint" choice (we have a tinted CurrentActionBlock
  inside, can't double-tint).
- **GitHub PR list tabs (`Open 7 / Closed 213`)**: directly inspired the
  inline `Active 3` count format, default-active-tab choice, and WAI-ARIA
  tab semantics.
- **Datadog APM service panel**: closest analog to our parent+span layout
  with a fully clickable panel including the kind-tinted "current op"
  callout — validates that nesting a tinted block inside a clickable panel
  is a known-good pattern.
- **Cursor IDE 2.6→3.x regression**: cautionary tale informing the
  decision to put the click handler on the wrapper component
  (`<MainAgentTier>`), not duplicate it on inner children.
- **WAI-ARIA APG tabs pattern**: the canonical reference for the
  manual-activation roving-tabIndex implementation.

URLs are in `01-competitors.md` § Source URLs.

---

## Open Questions forwarded to Dev

- **Q-DEV-5 (NEW)**: Should the new tab buttons live in a dedicated file
  `src/replay/SubAgentTabs.tsx` (preferred — keeps `<SubAgentRollup>`
  thin and lets the test suite target the tablist in isolation) or stay
  inline inside `<SubAgentRollup>`? Recommendation: dedicated file. No
  design impact either way — Dev's call on file shape.
- Q-DEV-1, Q-DEV-2, Q-DEV-3, Q-DEV-4 from `00-spec.md` are unchanged
  and unanswered by Designer (correctly Dev's purview).

---

## DESIGN-SYSTEM.md update

**No new tokens introduced.** The new tab pattern is internal to the
Replay surface and not yet promoted to the cross-feature design system.
If a second feature needs tabs (e.g., the Inspector branch picker),
we'll promote `<Tabs>` to a system primitive then. For now, an internal
component is the right granularity (avoids speculative API surface).

A small **note** entry will be added to `DESIGN-SYSTEM.md` under the
existing "Replay session-detail tier system" section pointing at this
spec — so future designers know the tablist pattern exists in the
codebase before reinventing it. No token table additions.

(Whether to actually write that note is up to Lead — `DESIGN-SYSTEM.md`
edits in this dispatch are scoped to "only if a genuinely new reusable
pattern emerges". One internal use does not yet meet that bar.)
