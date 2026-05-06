# replay-two-tier-layout — 00-spec

> Owner: PM. Generated 2026-05-06. Stacks immediately on top of
> `replay-page-refactor-v2` (just shipped — commit `cbf4dd3`/`18b8189`). Pure
> visual restructuring; **no new data, no new IPC, no behavior changes**. The
> page already has all the right components — they just don't read as a
> hierarchy.
>
> Source: user dogfood feedback 2026-05-06 with annotated screenshot (red box
> drawn around `MAIN AGENT` row + `CurrentActionBlock`, indicating the visual
> grouping is broken between them).

---

## Page mental model (the one-paragraph restatement)

The Replay session-detail page is a **two-tier hierarchy**:

> **Tier 1 — the Main Agent**: one parent session whose Lead-equivalent is
> currently doing one thing right now (a Bash, an Edit, a Read…), with a set
> of cumulative counters describing its life so far.
>
> **Tier 2 — the Sub-Agents it has spawned**: 0..N children dispatched via
> the canonical 5-role roster (`pm / designer / dev / qa / reviewer`), each
> in a state (`idle / active / recently-finished / error`), plus any
> per-instance Task subagents the main agent has dispatched in this session.

The UI must make these two tiers **visually distinct at a glance**. A naive
user landing on the page should be able to draw an imaginary line in 1 second
that separates "this is what the main agent is doing" from "this is what its
subagents are doing." Today they cannot — every section is rendered as a
sibling row at the same indentation, same background, same width, separated
only by a 1 px hairline. The page reads as a flat 5-row stack of unrelated
panels rather than a parent-with-children topology.

---

## Problem

After `replay-page-refactor-v2` shipped, the Replay detail page renders the
following five sections, top to bottom, all as siblings on the same neutral
`--bg-panel` background:

```
┌─────────────────────────────────────────────────────────────────┐
│ SessionHeader  ("有侧边栏功能优化…")                              │  56 px
├─────────────────────────────────────────────────────────────────┤
│ MainAgentStrip   MAIN AGENT · ACTIVE · 2009 spans · 0 files…    │  36 px
├─────────────────────────────────────────────────────────────────┤
│ CurrentActionBlock   READ · (no summary available) · 32s ago    │  64 px
├─────────────────────────────────────────────────────────────────┤
│ SubAgentRollup   SUB-AGENTS · All · 1 · 0 active · 0 done …     │  40 px
├─────────────────────────────────────────────────────────────────┤
│ SubAgentRosterStrip   PM · DESIGNER · DEV · QA · REVIEWER       │  96 px
├─────────────────────────────────────────────────────────────────┤
│ SubAgentCardList   <one stuck card>                              │  …
└─────────────────────────────────────────────────────────────────┘
```

User-reported failure (screenshot, red box):

> The `MAIN AGENT · ACTIVE · 2009 spans …` row and the `READ · (no summary
> available)` block underneath it look like **two unrelated horizontal bands**
> rather than "the main agent is currently doing a READ." The user has to
> *parse* — read the labels, infer the hierarchy from prose — instead of
> *seeing* it.

Same problem on the lower half: `SUB-AGENTS · All · 1 …` (the rollup), the
5-card roster strip, and the stuck card list are three sibling bands. The
user can't tell at a glance "all of this stuff under the divider belongs to
sub-agents."

### Concrete visual deficiencies (the things to fix)

1. **No shared container for the main-agent tier.** The 36 px `MainAgentStrip`
   and the 64 px `CurrentActionBlock` are siblings on `agent-detail`, with
   `--bg-panel` background, separated only by a hairline. Visually they are
   "two rows", not "a row and its child."
2. **No shared container for the sub-agent tier.** The 40 px `SubAgentRollup`,
   the 96 px `SubAgentRosterStrip`, and the per-instance `SubAgentCardList`
   are three siblings. The rollup floats alone above the roster, and the
   roster floats alone above the card list. None of them visually claim
   each other.
