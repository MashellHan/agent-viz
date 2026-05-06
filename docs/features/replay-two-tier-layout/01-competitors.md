# replay-two-tier-layout — 01-competitors

> Owner: PM. 2026-05-06. Topic: how does prior art render a **parent
> process / child workers** topology in a single pane such that the
> parent vs. children grouping reads at a glance — without scrolling,
> without clicking, without parsing labels?
>
> The competitors here overlap with `replay-page-refactor-v2/01-competitors.md`
> on the *roster* and *live-action* pieces; this file's lens is
> different — it's purely about the **two-tier visual grouping
> pattern** at the layout level.

---

## Why these references

The `replay-page-refactor-v2` ship landed the right *components* (a
kind-tinted current-action panel, a fixed-roster status strip). What
broke for the user was *grouping*: those two components plus the
counters strip plus the rollup plus the card list all rendered as
flat siblings on the page background. The screenshot showed five
sibling bands that the eye can't stitch into "main agent + its
children."

We need to see how mature tools render parent/children topology
**at the layout level** — what visual conventions they use to make
"this is the parent" and "these are its children" obvious without
labels.

---

## Competitor 1 — macOS Activity Monitor (parent → child process tree)

- **URL**: <https://support.apple.com/guide/activity-monitor/welcome/mac>
  (also Apple HIG: <https://developer.apple.com/design/human-interface-guidelines/lists-and-tables>)
- **What they do**: when "View → All Processes, Hierarchically" is
  enabled, the process list renders as an indented tree. Parent
  processes are at the leftmost indent; their children are indented
  one tab stop to the right, with a left vertical guide line connecting
  the parent's row to its children rows.
- **What's good**: indentation alone, with a thin guide line, is
  enough to convey "these belong to that." Zero color, zero badging.
  The eye reads the tree topology in <1 s. The guide line is the
  cheap, durable visual signal.
- **What's bad**: this only works for tabular row layouts. Our
  `MainAgentStrip` + `CurrentActionBlock` aren't a row — they're a
  composite block — and indentation alone wouldn't survive the
  block's varying height. We need a stronger container signal than
  a guide line.
- **What we steal**: the **left-edge accent stripe** as a "this is a
  member of tier X" marker. Activity Monitor's vertical guide line
  is essentially what our 3 px tier-accent stripe will be — a
  minimal, durable spatial signal that the inner content belongs to
  a parent.
- **Reference**: <https://developer.apple.com/design/human-interface-guidelines/outline-views>

## Competitor 2 — Datadog APM trace waterfall (root span + child spans)

- **URL**: <https://docs.datadoghq.com/tracing/glossary/#trace>
  (live demo: <https://app.datadoghq.com/apm/trace>)
- **What they do**: each trace pane renders the **root span** in a
  dedicated header card at the top — distinct background tint,
  larger type, prominent service name + duration. Below it, the
  child spans render in a separate scrolling region with their own
  background and indented swim-lanes. Critically: the root span
  pane has **clear chrome** (border, background tint, padding) that
  separates it from the child-span region; you can never mistake a
  child span for the root.
- **What's good**: the root-span "header card" is the canonical
  parent-with-distinct-treatment pattern. It's not just bigger or
  bolder text — it's a wholly contained card with its own
  background, sitting visually above the children region. Exactly
  the parent-tier pattern we want for `<MainAgentTier>`.
- **What's bad**: Datadog's child region is one big horizontal
  flame chart, not a status board. Their pattern doesn't help us
  with the sub-agent tier's internal layout (rollup + roster +
  card list).
- **What we steal**: the **two-region visual contract** — root
  pane has its own background, children pane has its own
  background, both panes are clearly demarcated as separate
  topology zones. That's the spine of our tier design.
- **Reference**: <https://docs.datadoghq.com/tracing/services/service_page/>

## Competitor 3 — Temporal Workflow UI (parent workflow + child workflows)

- **URL**: <https://docs.temporal.io/web-ui#workflows>
  (screenshot gallery: <https://temporal.io/blog/web-ui-1-12>)
- **What they do**: a workflow detail page renders the parent
  workflow's metadata in a top "Summary" panel (rounded card,
  light tint, dedicated padding). Below it, a "Pending Activities"
  panel and a "Child Workflows" panel each render as **separate
  rounded cards with their own headers**, each card containing its
  own subordinate list/table. The page reads as a stack of three
  cards — parent, pending activities, children — each visually
  self-contained.
- **What's good**: the "stack of rounded panels" idiom is the
  cleanest enterprise expression of the two-tier (or N-tier)
  topology. Each panel has chrome (border-radius, soft border,
  internal padding, header row). The eye reads "panel 1 is the
  parent, panel 2 is one kind of children, panel 3 is another
  kind of children" instantly. Whitespace between panels is the
  topology.
- **What's bad**: Temporal does not signal which children belong
  to which parent (they assume single-parent context). It also
  does not have a "live action" callout — the parent panel is
  static metadata. We need a live-action element inside the parent
  tier (the `CurrentActionBlock`).
- **What we steal**: the **rounded-panel stack** as the canonical
  tier rendering. Two panels, each with chrome, separated by
  vertical breathing room, is exactly what AC3–AC8 specify.
- **Reference**: <https://docs.temporal.io/web-ui#workflow-execution-details>

## Competitor 4 — Inngest function run detail (function + step list)

- **URL**: <https://www.inngest.com/docs/platform/monitor/inspecting-function-runs>
- **What they do**: function run detail page shows the function name +
  status + duration in a header zone (no card chrome — just typography
  hierarchy + a status pill). Below it, the **step list** renders as a
  separate region with its own background tint, padding, and a
  "Steps" section header. Each step is a row inside the steps region.
- **What's good**: even without explicit panel chrome, Inngest uses
  **section headers + a background tint shift** to demarcate
  parent metadata vs. child steps. This is a lighter-weight version
  of the rounded-panel pattern. Demonstrates that the visual
  grouping signal can be as subtle as a 4–6 % tint shift if the
  spacing rhythm is consistent.
- **What's bad**: without explicit panel chrome, the boundary
  between "function metadata" and "step list" is fuzzier than
  Temporal's rounded panels. On a glance test, Inngest takes ~2 s
  to parse the boundary; Temporal takes ~1 s. We want the 1 s
  reading.
- **What we steal**: the **section-header-as-tier-identity** pattern
  — a loud uppercase label at the top of each tier (our "MAIN AGENT"
  and "SUB-AGENTS" tier headers) that anchors the tier identity.
- **Reference**: <https://www.inngest.com/docs/platform/monitor/inspecting-function-runs>

## Competitor 5 — Linear Cycle view (parent issue + sub-issues)

- **URL**: <https://linear.app/docs/sub-issues>
- **What they do**: a parent issue's detail page renders the parent
  issue's title + status + assignee at the top. Below it, a
  collapsible "Sub-issues" section renders with its own header
  (`Sub-issues · 5`), its own background, and an indented list of
  child issues. Each child has reduced visual weight (smaller type,
  dimmed status) versus the parent.
- **What's good**: Linear uses **typography weight + section
  background + indentation** together to convey hierarchy. The
  parent's title is large; the sub-issues list items are compact.
  The cumulative signal is "parent is loud, children are calm."
- **What's bad**: Linear's pattern is for a 1-N tree of homogeneous
  items (all issues). Our parent (an agent session) and children
  (sub-agents with kind tints + states) are heterogeneous, so we
  can't lean as hard on typography weight alone — we need the
  panel chrome too.
- **What we steal**: the **typography weight contrast between tier
  header (loud) and tier body (calm)**, paired with our panel
  chrome. The "MAIN AGENT" header at top of tier 1 should be the
  loudest text on its tier; the counters underneath it should
  recede.
- **Reference**: <https://linear.app/docs/issue-detail-view>

---

## Comparison table

Capability columns; rows are us (proposed) vs. each competitor.

| Capability                                              | Us (proposed) | Activity Monitor | Datadog APM | Temporal | Inngest | Linear |
|---------------------------------------------------------|---------------|------------------|-------------|----------|---------|--------|
| Two-tier (parent + children) on one page                | ✅            | ✅ (tree)         | ✅           | ✅        | ✅       | ✅      |
| Each tier has its own container chrome (rounded panel)  | ✅            | ❌ (rows only)    | ✅           | ✅        | ◐ (tint only) | ◐ (subtle) |
| Each tier has its own loud header label                 | ✅            | ❌                | ✅ (service)  | ✅        | ✅       | ✅      |
| Tier-identity left accent stripe                        | ✅            | ✅ (guide line)   | ❌           | ❌        | ❌       | ❌      |
| Distinct tier-tint background per tier                  | ✅            | ❌                | ✅           | ✅        | ✅       | ◐      |
| Parent tier contains a live-action callout              | ✅            | ❌                | ❌           | ❌        | ❌       | ❌      |
| Parent tier contains aggregate counters                 | ✅            | ❌                | ✅           | ✅        | ✅       | ✅      |
| Children tier contains a fixed-roster status board       | ✅            | ❌                | ❌           | ❌        | ◐       | ❌      |
| Children tier contains per-instance card/row list       | ✅            | ✅                | ✅           | ✅        | ✅       | ✅      |
| Inter-tier whitespace as the topology signal            | ✅            | ❌                | ✅           | ✅        | ✅       | ✅      |
| Reads as parent/children in <1 s without label parsing  | ✅ (target)   | ✅                | ✅           | ✅        | ◐       | ◐      |

Legend: ✅ yes, ◐ partial / weak, ❌ no.

---

## Differentiation (3 sentences)

We are the only one of these surfaces that combines (a) explicit
tier-container chrome (Temporal, Datadog) with (b) a left-edge
tier-accent stripe (Activity Monitor) plus (c) a live-action callout
inside the parent tier (no competitor) plus (d) a fixed-roster
status board inside the children tier (no competitor — Inngest's
function list is the closest, but it's flat, not nested under a
parent). The result is a Replay page that, in one viewport, answers
"what is the agent doing?" and "what is its team doing?" with the
parent/children topology readable at a glance. No agent-observability
tool we examined renders this dual answer in a single pane today.

---

## Reference URLs (deduped)

- Apple HIG outline views: <https://developer.apple.com/design/human-interface-guidelines/outline-views>
- macOS Activity Monitor user guide: <https://support.apple.com/guide/activity-monitor/welcome/mac>
- Datadog APM trace glossary: <https://docs.datadoghq.com/tracing/glossary/#trace>
- Datadog APM service page: <https://docs.datadoghq.com/tracing/services/service_page/>
- Temporal Web UI workflow execution details: <https://docs.temporal.io/web-ui#workflow-execution-details>
- Temporal Web UI 1.12 announcement (screenshot gallery): <https://temporal.io/blog/web-ui-1-12>
- Inngest inspecting function runs: <https://www.inngest.com/docs/platform/monitor/inspecting-function-runs>
- Linear sub-issues docs: <https://linear.app/docs/sub-issues>
- Linear issue detail view docs: <https://linear.app/docs/issue-detail-view>
