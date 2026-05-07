# main-agent-strip-counters-split — Design

> v0.4.12 hotfix · Designer for Lead · 2026-05-07
> Resolves Q-DESIGN-1..4 from `00-spec.md`. Pure CSS + selector
> presentation refactor. No new IPC, no new design-system tokens
> (one local utility class flagged for future promotion).

---

## Decisions at a glance (TL;DR for Dev)

| Q | Decision | One-line reason |
|---|----------|-----------------|
| Q-DESIGN-1 | **Layout B (dense row)** with `@container` 2-row wrap below 720px | Preserve 36px identity on wide; only grow strip when info actually requires it |
| Q-DESIGN-2 | **iter-2** — reserve `▸` chevron on SUB segment, no handler | Per-role drill needs a popover surface (out-of-scope hotfix); leave the visual hook |
| Q-DESIGN-3 | **Cost is the headline** — `--text-primary`, weight 600, tabular-nums, +1px optical size | AC18 ships proof on a $-figure; entire feature premise is "money matters" |
| Q-DESIGN-4 | **Footer chip when N>0, hidden otherwise** | Spec default; no tooltip ceremony for a debug-only number |

---

## UX Flow

1. User opens session in Replay. MainAgentTier panel renders. Strip shows
   tier-split counters immediately (selector is sync).
2. As `useSessionTail` ingests new spans, **only the changed segments**
   re-render (MAIN tokens animate the digit-tick on increment; SUB
   segment unchanged unless a sidechain span lands).
3. If `wallClock − active < 60s` → strip shows only `started 1d ago`.
   Otherwise → `started 1d ago · active 1h 21m` with `· active …` in
   `--text-secondary`.
4. If acompact files exist, a second hairline-separated row appears
   below row1 with `+ N compact snapshots · Mm tok` in dim text.
5. If the resolved model is unknown → cost slot renders `—` (em-dash)
   in `--text-tertiary`, never `$0` (AC4).
6. On narrow windows (container < 720px), row1 wraps after the MAIN
   segment so SUB and TOTAL drop to row1.5; strip grows to ~64px.

No new mouse interactions in iter-1 — the **whole tier panel** is
already the click target (per `replay-page-refactor-v2`'s
main-agent-panel-clickable B1). The strip stays purely presentational.

---

## Screens / States

### State 1 — wide window, MAIN-only session, known model

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ MAIN AGENT  [LIVE]   MAIN  412 spans · 18 files · 30.8m tok · $42.18  │  …  │
│                      started 1d ago · active 1h 21m                          │
└──────────────────────────────────────────────────────────────────────────────┘
   ↑ in-tier wash; strip = 36px tall (still). Row1 only.
```

When SUB count is zero we **collapse the SUB segment entirely** (don't
render `SUB 0 spans · 0 files · 0 tok · $0.00`). The TOTAL segment is
also suppressed when MAIN==TOTAL. This keeps simple sessions visually
quiet — the split only appears when there's something to split.

### State 2 — wide window, MAIN+SUB session (the canonical case)

```
┌─────────────────────────────────────────────────────────────────────────────────────────────┐
│ MAIN AGENT  [LIVE]                                                                          │
│   MAIN  412 spans · 18 files · 30.8m tok · $42.18   │   SUB  1.8k spans · 27 files · 81.3m tok · $173.40  ▸   │   TOTAL  2.2k · 38 files · 112m · $215.58  │
│   started 1d ago · active 1h 21m                                                            │
└─────────────────────────────────────────────────────────────────────────────────────────────┘
```

- Tier-prefix labels (`MAIN`, `SUB`, `TOTAL`) use `t-micro`
  uppercase letter-spacing 0.06em, color `--text-tertiary`.
- Pipe `│` separators between tiers use `--text-tertiary` at alpha
  0.4 with 8px horizontal padding (visually heavier than the in-tier
  `·` separator — these segment major regions, not minor counters).
- TOTAL drops the `spans`/`files`/`tok` units (just the numbers,
  separated by `·`) so it reads as a roll-up summary, not a
  third repeat. The `$` figure keeps full precision.
- Chevron `▸` after the SUB cost is a **8px** glyph in `--text-tertiary`,
  no hit target in iter-1. Iter-2 will wire it to a per-role popover;
  until then it signals "more detail available eventually."

### State 3 — narrow window (container width < 720px), MAIN+SUB

```
┌──────────────────────────────────────────────────────────┐
│ MAIN AGENT  [LIVE]   MAIN  412 · 18f · 30.8m · $42.18    │
│                      SUB   1.8k · 27f · 81.3m · $173 ▸   │
│                      TOTAL 2.2k · 38f · 112m · $215.58   │
│                      started 1d ago · active 1h 21m      │
└──────────────────────────────────────────────────────────┘
```

Strip grows to `auto` (~64–72px). Each tier on its own line, indented
under the badge. Unit suffixes (`spans`, `files`, `tok`) abbreviated
to `·`/`f`/numeric-suffix to keep each line under one row width.

### State 4 — acompact footer present

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ MAIN AGENT  [LIVE]   MAIN 412 · 18f · 30.8m · $42  │  SUB 1.8k · 27f · 81.3m · $173 ▸  │  TOTAL …  │
│                      started 1d ago · active 1h 21m                          │
│                      ＋ 14 compact snapshots · 31.4m tok                      │  ← --text-tertiary, t-micro
└──────────────────────────────────────────────────────────────────────────────┘
```