3. **No tier header.** The "MAIN AGENT" label is buried inside the
   `MainAgentStrip` body, level with the status badge and counters. There
   is no large/loud "MAIN AGENT" header at the top of the tier that says
   "everything below me, until the next tier, is the main agent."
4. **No accent / color signal that distinguishes the two tiers.** The page
   uses neutral `--bg-panel` everywhere; the only color is the kind-tint on
   `CurrentActionBlock` (signals *kind*, not *tier*) and the per-state tints
   on roster cards (signals *state*, not *tier*).
5. **No left-edge tier marker.** The 3 px left-accent on `CurrentActionBlock`
   conveys kind, but there is no equivalent at the *tier* level — nothing
   says "this column of pixels on the left edge of the main-agent tier marks
   it as a tier."
6. **Inconsistent inner padding / rhythm.** Each component sets its own
   horizontal padding. Adjacent components don't share a "content column"
   — the strip's left text edge, the block's accent stripe, and the roster
   card grid's first card all start at slightly different x-coordinates,
   reinforcing the "five separate rows" reading.

### Cost of not solving

- The page's whole design premise (parent-with-children situational
  awareness) is invisible to a fresh viewer. The user has to read the labels
  to reconstruct what should be obvious from layout.
- Future additions to either tier (e.g. a per-tier header action, a
  collapse toggle, a tier-level menu) have nowhere to live — there is no
  tier container to hang them on.
- We re-litigate the screenshot bug every iteration: each new component
  (CurrentActionBlock, RosterStrip, future drilldown) gets dropped in as
  another sibling row, perpetuating the flat-stack reading.
- The 10× topology-card vision (`replay-detail-topology-card` in Later) has
  no scaffolding to grow into. A tier container is the natural seam to
  later replace with a topology card.

---

## User & Use Case

**Persona**: same as `replay-page-refactor-v2` — the harness operator
(this user). Has 5 subagent roles defined in `.claude/agents/`. Runs
`/feature` end-to-end pipelines autonomously and checks Replay periodically.

**Scenario A — fresh glance (the screenshot case)**:

1. User has a long-running `/feature` pipeline going. Main agent is
   currently mid-`READ`. One stuck subagent in the card list.
2. User flips to Replay → sees the session detail.
3. **Today**: 5 horizontal bands. The user has to *read* the labels
   ("MAIN AGENT", "SUB-AGENTS") to parse what belongs where. The READ
   action looks orphaned — visually it's just another row, not "what
   the main agent is doing now." Verbatim user feedback (zh):
   > 这块缩进有些奇怪 一眼看不出来 是 main agent 的输出. 页面布局优化一下
   > 能快速看出来是 main agent 和 sub agent 的两层结构和信息细分
4. **After**: page reads as **two distinct vertical zones**, each with its
   own container, header, and accent. The main-agent zone visually owns
   the strip + current-action-block (single rounded panel, single accent
   bar on the left, "MAIN AGENT" header at top). The sub-agent zone
   visually owns the rollup + roster + card list. The two zones are
   separated by clear vertical breathing room and read as
   parent / children at a glance.

**Scenario B — onboarding a new viewer**:

1. A teammate sees a screen-share for the first time, never having used
   the app.
2. Without any verbal explanation, they should be able to ask "is the
   main agent currently doing X?" and "what is the dev sub-agent doing?"
   pointing at the right zones — within 2 seconds.

---

## Proposed Behavior

### Information hierarchy (top → bottom)

