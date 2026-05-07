# main-agent-panel-clickable — 01-competitors

> Owner: PM. Generated 2026-05-06. Covers both B1 (parent-row clickable
> panel) and B2 (status-tab filter for child queue) since they are
> shipping together.

---

## Scope of comparison

Two distinct UX idioms are in play; we evaluate each against the same
peer set where applicable.

- **B1**: parent-row-as-clickable-target inside a hierarchical
  detail/triage view (parent + child queue).
- **B2**: child-queue status filter — chips vs tabs vs dropdown,
  default tab choice, count badges, "stuck" / "needs attention"
  bucketing.

---

## Competitors surveyed

| # | Product | URL | Why included |
|---|---------|-----|--------------|
| 1 | **Linear** — issue list & sub-issue parent rows | https://linear.app/docs/issues | The reference modern triage UI. Parent issues, sub-issues, status tabs. |
| 2 | **GitHub Pull Requests** list | https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/about-pull-request-reviews | Canonical Open/Closed tab + count-badge pattern; billions of users have the muscle memory. |
| 3 | **Vercel deployments** list | https://vercel.com/docs/deployments/overview | Anti-pattern reference: status filter via dropdown, not tabs. Useful as the "don't do this" example. |
| 4 | **Cursor IDE** — chat history sidebar parent/child rows | https://docs.cursor.com/chat/overview | Direct competitor in the agent-trace surface. Cautionary tale on parent-row clickability bugs. |
| 5 | **Datadog APM** — service detail with span list | https://docs.datadoghq.com/tracing/services/service_page/ | Mirror of our parent-agent + child-span layout; their parent panel is fully clickable. |

---

## Feature comparison — B1 (parent panel clickable)

| Capability | Linear | GitHub PRs | Vercel | Cursor | Datadog APM | **agent-viz today** | **agent-viz after this fix** |
|---|---|---|---|---|---|---|---|
| Parent row in hierarchical view is fully clickable | ✅ entire row | ✅ entire row | ✅ entire row | ⚠️ partial (header only in 2.6.x; regressed in 3.x) | ✅ entire panel | ❌ only inner strip header | ✅ entire `<MainAgentTier>` panel |
| Hover affordance on parent row | ✅ subtle bg tint | ✅ row bg shift | ✅ row bg shift | ✅ tint | ✅ ring + tint | ⚠️ on strip only | ✅ panel-wide hover ring |
| Selected-state visual on parent row | ✅ left accent stripe + bg | ✅ active row bg | ✅ ring | ⚠️ inconsistent | ✅ panel ring | ⚠️ strip only | ✅ 2 px panel ring + existing 3 px stripe |
| Keyboard activation (Enter/Space) | ✅ | ✅ | ✅ | ⚠️ buggy | ✅ | ⚠️ strip only | ✅ |
| Inner controls don't bubble (stopPropagation) | ✅ | ✅ | ✅ | ✅ | ✅ | n/a | ✅ |
| Symmetry with child rows (same click contract) | ✅ | ✅ | ✅ | ❌ asymmetric | ✅ | ❌ asymmetric | ✅ |

### What competitors do well (B1)

- **Linear**: the entire issue row is the click target; the assignee
  avatar, status pill, and label chips inside the row stop propagation
  cleanly. Selected-state is a single 3 px left stripe — exactly the
  idiom we already adopted for `<MainAgentTier>`.
- **GitHub PR list**: row-as-target is dead obvious; hover row-bg
  shift is subtle but unmissable; the title link inside the row is
  technically a separate `<a>` but clicking the row chrome routes the
  same way. Lesson: redundant click targets are fine if they all
  resolve to the same selection event.
- **Datadog APM service panel**: the closest analog to our setup —
  parent service header + nested span timeline. The whole panel,
  including the kind-tinted "current operation" callout (their version
  of our CurrentActionBlock), is one click target. They also keep
  inner controls (filter chips, time-range scrubber) `e.stopPropagation`'d.

### What competitors do badly (B1)

- **Cursor IDE chat history (2.6.11 → 3.x)**: parent thread rows became
  partially clickable when they reorganized the sidebar — clicking the
  metadata strip works, clicking the title sometimes doesn't. Multiple
  GitHub issue reports tracking this. Direct cautionary tale: this is
  exactly the failure mode we are about to fix on Replay.
- **Vercel**: while deployments list rows are clickable, the parent
  *project* card on the dashboard mixes link targets — clicking the
  project name goes to overview, clicking the latest-deployment chip
  goes to that deployment, clicking dead space does nothing. Lesson:
  pick one default selection and let inner controls stop propagation;
  don't fragment.

---

## Feature comparison — B2 (status tabs for child queue)