Footer is a sibling row below row1 (and below the started/active row),
top hairline `--border-hairline` at alpha 0.5, `padding-top: 4px`,
`margin-top: 4px`. Strip total height auto-grows by 18px when present,
0px when not.

### State 5 — unknown model (cost = `—`)

```
MAIN  412 spans · 18 files · 30.8m tok · —
```

The em-dash sits in the `cost-figure` slot at `--text-tertiary`, same
optical width as a 5-char `$X.XX`. A `title="model claude-sonnet-4-future not in pricing table"`
attribute on the `—` provides the explanation for power users on hover.
No visible tooltip chrome.

### State 6 — empty / loading session

Strip renders zeroes for spans/files/tok, `—` for cost, omits
`started`/`active` until first span lands. Already the existing
behavior; no change.

---

## Interactions

- **Hover on tier panel** (existing): `--bg-row-hover` wash, 120ms ease.
  Strip itself has no own hover (delegated up to `<MainAgentTier>`).
- **Cost-figure animation on update**: digit-tick — when the cost
  crosses a precision boundary (`$0.42` → `$1.20`, `$42.18` → `$215`),
  the `<span class="cost-figure">` runs a 180ms `opacity: 0.4 → 1`
  transition. No transform, no count-up animation — the user wants
  truth, not theatrics.
- **Token counter increment**: same 120ms opacity-ease on
  `.counter-num` (already exists in current CSS line 894–897).
- **Chevron `▸`**: pure decorative glyph in iter-1. No `cursor: pointer`,
  no `:hover`, no `aria-haspopup`. Removed from tab order.
- **Footer chip**: non-interactive in iter-1.

Animation timing budget: nothing exceeds 200ms; nothing animates on
spans-stream tick except the two opacity fades above. Strip stays calm.

---

## Visual Tokens (all reused from DESIGN-SYSTEM.md)

| Slot | Token / class | Notes |
|------|---------------|-------|
| Tier label (`MAIN`/`SUB`/`TOTAL`) | `t-micro` + `--text-tertiary`, letter-spacing 0.06em | Same as existing `MAIN AGENT` strip label |
| Counter number | `--text-body`, `--font-mono`, `font-variant-numeric: tabular-nums` | Tabular-nums is new for this strip — needed so digits don't reflow on tick |
| Counter unit | `--text-secondary`, sans | Existing `.counter-unit` |
| Inline separator `·` | `--text-tertiary`, `padding: 0 2px` | Existing `.counter-sep` |
| Tier separator `│` | `--text-tertiary` alpha 0.4, `padding: 0 8px` | NEW local class `.tier-sep` |
| **Cost figure** | `--text-primary`, weight **600**, `--font-mono`, tabular-nums, `font-size: calc(var(--type-meta-size) + 1px)` | NEW local class `.cost-figure` — the headline |
| Cost when unknown (`—`) | `--text-tertiary`, weight 400 | Differentiates from a real `$0.00` |
| `started …` / `active …` row | `t-meta`, `--text-secondary` | Existing |
| acompact footer | `t-micro`, `--text-tertiary`, top hairline `--border-hairline` α 0.5 | Existing tokens |
| Chevron `▸` (iter-2 hook) | `--text-tertiary`, 8px glyph | Existing color |