```
┌─────────────────────────────────────────────────────────────────┐
│ SessionHeader                                              56 px │  unchanged
├─────────────────────────────────────────────────────────────────┤
│ ▍ ╔══════════════════════════════════════════════════════╗      │
│ ▍ ║ TIER 1 — MainAgentTier                               ║      │
│ ▍ ║                                                       ║      │
│ ▍ ║   MAIN AGENT  ●ACTIVE          (tier header row)     ║      │
│ ▍ ║   ─ counters: 2009 spans · 0 files · 112m tok …     ║      │
│ ▍ ║                                                       ║      │
│ ▍ ║   ┌─current-action─────────────────────────────┐    ║      │
│ ▍ ║   │ ⌥ READ                          32s ago    │    ║      │
│ ▍ ║   │ src/replay/MainAgentStrip.tsx              │    ║      │
│ ▍ ║   └────────────────────────────────────────────┘    ║      │
│ ▍ ╚══════════════════════════════════════════════════════╝      │
│                                                                  │
│ ▎ ╔══════════════════════════════════════════════════════╗      │
│ ▎ ║ TIER 2 — SubAgentsTier                               ║      │
│ ▎ ║                                                       ║      │
│ ▎ ║   SUB-AGENTS  ·  All  1  active 0  done 0  failed 0  ║      │
│ ▎ ║                                                       ║      │
│ ▎ ║   [PM] [DESIGNER] [DEV] [QA] [REVIEWER]              ║      │
│ ▎ ║                                                       ║      │
│ ▎ ║   ┌─per-instance card (stuck)─────────────────┐     ║      │
│ ▎ ║   │ Task → research-skip · 12m · stuck         │     ║      │
│ ▎ ║   └────────────────────────────────────────────┘     ║      │
│ ▎ ╚══════════════════════════════════════════════════════╝      │
├─────────────────────────────────────────────────────────────────┤
│ FilesTouchedPanel · ActivityMiniStrip                  unchanged │
└─────────────────────────────────────────────────────────────────┘

Legend:
  ▍ — 3px tier-1 accent stripe (main-agent tier identity color)
  ▎ — 2px tier-2 accent stripe (sub-agents tier identity color)
  ╔ ║ ╚ — tier container chrome (rounded-corner panel + tier-tint background)
```

### B1 — `<MainAgentTier>` container

A new presentational wrapper component, `src/replay/MainAgentTier.tsx`,
that **wraps** the existing `<MainAgentStrip>` and `<CurrentActionBlock>`
into a single visually-grouped tier panel. **The two child components are
not modified internally** — only their parent container changes.

**Composition** (top to bottom inside the tier):

1. **Tier header row** (~28 px): a loud, dedicated row that reads
   `MAIN AGENT` (uppercase `--type-micro` or a slightly larger weight —
   Designer to spec) on the left, with the existing status badge
   (`ACTIVE` / `IDLE` / `ENDED`) immediately to its right. This row is
   the first thing the eye lands on when the tier renders. The label
   moves OUT of `<MainAgentStrip>`'s body and INTO this tier header
   (Designer + Dev to coordinate; the existing testid
   `data-testid="main-agent-strip"` stays on the strip body, and a new
   testid `data-testid="main-agent-tier-header"` lives on the new row).
2. **Counters row** (~24 px): the existing counters from
   `<MainAgentStrip>` (`N spans · N files · N tok · started <relTime>`)
   render as the second row of the tier. The `<MainAgentStrip>` body
   shrinks to **just the counters** (lose the in-body label since it
   moves up to the tier header).
3. **Current action panel** (~64–96 px): the existing
   `<CurrentActionBlock>` renders below counters, **inside** the tier
   container — visually contained, sharing the same outer rounded-corner
   panel. The kind-tint on `CurrentActionBlock` continues to live on its
   own inner background (it's the "what is the agent doing" callout
   inside the larger "main agent" zone).

**Tier container chrome** (the visual signal that says "this is a tier"):

- **Outer panel**: rounded `--radius-lg` (10 px) all four corners. The
  panel has its own background distinct from the page background — a
  *subtle* tint (Designer to spec; suggest a 4 % wash on `--bg-panel`
  via `color-mix` so it reads as "elevated zone" without looking like
  a colored card). This is the single most important visual change — it's
  what makes the strip + current-action visually one thing.