| Capability | Linear | GitHub PRs | Vercel | Cursor | **agent-viz today** | **agent-viz after this fix** |
|---|---|---|---|---|---|---|
| Status filter as **tabs** (not chips/dropdown) | ✅ tabs (Backlog/Active/Done) | ✅ tabs (Open/Closed) | ❌ dropdown | n/a | ⚠️ chip-row (single-select) | ✅ tabs (Active/All/Done/Failed) |
| Default tab is the "needs attention" bucket | ✅ Active | ✅ Open | ❌ All | n/a | ❌ All | ✅ Active |
| Count badges per tab | ✅ via group headers | ✅ inline `Open 7` `Closed 213` | ⚠️ in dropdown only | n/a | ✅ on chips | ✅ on tabs |
| Count badge stays in sync with live data | ⚠️ debounced 1 s | ⚠️ stale until refetch | ⚠️ stale | n/a | ✅ live (derived) | ✅ live (derived) — *advantage* |
| Empty-state copy is per-tab specific | ✅ | ✅ | ❌ generic | n/a | ❌ generic | ✅ per-tab |
| WAI-ARIA `role=tablist` + arrow-key nav | ✅ | ✅ | n/a | n/a | ❌ chips | ✅ |
| "Failed/needs attention" bucket merges adjacent severity states | ✅ Backlog absorbs Triage | ✅ Closed absorbs Merged + Closed-unmerged | ❌ split everywhere | n/a | ❌ Stuck shown as separate chip | ✅ Stuck merged into Failed |
| Tab selection persists across session switches | ⚠️ remembers per-project | ✅ remembers per-repo | ❌ resets | n/a | ❌ session switch resets to null | ⚠️ resets to default ("Active") |

### What competitors do well (B2)

- **GitHub PRs**: the `Open 7 / Closed 213` tab + count badge pair is
  the most copied pattern in software. Default = Open. Counts inline.
  Click reroutes the URL — bookmarkable. We deliberately do **not**
  copy the URL-routing piece this iteration (out of scope; Replay does
  not yet route on filter), but the visual + default-tab choices are a
  direct lift.
- **Linear**: groups status-adjacent bucketing well — "Backlog" absorbs
  "Triage" so the default Active view stays clean. Mirrors our
  Stuck→Failed merge decision (D1 in `00-spec.md`). Inactive states are
  one click away, never lost.

### What competitors do badly (B2)

- **Vercel deployments**: status filter is buried in a dropdown
  (`All / Building / Ready / Error / Canceled`). Default = All means
  the user has to manually narrow every visit. Errors don't pop. This
  is the failure mode we're escaping by switching from a 5-chip row to
  a 4-tab strip with Active default.
- **Linear** (downside): per-tab counts use group-header subtotals
  rather than inline tab badges. On long lists this means the count is
  off-screen by the time the tab is. Inline badges (our + GitHub's
  approach) win for at-a-glance scan.

---

## Our differentiation

1. **Live-derived counts on tabs.** GitHub's `Open 7` count goes stale
   until a refetch; ours updates as spans arrive (counts come from
   `deriveSubAgentRollup`, recomputed on every store tick). For an
   agent-trace tool where users sit and watch sub-agents finish, live
   counts are table stakes — and a real differentiator vs. issue-tracker
   competitors who can afford to be lazy.
2. **Symmetric parent/child click contract.** Cursor regressed this in
   3.x; Vercel never had it. Datadog ships it for service pages but not
   for trace flame graphs. We will ship it for both the main agent and
   sub-agents in the same iteration (B1 ACs + the existing
   `replay-content-density` B3 work). One mental model: anything that
   looks like an agent panel **is** clickable, selects that agent, and
   routes the Inspector. The Inspector becomes the single conversation
   surface — nothing else in the industry has the agent-conversation
   inspector branch we shipped 2026-05-06 (`inspector-agent-conversation`).
3. **Stuck-merge restraint.** Rather than build a fifth tab for a
   provisional status (`stuck`) that we already know is misclassified
   in many cases (see `replay-subagent-status-classifier-fix` in Later),
   we hide the noise inside Failed. When the classifier ships, the
   merge is reversible — split Failed into `Failed | Stuck` then. This
   is the opposite of the Vercel-style five-status-chip sprawl that
   never gets pruned.

---

## Risks the comparison surfaced

- **Cursor cautionary tale**: their parent-row click contract regressed
  silently between minor versions because the click handler lived on
  one inner element instead of the wrapper. Our B1 implementation
  must put the handler on `<MainAgentTier>` (the wrapper), **not**
  duplicate it on inner `<MainAgentStrip>` and `<CurrentActionBlock>`.
  This is captured as Q-DEV-2 in `00-spec.md`.
- **Linear's per-project tab persistence** is a feature users grow to
  expect. We are explicitly not shipping persistence (it would tangle
  with the empty-on-fresh-session ergonomic), but we should note it
  for v0.5.x backlog. Logged in `OPEN-QUESTIONS.md` follow-ups.

---

## Source URLs (auditable)

- Linear issues: https://linear.app/docs/issues
- Linear sub-issues: https://linear.app/docs/sub-issues
- GitHub PR list filtering: https://docs.github.com/en/issues/tracking-your-work-with-issues/filtering-and-searching-issues-and-pull-requests
- Vercel deployments: https://vercel.com/docs/deployments/overview
- Cursor chat: https://docs.cursor.com/chat/overview
- Datadog APM service page: https://docs.datadoghq.com/tracing/services/service_page/
- WAI-ARIA tabs pattern (implementation reference): https://www.w3.org/WAI/ARIA/apg/patterns/tabs/