**No new design-system tokens** are added in iter-1. The two new
local classes (`.tier-sep`, `.cost-figure`) live in `replay.css`
alongside the strip and are flagged for promotion to DESIGN-SYSTEM.md
when `insights-usage` (v0.6) needs them across more surfaces.
See "Design-system delta" below.

---

## Components

### Reused
- `<Badge>` — status pill (`live` / `idle` / `ended`), unchanged.
- Existing `.main-agent-strip` shell, `.main-agent-counters`,
  `.counter`, `.counter-num`, `.counter-unit`, `.counter-sep`.

### Modified
- `<MainAgentStrip>` — gains a new sub-structure (`.counter-tier-group`
  per MAIN/SUB/TOTAL), wraps via `@container (max-width: 720px)`.

### New (local, not promoted)
- `<TierCounterGroup>` (in-file, not exported) — renders
  `<label> <count> spans · <count> files · <tokens> tok · <cost>`,
  collapses children when zero (MAIN-only collapse rule, State 1).
- `<CostFigure>` (in-file) — renders `$X.XX` via the AC3 `formatCost()`
  helper, or `—` with the `title` attribute when null.
- `<AcompactFooter>` (in-file) — renders the optional row when
  `acompact.spans > 0`.

---

## Accessibility

- **Live region**: existing `aria-live="polite"` on `.main-agent-counters`
  is preserved. Each tier group gets its own `aria-label="MAIN agent counters"`
  / `"SUB agent counters"` so screen readers don't read 12 numbers as
  one undifferentiated string.
- **Cost figure**: `aria-label="MAIN cost forty-two dollars and eighteen cents"`
  is overkill; instead use `aria-label="MAIN cost 42 dollars 18 cents"`
  via a `formatCostA11y()` helper that VoiceOver pronounces correctly.
  When `—` → `aria-label="MAIN cost unavailable, model not in pricing table"`.
- **Footer**: `role="note"` on the acompact line so AT users know it's
  ancillary, not part of the primary counter set.
- **Color contrast**: all cost figures use `--text-primary` (≥7:1 in both
  light and dark themes per existing token contract). Tier labels at
  `--text-tertiary` are ≥4.5:1 (verified in design-system token table).
- **Tabular-nums**: critical for AT users who have a screen reader read
  changing numbers — fixed digit width prevents word boundary jumps.
- **No new keyboard shortcuts**. Strip has no own focus target
  (per main-agent-panel-clickable B1: tier owns focus).

---

## Edge Cases

| Case | Behavior |
|------|----------|
| Session has zero spans | Show `0 spans · 0 files · 0 tok · —`, no `started`/`active` row, no acompact footer. |
| Session has MAIN spans only | Suppress SUB and TOTAL segments; strip == State 1. |
| Session has SUB spans but zero MAIN | Render `MAIN 0 spans · 0 files · 0 tok · $0.00 │ SUB … │ TOTAL …` — don't collapse MAIN, since the asymmetry is informative. |
| `tokenUsage = undefined` on a span | Span counts toward span count; contributes 0 to tokens/cost (AC12). No visual indication; counts are still trustworthy in aggregate. |
| All spans use unknown model | All three cost figures render `—`; rest of the strip works normally. |
| Mixed: MAIN known model, SUB unknown model | MAIN cost shows `$X.XX`, SUB cost shows `—`, TOTAL cost shows `—` (since we can't sum a known and an unknown). Document this in the `title` attribute on TOTAL `—`: "TOTAL unavailable: SUB contains unpriced models". |
| `wallClock − active < 60s` (AC6) | Drop `· active …`, show only `started Xd ago`. |
| Active duration formatting | Use existing `relTime`-style: `1h 21m`, `45m`, `12s`. Never milliseconds. Never decimal hours. |
| Footer with very large counts (e.g. `+ 1,847 compact snapshots`) | Use `Intl.NumberFormat` thousands grouping. Footer can wrap to 2 lines if needed. |
| Cost > $10,000 | `formatCost` returns `$12,345`. Tabular-nums keeps it aligned. |
| Strip rendered outside a tier (legacy isolation tests, `insideTier=false`) | Layout still works — the badge takes its old slot, counters wrap below if needed. Same `@container` rule applies. |
| Light theme | `--text-primary` ≈ near-black, `--text-tertiary` ≈ mid-gray. Cost figure stays readable; tier separator `│` at α 0.4 gives a visible-but-quiet divider. |
| Dark theme | `--text-primary` ≈ near-white. Cost in 600-weight on dark needs the `--font-mono` hinted weight to avoid bloom; verified via existing perf-HUD pattern (CSS line 789, mono 400 11px works at 600 too). |

---

## Layout decision rationale (Q-DESIGN-1)

Considered three options:

1. **Layout A** — three stacked rows, strip = 80px always.
2. **Layout B** — single dense row + `@container` wrap when narrow.
3. **Hybrid** — Layout A only when SUB > 0, Layout B never.

**Chose B.** Reasoning:

- **Identity preservation**: the 36px strip is a hard-won UX decision
  from `replay-page-refactor-v2` (commit `cbf4dd3`), where the
  CurrentActionBlock owns visual gravity below. Permanently growing
  the strip to 80px would compete with that block for attention.
- **Information-density**: with tier prefixes (`MAIN`, `SUB`, `TOTAL`)
  and pipe separators, the row reads naturally left-to-right and the
  three `$` figures land in a predictable rhythm. Power users (the
  spec persona) can eye-scan it in under 2 seconds.
- **Progressive disclosure**: when there's nothing to split (MAIN-only
  session), the strip looks identical to the v0.4.11 strip plus a `$`
  figure. Zero learning cost for the common case.
