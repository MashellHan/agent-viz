# replay-detail-redesign — 01-competitors

> PM-owned. How do other tools surface "parent task + child subtasks" in a
> detail view? What's the default state? What's our differentiation?
>
> Method: WebFetch + WebSearch on the cited URLs; cross-checked against
> in-distribution knowledge of these products' current UIs (May 2026).

---

## Competitor 1 — LangSmith (LangChain) trace detail view

- **URL**: https://docs.langchain.com/langsmith/trace-with-langchain
- **Pattern**: Parent run sits at the top of a left-rail **run tree**
  (collapsible). Each row = one run with: run name, type icon
  (chain/llm/tool/retriever), elapsed ms, status dot
  (green=success, red=error, blue=running). Right pane shows the
  selected run's inputs/outputs/metadata. The tree is **expanded by
  default** for the root and one level of children.
- **What they do well**:
  - Tree is the primary visual; status of every child is visible at a glance.
  - No filter pills hiding children — the tree just shows what exists.
  - Status dots are colored consistently and survive selection (no
    color-loss bug like GitHub Actions has).
- **What they miss**:
  - No prompt/intent treatment — root run name is just the chain class
    name, which is opaque ("RunnableSequence") for non-LangChain users.
  - No empty-state copywriting; an empty trace is just an empty rail.
  - Tree gets tall fast on multi-agent runs (no virtualization in the
    free-tier UI as of 2026).

---

## Competitor 2 — Sentry trace view (waterfall)

- **URL**: https://docs.sentry.io/concepts/key-terms/tracing/trace-view/
- **Pattern**: Root transaction at the top of a chronological waterfall.
  Left column = operation name (nested by ancestry). Right column =
  duration bar + inline error/event glyphs. **Default**: shows
  transactions only; spans are collapsed behind a `+` button per
  transaction. Orphan / broken subtraces use dashed connector lines.
- **What they do well**:
  - Strong visual hierarchy: ancestry on the left, duration on the right.
  - Errors show inline in the row, not behind a filter — the failure is
    visible without an extra click.
  - Explicit affordance for orphans / broken trees (dashed lines), not
    silent dropouts.
- **What they miss**:
  - "Default-collapse spans" is the right call for a 10,000-span trace
    but the wrong call for a 9-subagent agent session — the user has to
    expand every transaction to see anything.
  - Header is purely metadata (trace id, env, project, duration); no
    intent / prompt summary because Sentry doesn't have that concept.
  - Filter UX (op type, status) is in a separate toolbar above the
    waterfall and can leave the waterfall empty just like ours does.

---

## Competitor 3 — GitHub Actions workflow run page

- **URL** (visualization graph):
  https://docs.github.com/actions/managing-workflow-runs/using-the-visualization-graph