- **Left accent stripe**: 3 px solid in a tier-identity color (suggest
  reusing `--accent` — macOS system blue — since the main agent is the
  primary subject of the page). The stripe spans the full height of the
  tier container.
- **Inner padding**: shared `--space-3` (12 px) horizontal, `--space-3`
  vertical. All inner content (header row, counters row, current-action
  block) shares the **same left text edge** — no more drift between
  `<MainAgentStrip>`'s padding and `<CurrentActionBlock>`'s padding.
- **Outer margin**: `--space-3` (12 px) below the SessionHeader,
  `--space-4` (16 px) below itself (creating a clear gap before the
  next tier — see B3 for tier-separation rhythm).

**Sizing**:
- Min total height: ~140 px (28 header + 24 counters + 64 block + padding).
- Max total height: ~172 px (when current action wraps to 3 lines).
- Width: 100 % of the agent-detail content area, minus outer margins.

**MUST NOT**:
- Change the internal logic of `<MainAgentStrip>` or
  `<CurrentActionBlock>` beyond removing the in-body "MAIN AGENT" label
  text from the strip (the label moves to the tier header). All
  selectors, props, data sources unchanged.
- Introduce its own selectors. It's a layout component, not a data
  component.
- Be expandable / collapsible in iter-1 (out of scope; see Out-of-Scope).

### B2 — `<SubAgentsTier>` container

A second new presentational wrapper, `src/replay/SubAgentsTier.tsx`,
that **wraps** the existing `<SubAgentRollup>`, `<SubAgentRosterStrip>`,
and `<SubAgentCardList>` into a single visually-grouped tier panel.

**Composition** (top to bottom inside the tier):

1. **Tier header row** (~28 px): `SUB-AGENTS` label on the left in the
   same micro/uppercase style as the main-agent tier header. This is
   the second thing the eye lands on. Crucially: this header is *part
   of the tier*, not a sibling sitting above the rollup. The existing
   "SUB-AGENTS" prefix label inside `<SubAgentRollup>` is dropped (or
   restyled as redundant; Designer to call) since the tier header now
   carries the identity.
2. **Rollup pills row** (~32 px): the existing
   `<SubAgentRollup>` filter pills (`All · active · done · failed ·
   stuck`) render as the second row, no longer needing their own
   "SUB-AGENTS" prefix.
3. **Roster strip** (~96 px): the existing `<SubAgentRosterStrip>`
   renders below the rollup, **inside** the tier container. The 5
   role cards remain a CSS grid as today.
4. **Per-instance card list** (fills): the existing
   `<SubAgentCardList>` renders at the bottom of the tier, scrolling
   inside the tier container if needed. (Today the card list scrolls
   inside `agent-detail-cards`; the new tier container takes over
   that role.)

**Tier container chrome** (visually distinct from the main-agent tier):

- **Outer panel**: same `--radius-lg` rounded corners. Background tint
  uses a *different* hue from the main-agent tier — suggest a 4 % wash
  in a neutral / cool gray (Designer to spec; it must be perceptibly
  different from the main-agent tier wash so the two zones don't
  blend). The contrast does not need to be loud — calm zones, not
  competing colors.
