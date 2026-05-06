# replay-two-tier-layout — OPEN-QUESTIONS

> Owner: PM seeded; Designer / Dev resolve. Do not block PM/Designer/Dev
> handoff on these — pre-calls below; record final answers in
> `02-design.md` (Designer) and `03-tech.md` (Dev).

---

## Q-DESIGN-1 — Tier-wash tint strength

**Question**: how strong should the tier-container background wash be
on `--bg-panel`?
**Pre-call (PM)**: 4 % via `color-mix(in srgb, <tier-color> 4%, var(--bg-panel))`.
4 % preserves AAA contrast for body text and leaves perceptual room
for the inner `CurrentActionBlock` 10 % kind-tint to read clearly
without the nested mix muddying.
**Resolve in**: `02-design.md` § B1 / B2.

## Q-DESIGN-2 — Tier-accent color & stripe width

**Question**: which token for each tier's left accent stripe, and at
what width?
**Pre-call**: main-agent tier uses `--accent` (macOS system blue) at
**3 px**; sub-agents tier uses `--text-tertiary` (calm gray) or
`--kind-subagent` (already defined for sub-agent topology) at
**2 px**. The width difference signals tier hierarchy (primary vs.
secondary subject); the color difference makes the two zones
inherently distinguishable.
**Resolve in**: `02-design.md` § B1 / B2 + DS token additions.

## Q-DESIGN-3 — Tier header iconography

**Question**: do tier headers get a small leading icon (e.g. a
person glyph for main-agent, a group glyph for sub-agents)?
**Pre-call**: NO icons in iter-1. The existing `KIND_META` icon
vocabulary is for **actions**, not **agents**, and inventing
agent-tier iconography opens a thread we don't need to ship the
layout fix. Plain uppercase text labels are enough.
**Resolve in**: `02-design.md` § B1 / B2.

## Q-DESIGN-4 — Sticky tier headers when card list scrolls

**Question**: should the sub-agents-tier header row stick to the top
of the tier container when the per-instance card list scrolls inside
the tier?
**Pre-call**: NO sticky in iter-1. The whole tier scrolls together.
Sub-tier sticky introduces stacking and z-index questions and a
sticky-header design we haven't specced. Defer to a follow-up if the
user asks.
**Resolve in**: `02-design.md` § B2.

## Q-DESIGN-5 — Tier-header typography token

**Question**: reuse `--type-micro` (uppercase 11 px) for tier
headers, or introduce a new `--type-tier-header` one notch larger?
**Pre-call**: reuse `--type-micro` to avoid inventing tokens. If
Designer wants more punch, weight 600 vs 500 is enough lift without
a new token.
**Resolve in**: `02-design.md` § B1 / B2 + DS additions if any.

---

## Q-DEV-1 — Card-list scroll boundary

**Question**: today the per-instance card list scrolls inside
`agent-detail-cards` (a wrapper in `AgentDetail.tsx`). When the
sub-agents-tier container takes over as the new outer scroll
boundary, where does the scroll happen — on the tier container
itself, or on an inner sub-element?
**Pre-call**: scroll happens on the tier container itself
(simplest). The existing `agent-detail-cards` div either disappears
or becomes a non-scrolling padding wrapper. No observable behavior
change.
**Resolve in**: `03-tech.md`.

## Q-DEV-2 — `MainAgentStrip` label removal mechanism

**Question**: when the "MAIN AGENT" label moves out of the strip
body and into the tier header, should the strip retain a
visually-hidden span for AT, or fully drop the label?
**Pre-call**: visually-hidden span (no AT regression). The tier
header now carries the visible label; the visually-hidden span
preserves screen-reader announcements that may have referenced
"MAIN AGENT" as part of the strip's region label.
**Resolve in**: `03-tech.md` + tests.

## Q-DEV-3 — Tier component file location

**Question**: where do `MainAgentTier.tsx` and `SubAgentsTier.tsx`
live?
**Pre-call**: `src/replay/MainAgentTier.tsx` and
`src/replay/SubAgentsTier.tsx`, alongside the inner components they
wrap. No new directory needed. Pure presentational; no selectors.
**Resolve in**: `03-tech.md`.