- **URL** (sidebar): observed via the GitHub Actions UI (referenced
  community thread:
  https://github.com/orgs/community/discussions/167412)
- **Pattern**: Two co-equal views of the same parent → children data:
  1. **Left sidebar** — flat list of jobs with a status icon left of each
     name (✓ green, ✗ red, ● yellow running, ○ gray queued). Always
     visible, always shows all jobs. No filter pills.
  2. **Center "Visualize" graph** — DAG of jobs with dependency edges,
     same status icons inline. One click → drill into a job's logs.
- **What they do well**:
  - **All children always visible.** There is no filter pill that can
    hide a job from the sidebar.
  - Status icon is the first thing your eye hits per row.
  - The visualization graph makes parent → child dependencies obvious
    when they exist.
- **What they miss**:
  - Header is just `<workflow name> #<run number>` + commit SHA —
    no intent summary, no last-action breadcrumb.
  - Status icons lose color contrast after navigating into and back
    out of a run (open community bug:
    https://github.com/orgs/community/discussions/188130).
  - No grouping/virtualization — workflows with 50+ jobs scroll forever.

---

## Competitor 4 — Linear sub-issues on a parent issue

- **URL**: https://linear.app/docs/parent-and-sub-issues
- **Pattern**: Parent issue's detail page renders the description, then
  a `Sub-issues` section as an inline list. Each sub-issue row has:
  status icon (the same circular state-machine icon Linear uses
  everywhere), title, assignee avatar, priority. **Default**: all
  sub-issues visible, ordered by status. Group/order/filter
  controls live in the standard Linear "Display options" menu and are
  off by default for sub-issue sections.
- **What they do well**:
  - Default is "show everything" — no surprise empty states.
  - Status icon is the same vocabulary as the rest of the app, so the
    user has zero learning cost.
  - "Add sub-issue" affordance is inline at the bottom of the list, not
    behind a menu — invites the parent → child mental model.
- **What they miss**:
  - No real-time pulse / "just-changed" affordance — sub-issues update
    when you reload, no live state.
  - No notion of "main agent's last action" — Linear is task-tracking,
    not execution-tracing.

---

## Comparison table

Capabilities × competitors. ✅ = does it well, ⚠️ = does it but with
caveats, ❌ = doesn't do it / does it poorly. **Us-After** = the spec in
`00-spec.md`. **Us-Today** = the broken state we're fixing.

| Capability                                   | LangSmith | Sentry  | GitHub Actions | Linear  | Us-Today | Us-After |
|----------------------------------------------|-----------|---------|----------------|---------|----------|----------|
| Children visible by default                  | ✅        | ⚠️ (txns only) | ✅          | ✅      | ❌       | ✅       |
| No filter strands the user on empty          | ✅        | ❌      | ✅             | ✅      | ❌       | ✅       |
| Parent intent/prompt visible (once)          | ❌        | ❌      | ⚠️ (commit msg)| ✅      | ⚠️ twice | ✅       |
| Per-child status at a glance                 | ✅        | ✅      | ✅             | ✅      | ✅       | ✅       |
| Last-action / live breadcrumb                | ⚠️        | ❌      | ❌             | ❌      | ❌       | ✅       |
| Virtualized list at scale                    | ❌        | ✅      | ❌             | ✅      | ✅ (>8)  | ✅       |
| Dedicated empty-state copy (0 children)      | ❌        | ❌      | ❌             | ⚠️      | ❌       | ✅       |
| Filter UX with auto-recovery on empty bucket | n/a       | ❌      | n/a            | n/a     | ❌       | ✅       |
| Per-session filter reset on switch           | n/a       | n/a     | n/a            | n/a     | ❌       | ✅       |

---

## North-star pattern

**GitHub Actions' "always-show-all-jobs sidebar"** is the closest fit to
the user's verbatim demand ("我想看到 subagent 已经在跑了"). The pattern
is: children are *structural*, not *filterable-away*. Filters narrow what
you focus on, but the existence of a child is never hidden.

Combined with **Linear's parent-page inline list** (status icon + title +
metadata, no chrome between you and the data) and **LangSmith's
status-dot vocabulary** (consistent colors per state), the synthesis is
exactly what `00-spec.md` proposes:

```
Header (intent — once)
Strip (metadata + last-action breadcrumb)
Rollup (filter pills, default "All", auto-recover on empty)
List (the hero — always shows everything within the filter)
```

---

## Our differentiation

1. **Intent on top, metadata below — never both.** None of the four
   competitors render the "what was asked" line cleanly because none of
   them are agent-native (LangSmith comes closest but uses class names,
   not user prompts). Our header + strip split owns this.
2. **Auto-recovery filter.** Sentry, GitHub, and Linear all use stateful
   filters that can leave the user staring at nothing. We add an inline
   "no children match — showing all" recovery affordance with a one-click
   reset. Small, but it kills the exact failure mode in the user's
   screenshot.
3. **Last-action breadcrumb on the parent.** GitHub Actions tells you
   "this workflow is running" but not "the last thing it did 12s ago was
   `Bash → npm test`". For a live agent cockpit, that breadcrumb is the
   difference between a status page and a control panel. (Hooks into
   existing `Span` data — no new IPC.)

If we ship just (1) and (2), we're at parity. (3) is where we leapfrog —
and it's the bridge to the 10× topology-card follow-up captured in the
roadmap.