- **Left accent stripe**: 2 px solid (slightly thinner than the
  main-agent's 3 px to signal "secondary tier") in a different color
  — suggest `--text-tertiary` (a calm gray) or `--kind-subagent`
  (already defined in DS for sub-agent topology elsewhere). Designer
  picks; the constraint is that it must read as *different* from the
  main-agent stripe.
- **Inner padding**: identical horizontal/vertical rhythm to the
  main-agent tier so both tiers feel like siblings of the same
  family.
- **Outer margin**: `--space-4` (16 px) above (creating the gap below
  main-agent tier), `--space-3` below.

**Sizing**:
- Min height: ~196 px when card list is empty (28 header + 32 rollup
  + 96 roster + 24 empty-state copy + padding).
- Max height: fills remaining viewport; scrollable internally.
- Width: matches the main-agent tier exactly (same content column).

**Empty-state behavior**:
- When `subAgents.length === 0`, the per-instance card list area shows
  the existing empty-state copy ("No sub-agents yet — when the main
  agent dispatches a Task, it will appear here.") **inside the tier
  container**, not as a floating element on the page background. The
  roster strip remains visible as the "team status" board (per
  `replay-page-refactor-v2`).

### B3 — Tier separation rhythm

The two tiers are separated by **clear vertical breathing room** —
`--space-4` (16 px) of pure page background between the bottom of the
main-agent tier and the top of the sub-agents tier. This gap is what
makes the two zones read as distinct topological siblings rather than
as one continuous rounded panel. The page background must be visible
in this gap.

If the agent-detail container itself has its own background, that
background must be perceptibly different from the tier-container
background tints — suggest the page-area background remains
`--bg-panel` (the existing default) while tier containers use
`color-mix(in srgb, <tier-color> 4 %, var(--bg-panel))`. The 4 % wash
is enough to perceive the tier as elevated; Designer to verify against
the existing 10 % kind-tint formula on `CurrentActionBlock` so the
nested element doesn't double-tint into mud.

### B4 — Information hierarchy within each tier

Each tier follows the **same internal rhythm** so the user learns the
pattern once:

| Slot | Main-agent tier | Sub-agents tier |
|---|---|---|
| 1. Tier header (loud) | `MAIN AGENT` + status badge | `SUB-AGENTS` |
| 2. Counters / filter (calm) | spans · files · tok · started | All · active · done · failed · stuck pills |
| 3. Live activity (focal) | `CurrentActionBlock` (kind-tinted callout) | `RosterStrip` (5 role cards) |
| 4. Detail / drill (filling) | (none — out of scope iter-1) | `SubAgentCardList` (per-instance cards) |

This 4-slot rhythm is the cross-tier consistency the user can rely on:
"top of every tier = identity; second row = aggregate state; third row
= what's happening now; fourth row = drill into individual things."

### B5 — Vertical-budget impact

| Region | Today (post-v2) | Proposed |
|---|---|---|
| SessionHeader | 56 | 56 |
| (gap) | 0 | 12 |
| **MainAgentTier** | — | ~140 (combines strip 36 + block 64 + new header 28 + padding) |
| (gap, tier separator) | 0 | 16 |
| **SubAgentsTier** | — | ~196 (combines rollup 40 + roster 96 + new header 28 + padding) before card list |
| MainAgentStrip (loose) | 36 | absorbed |
| CurrentActionBlock (loose) | 64 | absorbed |
| SubAgentRollup (loose) | 40 | absorbed |
| SubAgentRosterStrip (loose) | 96 | absorbed |
| **Cumulative chrome above first dynamic card** | ~292 px | ~420 px |

The proposed total chrome grows by ~128 px because of the explicit tier
headers + tier outer paddings + the inter-tier gap. This is intentional
— it buys the parent/children visual reading. At reference viewport
1440 × 900, this still leaves ~480 px for the per-instance card list
inside the sub-agents tier, which fits ~3 cards (156 px each) above the
fold. The first dynamic card MUST remain visible above the fold (per
`replay-detail-redesign` AC10) — Designer to verify in mockup; if the
budget breaks, shrink the sub-agents tier header to 24 px and tighten
internal paddings to `--space-2`.

### B6 — Backwards compatibility

- All existing testids on inner components stay (`main-agent-strip`,
  `current-action-block`, `sub-agent-rollup`, `sub-agent-roster-strip`,
  `sub-agent-card-list`).
- Two new testids: `data-testid="main-agent-tier"` on the outer
  `<MainAgentTier>` container, `data-testid="sub-agents-tier"` on the
  outer `<SubAgentsTier>` container.
- All existing keyboard cascade (`Esc`, `f`) continues to work
  unchanged — the new containers do not capture or alter keyboard
  events.
- All existing selectors, store reducers, and IPC channels are
  untouched.

---

## Acceptance Criteria

QA verifies on a real Tauri-shell launch (memory:
`feedback_real_app_launch_qa`) with a live `/feature` pipeline.
Playwright fixtures supplementary only.

### Tier containers exist

- [ ] **AC1** — `<MainAgentTier>` renders as a single DOM element with
  `data-testid="main-agent-tier"`, containing as descendants both
  `[data-testid="main-agent-strip"]` and `[data-testid="current-action-block"]`.
- [ ] **AC2** — `<SubAgentsTier>` renders as a single DOM element with
  `data-testid="sub-agents-tier"`, containing as descendants
  `[data-testid="sub-agent-rollup"]`, `[data-testid="sub-agent-roster-strip"]`,
  and `[data-testid="sub-agent-card-list"]`.

### Visual grouping (the screenshot fix)

- [ ] **AC3** — `<MainAgentTier>` has a `getBoundingClientRect()` that
  encloses both `<MainAgentStrip>` and `<CurrentActionBlock>` with no
  inter-component gap larger than its own internal padding (i.e. the
  strip and block share the tier's background — no page background
  visible between them).
- [ ] **AC4** — `getComputedStyle(<MainAgentTier>).backgroundColor` is
  non-transparent and **differs** from `getComputedStyle(<agent-detail>).backgroundColor`
  (the tier container reads as a distinct elevated panel).
- [ ] **AC5** — `<MainAgentTier>` has a non-zero left border (or a
  pseudo-element accent stripe) in a tier-identity color. Verified via
  computed style: `borderLeftWidth >= 2px` AND `borderLeftColor` is
  not `--border-hairline`.
- [ ] **AC6** — `<SubAgentsTier>` satisfies the equivalent of AC3, AC4,
  AC5, with its own background tint and accent color **different from**
  the main-agent tier. Verified by comparing computed background colors
  and accent colors between the two tiers.

### Tier separation

- [ ] **AC7** — There is a vertical gap of ≥12 px between the bottom of
  `<MainAgentTier>` and the top of `<SubAgentsTier>` at the reference
  viewport (1440 × 900, content pane width 760 px). Verified via DOM
  rect math.
- [ ] **AC8** — In the gap region between the two tiers, the page
  background (`--bg-panel` or whatever the agent-detail uses) is
  visible — i.e. no element bridges the two tiers visually.

### Tier headers

- [ ] **AC9** — `<MainAgentTier>` renders a tier header element with
  `data-testid="main-agent-tier-header"` that contains the literal
  text `"MAIN AGENT"` and the existing status badge
  (`[data-testid="main-agent-status"]`). The header is the
  first child of the tier container in DOM order.
- [ ] **AC10** — `<SubAgentsTier>` renders a tier header element with
  `data-testid="sub-agents-tier-header"` that contains the literal
  text `"SUB-AGENTS"`. The header is the first child of the tier
  container.
- [ ] **AC11** — The "MAIN AGENT" text is no longer rendered inside
  `<MainAgentStrip>`'s body (it has moved to the tier header). Verified:
  `[data-testid="main-agent-strip"]` `textContent` does NOT contain
  the substring `"MAIN AGENT"`.

### Cross-tier rhythm consistency

- [ ] **AC12** — Both tier headers use the same typography
  (`computedStyle.font` / `letterSpacing` / `textTransform` match
  between `main-agent-tier-header` and `sub-agents-tier-header`).
- [ ] **AC13** — Both tier containers use the same border-radius
  (`getComputedStyle(...).borderTopLeftRadius` matches between the two
  tiers). Suggested value `--radius-lg` (10 px).
- [ ] **AC14** — Both tier containers use the same horizontal inner
  padding (matching `paddingLeft` and `paddingRight`).

### Glance test (the user's "1 second" requirement)

- [ ] **AC15** — On a freshly loaded session at the reference viewport,
  a viewer can identify, by pointing at pixels alone (no label
  reading), the boundary between the main-agent zone and the
  sub-agents zone. QA performs this manually: covers all text in the
  page with a sticky note, then asks a fresh teammate "where does the
  main agent end?". The answer must point at the inter-tier gap, not
  at the rollup pills row, the SessionHeader, or anywhere else.

### Regression guards

- [ ] **AC16** — All `replay-page-refactor-v2` ACs (AC1–AC18 in that
  spec) continue to pass. This is a delta on top of v2, not a
  regression.
- [ ] **AC17** — All `replay-detail-redesign` ACs (AC1–AC14) continue
  to pass — the filter UX, recovery notice, and session-switch reset
  behaviors are untouched.
- [ ] **AC18** — At the 880 px window minimum width (per app
  constraint), both tiers continue to render their content without
  horizontal scroll. Roster strip continues to wrap to 3+2 rows when
  the inner content area drops below 720 px.

### Empty-state grace

- [ ] **AC19** — On a session with `subAgents.length === 0`, the
  `<SubAgentsTier>` still renders (with header, rollup, roster strip
  showing 5 idle cards), and the empty-state copy for the card list
  renders **inside** the tier container, not as a floating element on
  the page background.

---

## Out of Scope

- ❌ **Collapsible tiers**. Tiers are always-expanded in iter-1. Adding
  a chevron + collapse state is a separate UX question (different
  default per persona, animation budget, keyboard semantics) — defer.
- ❌ **Replacing the strip-+-roster vertical stack with a true
  topology card** (the 10× version). That is `replay-detail-topology-card`
  in the Later list and stacks on top of this tier scaffolding once
  the shape proves out.
- ❌ **Per-tier action menu / overflow** (e.g. a kebab on the tier
  header for "expand all" / "filter" / "export"). No tier-level
  controls in iter-1; all controls remain inline on their existing
  components.
- ❌ **Per-tier "live since" timestamp on the tier header** (could be
  useful but introduces a derived datum and is not on the screenshot).
- ❌ **Animating the tier-tint as a function of activity** (e.g. main
  agent tier brightens when active, dims when ended). Static tier
  tints in iter-1.
- ❌ **Backend / IPC / parser / store changes**. None.
- ❌ **Renaming or removing any of the inner components**. The
  refactor is purely additive: two new wrapper components + one tiny
  edit inside `MainAgentStrip` (drop the in-body "MAIN AGENT" label
  text since the tier header carries it).
- ❌ **Tinting `SessionHeader`, `FilesTouchedPanel`, or
  `ActivityMiniStrip`** to match tier chrome. Those remain neutral.
- ❌ **Adding a Lead-orchestrator card or a third tier**. The page is
  parent + children; no third tier exists.

---

## Edge Cases

- **Cold session, no spans, no subagents**: both tiers still render.
  Main-agent tier shows counters at zero, current-action-block in its
  empty state ("Waiting for the agent's first action…"). Sub-agents
  tier shows 5 idle role cards + empty-state copy in the card list
  area. Both tier containers visible with chrome.
- **Very long current action that wraps to 3 lines**: main-agent tier
  grows to ~172 px. Tier separation gap stays at 12 px. Sub-agents
  tier shifts down by 32 px; first dynamic card may push slightly
  below the fold at 1440×900 — acceptable trade for the visual fix
  (per Designer's mockup verification in B5).
- **Roster strip wraps to 2 rows at narrow width**: sub-agents tier
  grows ~88 px. The tier container expands; tier-separation gap
  unchanged.
- **All 5 roles concurrently active + 8+ Task subagents in card list**:
  tier container grows; card list scrolls internally. Tier chrome
  remains intact at all sizes.
- **Tier-tint contrast with `CurrentActionBlock`'s 10 % kind-tint**:
  the kind tint sits *inside* the main-agent tier's 4 % wash. Designer
  to verify the nested mix doesn't muddle (suggest the tier wash use
  a hue-neutral mix like a slight luminance bump, leaving hue room for
  the kind-tint to read clearly).
- **Light theme**: both tier washes invert (slightly darker than
  page background instead of slightly lighter). Same perceptibility
  budget. Designer to spec exact tokens.
- **`prefers-reduced-transparency`**: tier washes can be solid
  surface tokens instead of `color-mix` recipes. No motion changes
  are required by this feature so `prefers-reduced-motion` is a no-op.

---

## Open Questions

(Captured in `OPEN-QUESTIONS.md`. Do not block on these — make calls,
log, proceed.)

- **Q-DESIGN-1**: exact tier-wash strength (4 % vs 6 % vs 8 % on
  `--bg-panel`). Pre-call: 4 % keeps the inner `CurrentActionBlock`
  10 % kind-tint readable; revisit if mockup fails the perceptibility
  test.
- **Q-DESIGN-2**: tier-accent color choices. Pre-call: main-agent
  uses `--accent` (3 px), sub-agents uses `--text-tertiary` or
  `--kind-subagent` (2 px). Designer to confirm against the
  perception that "blue stripe = primary subject."
- **Q-DESIGN-3**: do tier headers get a small icon (e.g. a person
  glyph for main-agent, a group glyph for sub-agents) to reinforce
  the parent/children semantic? Pre-call: NO icons in iter-1 — text
  only — because the existing `KIND_META` icon vocabulary is for
  *actions* not *agents*, and inventing tier icons opens a design
  thread we don't need to ship the layout fix.
- **Q-DESIGN-4**: should the tier header row be sticky inside its
  tier when the card list scrolls? Pre-call: NO sticky in iter-1 —
  the whole tier scrolls together; sub-tier sticky is a future
  refinement.
- **Q-DEV-1**: does the new outer container affect the existing
  `agent-detail-cards` scroll container? Likely yes — the card list
  scroll boundary moves from `agent-detail-cards` to the
  sub-agents-tier container. Dev to refactor; no observable behavior
  change.
- **Q-DEV-2**: where to remove the "MAIN AGENT" label text from
  `MainAgentStrip` — delete it entirely, or leave it as a
  visually-hidden span for AT? Pre-call: visually-hidden span (no AT
  regression) since the tier header now carries the visible label.
- **Q-LEAD-1**: should we collapse the tier headers' typography to
  match the existing `--type-micro` (uppercase 11 px) used by
  internal labels, or introduce a new `--type-tier-header` token
  one notch larger? Pre-call: reuse `--type-micro` to avoid
  inventing tokens; if Designer wants more punch, weight 600 vs 500
  is enough lift without a new token.

---

## Priority

**P0** — direct verbatim user dogfood feedback on the page that is
the Replay tab's hero. Stacks immediately on the just-shipped
`replay-page-refactor-v2`.

Reasoning:

1. The fix is **layout-only**. No new selectors, no new IPC, no new
   data. Estimated ≤4 hours of Dev with TDD: two new wrapper
   components, two new tier-wash tokens in DESIGN-SYSTEM.md, two
   new testids, one tiny edit inside `MainAgentStrip` to relocate
   the in-body label.
2. It does not undo any prior ship — `CurrentActionBlock`,
   `SubAgentRosterStrip`, `SubAgentRollup`, `SubAgentCardList` all
   stay exactly as built.
3. It is the natural foundation for the future
   `replay-detail-topology-card` (10× topology) — having a
   `<MainAgentTier>` and `<SubAgentsTier>` already factored out
   means the topology card can later replace
   `<SubAgentsTier>`'s contents without touching the rest of the
   page.
4. The user's complaint is grounded in a screenshot with red box
   annotation — zero ambiguity about what they want.