## Q-DEV-4 — Test ID for the inter-tier gap

**Question**: do we need a `data-testid` on the inter-tier gap
itself, or do we test it indirectly via DOM rect math on the two
tier containers?
**Pre-call**: indirectly via rect math (AC7). Adding a DOM element
just for a gap is wasteful; the gap is `margin` between two real
elements, and `getBoundingClientRect()` math is the correct
verification.
**Resolve in**: `03-tech.md` + QA's e2e plan.

---

## Q-LEAD-1 — Sequence vs. concurrent with `replay-page-refactor-v2`

**Question**: `replay-page-refactor-v2` just landed (commit
`cbf4dd3` / `18b8189`). Do we ship this layout fix immediately on
top, or wait for any reviewer feedback to settle?
**Pre-call**: ship immediately. The fix is purely additive
wrappers; if v2 needs touch-ups, both can land together. The user
asked for the layout fix verbatim with a screenshot — don't make
them wait.
**Resolve in**: Lead's call after PM hands off.

---

## Designer resolutions (2026-05-06)

### Q-DESIGN-1 — RESOLVED → **4 % wash, locked**
Kept the PM pre-call. The inner `<CurrentActionBlock>` 10 % kind-tint is
mixed against `--bg-panel` directly (not against the tier wash), so there
is no perceptual compounding when the block sits inside the tier. 6 %
begins to compete with the inner block; 8 % loses the rounded-panel
reading on the gray sub-agents tier. New tokens
`--bg-tier-main` / `--bg-tier-sub` codify the recipe in DS.
Contingency if QA finds the inner block visually melts into the tier
wash for any kind: bump `<CurrentActionBlock>` top + bottom hairlines to
`--border-strong` *only when nested inside `.tier`* (CSS descendant
selector). Not applied by default. Full rationale and contrast
verification in `02-design.md` § Q-DESIGN-1.

### Q-DESIGN-2 — RESOLVED → **Main: `--accent` 3 px · Sub: `--text-tertiary` 2 px**
Took the PM pre-call's primary suggestion. Rejected `--kind-subagent`
(orange) for the sub-agents tier accent: orange is already saturated
inside the tier (used by `subagent_dispatch` / `subagent_return`
spans), and a double-orange reading would create ambiguity ("is this
stripe meaning 'sub-agents zone' or 'subagent_dispatch happening'?").
Calm `--text-tertiary` gray sidesteps the conflict. Width difference
(3 vs 2 px) is the secondary signal — heavier stripe = primary subject.
New tokens `--tier-accent-main` / `--tier-accent-sub` codify in DS.

### Q-DESIGN-3 — RESOLVED → **NO icons. Text only.**
Kept the PM pre-call. `KindIcon` vocabulary is for actions, not agents.
Inventing tier glyphs introduces a new icon family the user has never
seen and competes visually with the existing status badge in the same
row. The tier header is already loud (uppercase, weight 600,
letter-spaced). Cheap to reverse later if the user asks.

### Q-DESIGN-4 — RESOLVED → **NO sticky in iter-1.**
Kept the PM pre-call. The whole tier scrolls together; only the card
list inside `<SubAgentsTier>` may scroll independently, and the tier
header is already at the top of the tier so there is no
"scrolled-past-the-header" failure mode in the typical viewport.
Sticky introduces z-index, scroll-shadow, and inconsistency questions
not worth shipping for a layout-only iteration. Revisit if the user
hits it in real usage.

### Q-DESIGN-5 — RESOLVED → **Reuse `--type-micro`, override weight to 600.**
Kept the PM pre-call. **No new token.** `--type-micro` is the canonical
uppercase-label token across the app; tier headers are a new use of the
same semantic ("section identifier"). Weight 600 (instead of the
default 500) is a one-property override that gives tier headers visible
punch versus the 500-weight uppercase labels inside inner components.
Color = `--text-secondary` (not `--text-primary`) so the header is
clearly readable but cedes focal contrast to the live action and the
role cards underneath. Contrast verified AA in both themes
(light 5.4 : 1, dark 6.8 : 1).