- **Container queries**: TypeScript Tauri webview supports `@container`
  natively (CSS Containment Level 3, Webkit ≥ 16). Wrap to 2 rows on
  narrow without media-query hackery.

Hybrid (Option 3) was tempting but creates **two distinct visual
languages** for the same component, which the design-system principles
explicitly call out as a smell ("one component, one identity"). The
@container wrap is a graceful single-language degradation.

---

## Cost prominence rationale (Q-DESIGN-3)

Three weights considered:

1. **Parity** — cost in `--text-body` weight 400, same as token counts.
2. **Heavy** — cost in `--text-primary` weight 600, +1px size,
   tabular-nums.
3. **Hero** — cost in display type, separate top-right slot, large.

**Chose option 2 (Heavy).** Reasoning:

- AC18 mandates the QA proof artifact is "a real-window screenshot
  showing all three tiers, a non-`—` cost". The cost is what the
  feature ships on; the eye should land on it first.
- Option 3 (Hero) would force a layout overhaul and break the
  panel-clickable invariant. Out-of-scope for a hotfix.
- The +1px optical bump + 600 weight is just enough to register as
  "this is the conclusion" without pulling so hard that token counts
  feel dismissed (they're still the audit trail).
- Verified against pew's web UI — pew uses identical "money is body
  weight + 1px" treatment in its session table, which is the exact
  prior-art the spec keys off of.

---

## acompact footer rationale (Q-DESIGN-4)

- **Always-visible-when-nonzero footer** (spec default) — chosen.
- Tooltip-only-on-info-icon — rejected; introduces a click target
  for a number that's never the answer to a question, just a sanity
  check.
- Separate tier-style row — rejected; visually elevates acompact
  to peer of MAIN/SUB, which is exactly the misdirection AC7
  exists to prevent.

The footer is informational ballast: when present, it explains why
TOTAL might look slightly smaller than a naive sum of `wc -l`. When
absent, it doesn't pay rent.

---

## Per-role drill-down (Q-DESIGN-2) — iter-2 spec

**Out of scope for iter-1.** Documented here so iter-2 has a target.

Iter-2 design (NOT implemented now):

- Click `▸` on the SUB segment → opens a popover anchored to the
  segment, 320px wide, with rows:
  ```
  ROLE        SPANS  FILES   TOKENS   COST
  pm           42     2       1.2m     $4.18
  designer     38     5       2.1m     $7.42
  dev         920    18      48.0m   $112.00
  qa          612     1      24.5m    $42.30
  reviewer    188     1       5.5m     $7.50
  ```
- Sort by cost desc by default. Header row hover → toggle sort.
- ESC / outside-click closes. `?` from popover opens keyboard help.
- Aria: `role="dialog"`, focus-trap, return focus to chevron on close.
- Reuses `<RoleBadge>` from `roleRoster.ts` for the role column.

**Iter-1 hook**: render `▸` glyph but don't bind a click handler.
This reserves the visual real-estate so iter-2 doesn't shift layout.

---

## Design-system delta

**No tokens added.** Three local CSS classes added to `replay.css`,
flagged for promotion when a second consumer appears:

```css
/* Promotion candidates — review when insights-usage (v0.6) lands */
.main-agent-strip .tier-sep { color: var(--text-tertiary); opacity: 0.4; padding: 0 8px; user-select: none; }
.main-agent-strip .cost-figure { color: var(--text-primary); font-weight: 600; font-family: var(--font-mono); font-variant-numeric: tabular-nums; font-size: calc(var(--type-meta-size, 12px) + 1px); }
.main-agent-strip .cost-figure[data-cost="unknown"] { color: var(--text-tertiary); font-weight: 400; }
```

When `insights-usage` (v0.6) ships its per-turn cost chart, these
should be promoted to:
- `--type-cost` (size + weight + tabular-nums recipe)
- `--tier-sep-color` (tier separator pipe)
- `<CostFigure>` component in DESIGN-SYSTEM.md § Components

Until then, keeping them local avoids polluting the system with
single-use tokens.

A line will be appended to `DESIGN-SYSTEM.md` § "What's intentionally
not in the system yet" noting these candidates.

---

## Visual-regression baselines (for QA, AC17)

QA should capture baselines for these states (real Tauri shell, per
project-memory rule about real artifacts):

1. **wide-MAIN-only-known-model** — synthetic session, MAIN spans only,
   Sonnet pricing. Cost present, no SUB segment, no acompact footer.
2. **wide-MAIN+SUB-known-model** — the canonical case (target session
   `90203e2c-…` from the spec). All three tiers, three `$` figures,
   `· active …` present.
3. **wide-MAIN+SUB-with-acompact** — same as 2 plus footer row showing
   `+ N compact snapshots · Mm tok`.
4. **narrow-wrapped** — viewport ≤ 720px container width, all three
   tiers wrap to row1.5/row1.75/row1.9.
5. **unknown-model** — synthetic session with a model not in the
   pricing table. All three cost slots show `—`.
6. **light-theme + dark-theme** of state 2 (the primary case).

Baselines live under `tests/__visual__/main-agent-strip/`.

---

## References

- pew web UI cost rendering: `/Users/mengxionghan/workspace/pew/packages/web/src/lib/pricing.ts:238`
  — formatCost source of truth; weight + size treatment.
- `replay-page-refactor-v2` strip baseline: commit `cbf4dd3`,
  `src/replay/MainAgentStrip.tsx`, `src/replay/replay.css:848-905`.
- DESIGN-SYSTEM.md § "Session-agent-detail extensions" — original
  `MainAgentStrip` component spec (line 930).
- ccusage UI: <https://ccusage.com/> — informs cost-prominence
  decision (their tables also use weight + tabular-nums for `$`).
- Linear's session-detail "metadata strip" pattern — informs the
  pipe-separated tier-prefix decision (verified via Linear desktop
  screenshot in `research/design-references/` if needed; iter-1 did
  not require new captures since the visual is a delta from existing
  strip, not a greenfield surface).

---

## Open questions resolved

- Q-DESIGN-1: **Layout B**, single row + @container wrap.
- Q-DESIGN-2: **iter-2** for per-role drill; iter-1 reserves the `▸`
  glyph as forward-compat hook.
- Q-DESIGN-3: **Cost is the headline** — `--text-primary`, weight 600,
  tabular-nums, +1px.
- Q-DESIGN-4: **Footer when N>0, hidden when N=0**. No tooltip, no
  separate tier row.

## Open questions newly raised (for Dev / PM)

- **Q-DESIGN-5** (for Dev): when a session has heterogeneous models
  across spans (some Opus, some Sonnet), should the cost be
  per-span-resolved (sum each span's `$` based on its own model)
  or session-resolved (use the dominant model)? Recommend
  **per-span-resolved** to match pew. Flag if perf is a concern.
- **Q-DESIGN-6** (for PM): when `insights-usage` (v0.6) ships, should
  the strip's cost figures become click-targets that deep-link into
  the per-turn cost chart? Worth a roadmap note.
