# main-agent-panel-clickable — 00-spec

> Owner: PM. Generated 2026-05-06. Source: user dogfood feedback, two coordinated
> reports filed minutes apart against the just-shipped Replay surface
> (`replay-two-tier-layout`, `replay-content-density`,
> `inspector-agent-conversation` — all shipped 2026-05-06).
>
> Slug retained for continuity with the originating bug report
> ("MAIN AGENT panel clickable"). This feature **consolidates two fixes**
> (B1 + B2) into a single ship to amortize the Designer/Dev/QA pipeline cost.
> The two fixes share zero file overlap but share the same dogfood session,
> the same regression-risk surface (Replay session-detail page), and the same
> design-system pass; bundling them avoids two trips through the harness.

---

## Problem

Two failures on the Replay session-detail page (`src/replay/AgentDetail.tsx`)
that, together, undermine the page's core triage job:

### Failure B1 — MAIN AGENT tier panel "looks interactive but isn't"

After `replay-two-tier-layout` shipped, the page now wraps `<MainAgentStrip>`
+ `<CurrentActionBlock>` in a single `<MainAgentTier>` container — a rounded
panel with a 3 px blue accent stripe, tier wash background, and a "MAIN AGENT"
header. The visual gestalt **announces "this is a card, click me"** (Activity
Monitor, Datadog APM, Linear sub-issues all use the same idiom for
parent-row-as-clickable-target).

In the current code only the inner `<MainAgentStrip>` `<section>` carries
`role="button"` + the `setSelection({kind:'agent', agentId:'main', …})`
handler (see `src/replay/MainAgentStrip.tsx:60-75`). The much larger
`<CurrentActionBlock>` body and the empty padding inside `<MainAgentTier>`
itself receive no click handler. A user who clicks anywhere outside the
36-px-tall strip header — including the most visually-prominent area, the
kind-tinted current-action callout that they came to look at — gets
nothing. The Inspector remains stuck on whatever the previous selection
was, the user concludes "this panel isn't clickable", and the Inspector's
agent-conversation hero (just shipped in `inspector-agent-conversation`)
never fires for the main agent on first try.

The inverse symmetry is also broken: clicking a `<SubAgentCard>` body
(compact or full variant) **does** select that agent and route the
Inspector — fixed in `replay-content-density` (B3, AC13–14, commit
`cbf4dd3`/`18b8189`). Sub-agents are interactive, the parent agent isn't.
That asymmetry teaches the user the wrong mental model.

### Failure B2 — SUB-AGENTS bucket noise drowns the default view

`<SubAgentRollup>` (shipped in `replay-detail-redesign`, commit `cbf4dd3`)
currently renders five chips:
`[All · N] [Active · N] [Done · N] [Failed · N] [Stuck · N] [⋯ N idle]`,
with **`All` as the default** and an auto-recovery notice when a non-null
filter strands at zero cards.

Real-session truth: the user's most-recent dogfood session had
`0 active · 0 done · 0 failed · 9 stuck` — and the underlying
`deriveSubAgentStatus` heuristic mis-buckets cleanly-completed Task
subagents as `stuck` (parent-live + no synthesized `subagent_return` +
lastTs > 60 s — see Later/`replay-subagent-status-classifier-fix`). The
result, for the most common single-prompt-many-Task-dispatches shape:
the page renders `9 stuck` cards by default, dominating the viewport,
each one tinted soft-orange with a "Why stuck?" affordance the user
doesn't need today.

User verbatim:
> "subagents 页面修改展示逻辑按 Tab 展示不同状态的 subagent，
>  默认是展示 active，然后还有 All, Done, Failed"

The ask is two coordinated changes:
1. Switch the visual primitive from chips to **tabs** (segmented-control
   semantics) — accept user's verbatim language and use the established
   tabs convention for status filtering (GitHub Open/Closed, Linear
   Active/Backlog/Done, Vercel Building/Ready/Error).
2. Flip the default selected tab from `All` to `Active` — surface the
   cards the user actually needs to triage right now, push the historical
   noise under explicit user intent.

A third decision falls out of (2): if Active is the default and the
common bucket distribution is `0 active · 0 done · 0 failed · 9 stuck`,
where does Stuck go? See § Decisions for our resolution (merge into
Failed).

### Cost of not solving

- B1 violates the page's mental model: the parent agent panel announces
  click-affordance and refuses it, while sub-agent cards accept it. Users
  conclude "the Inspector wiring is broken" and stop trusting it.
- B2 makes the default Replay view noisy on the most common session
  shape. The user explicitly named this; the ask isn't subjective.
- Both bugs land on the same surface (Replay session detail) and are
  corrected during the same dogfood session. Shipping them together
  amortizes one Designer/Dev/QA pipeline.

---

## User & Use Case

**Persona**: same dogfood persona as `replay-content-density` —
the harness operator running a single Claude Code session with one prompt
that fans out into 5–10 Task sub-agents. They are not a developer
debugging the harness; they are watching it work to know when to step in.

**Scenario**: User opens the Replay tab on a freshly-selected session.
They want to (a) see what the parent agent is currently doing and click
into its full conversation transcript when they want context; (b) glance
at which sub-agents are actively working *right now* without being
distracted by the historical or stuck ones.

**Today's failure walk**:
1. User clicks the kind-tinted "current action" panel of the parent
   agent → nothing happens. Confused, they click the small "MAIN AGENT"
   text — Inspector switches. They learn "only the title is clickable."
2. They glance at the SUB-AGENTS area — it shows 9 orange-tinted stuck
   cards. They wanted to see the 1 active one, but Active is one chip
   buried behind a default-All view. They have to click `Active`, see
   `0 active`, click `All` again, scroll past the 9 stuck cards.

**With this feature**: clicking anywhere inside the rounded MAIN AGENT
panel selects the main agent and routes the Inspector. SUB-AGENTS
defaults to the Active tab; the 9 stuck cards live one tab away under
Failed; the user sees the 1 active card without scroll on first paint.

---

## Proposed Behavior

### B1 — MAIN AGENT tier panel as the click target

- The `<MainAgentTier>` `<section>` (the rounded outer container with
  the 3 px accent stripe) becomes the click target. Cursor is `pointer`
  on hover anywhere inside it; a 1.5 px ring appears on hover (matching
  the existing `--focus-ring-color` token used by `<SubAgentCard>`).
- Click anywhere inside the panel (header, strip, current-action body,
  empty padding) → calls `setSelection({kind:'agent', sessionId,
  agentId:'main'})`. Identical effect to today's strip-header click,
  just reachable from anywhere in the panel.
- Selected state: when the main agent is the current Inspector
  selection, the panel gets a 2 px solid ring in
  `--tier-accent-main` (the existing 3 px stripe stays — the ring is
  *additional* to disambiguate selected vs unselected).
- Keyboard: `tabIndex={0}`, `role="button"`,
  `aria-label="Main agent — open conversation in Inspector"`. Enter and
  Space activate. Focus ring matches the selected-state ring (so
  keyboard users get the same affordance).
- `aria-pressed={isSelected}` on the panel.
- Inner controls that already have their own click semantics
  (the status badge in the strip, any future overflow menu) call
  `e.stopPropagation()` so a click on them does not double-fire the
  panel's onClick. The strip's own `<section role="button">` handler
  is removed (the panel takes ownership; the strip becomes a passive
  layout child) — a `data-clickable-host="tier"` attribute is added to
  the panel for testid stability.
- The visually-hidden "MAIN AGENT" landmark text inside the strip
  (added in `replay-two-tier-layout` for SR navigation) is removed —
  the panel's own `aria-labelledby` already references the visible
  tier-header label.

### B2 — SUB-AGENTS tabs (Active default)

- Replace the current chip row inside `<SubAgentRollup>` with a
  segmented-control "tabs" primitive. Order, left-to-right:
  **`Active` · `All` · `Done` · `Failed`** (4 tabs, no Stuck, no Idle).
- Default selected tab on first paint and on session switch:
  `Active`. The store's `subAgentStatusFilter` initial value flips
  from `null` to `'active'`. The session-switch reset (currently
  resets to `null` per `replay-detail-redesign` AC9) flips to reset
  to `'active'`.
- Each tab shows a count badge after the label:
  `Active 3`, `All 12`, `Done 8`, `Failed 1`. Counts use the existing
  `deriveSubAgentRollup` selector with one new derived count: `failed`
  becomes `failedRaw + stuck` (see Decisions).
- Tabs use `role="tablist"` / `role="tab"` / `aria-selected`. Arrow
  keys cycle, Home/End jump to ends, Tab moves out of the tablist.
  This is the WAI-ARIA tabs pattern, NOT the toggle-buttons pattern
  the chips used.
- Selected tab: filled background `--bg-elevated`, 1.5 px bottom
  underline in `--accent-primary`, text in `--fg-primary`.
- Unselected tab: transparent background, text in `--fg-secondary`,
  border-bottom `transparent` (so layout doesn't shift on selection).
- Disabled tab (count = 0): same as unselected but `cursor: not-allowed`,
  `opacity: 0.5`, `aria-disabled="true"`. Active tab is **never
  auto-disabled** even at count 0 — it's the default and the user
  explicitly chose it (or arrived via initial paint); empty state
  copy handles the zero case.
- Empty-state copy per tab (when 0 results in selected tab):
  - **Active (0)**: "No sub-agents are active right now. Switch to All
    or Done to review history."
  - **All (0)**: "No Task sub-agents have been dispatched yet."
    (existing copy from `replay-page-refactor-v2`).
  - **Done (0)**: "No sub-agents have completed yet."
  - **Failed (0)**: "No failures or stuck sub-agents."
- The auto-recovery `<RollupRecoveryNotice>` from
  `replay-detail-redesign` is **removed** for the Active tab path —
  Active is the explicit default; honoring the user's chosen tab and
  showing honest empty-state copy beats auto-flipping. (The notice
  may still fire if a user manually picks Done with count 0 *while*
  active has cards — see Open Questions Q-DEV-3 for whether to keep
  any auto-recovery at all; recommended: drop entirely, simpler.)
- The trailing `[N total]` chip on the right of the rollup row stays
  unchanged — it's a passive count, not a filter.
- The `[⋯ N idle]` chip is **dropped**. Idle sub-agents (no
  meaningful spans yet) belong under All; users don't filter for them
  intentionally, and no competitor surfaces an idle filter.

### Cross-cutting

- The `<SubAgentRosterStrip>` (the 5 fixed-roster role cards from
  `replay-page-refactor-v2`) is **not affected** by B2. The roster
  strip is a status-board for canonical roles (`pm/designer/dev/qa/
  reviewer`), independent of the per-instance filter beneath it.
  Document this explicitly so QA doesn't regress it.

---

## Acceptance Criteria

### B1 — MAIN AGENT panel clickable (12 ACs)

- [ ] **AC1** Clicking anywhere inside the `<MainAgentTier>` rounded
      panel — including the empty padding above the strip, the
      `<CurrentActionBlock>` body, the kind-tint area — fires
      `setSelection({kind:'agent', sessionId, agentId:'main'})` and
      the right-column Inspector swaps to the main agent's
      `<AgentConversationBody>`. Verified via Playwright click on
      `[data-testid="main-agent-tier"]` body coordinates.
- [ ] **AC2** Cursor is `pointer` on hover anywhere inside the panel
      (verified via computed style on the tier `<section>` and on a
      child `<CurrentActionBlock>` element).
- [ ] **AC3** A hover ring (1.5 px, `--focus-ring-color`) appears
      around the panel on mouseover; matches the
      `<SubAgentCard>` hover treatment for visual symmetry.
- [ ] **AC4** When the main agent is the current Inspector selection,
      the panel renders a 2 px solid ring in `--tier-accent-main`
      (additional to the existing 3 px left stripe). `data-selected="true"`
      attribute is set on the tier `<section>`.
- [ ] **AC5** `tabIndex={0}`, `role="button"`,
      `aria-label="Main agent — open conversation in Inspector"`,
      `aria-pressed={isSelected}` — all present on the tier `<section>`.
- [ ] **AC6** Enter and Space keys, when the tier panel is
      keyboard-focused, fire the same `setSelection` call. `event.preventDefault()`
      stops Space from scrolling the page.
- [ ] **AC7** Focus ring matches selected-state ring; visible at all
      times when the panel has keyboard focus.
- [ ] **AC8** Click on the inner status badge inside `<MainAgentStrip>`
      (the badge that shows `ACTIVE`/`IDLE`/`ENDED`) does **not**
      double-fire the tier click handler — `e.stopPropagation()` is
      called on the badge. Today the badge has no onClick of its own;
      adding stopPropagation now is defensive for a future overflow
      menu / pill-action.
- [ ] **AC9** The strip's own `<section role="button">` handler is
      removed; the strip is now a presentational layout child of the
      tier. The `data-testid="main-agent-strip"` attribute is
      preserved (existing tests reference it). The
      `data-testid="main-agent-tier"` attribute on the parent panel
      is the new canonical click-target testid.
- [ ] **AC10** The visually-hidden "MAIN AGENT" SR-only span inside
      the strip (added by `replay-two-tier-layout`) is removed.
      Screen-reader announcement on focus reads:
      "Main agent — open conversation in Inspector, button". Verified
      via VoiceOver smoke test on the real Tauri shell (per
      `feedback_real_app_launch_qa`).
- [ ] **AC11** Selecting the main agent via panel-click and then
      selecting a sub-agent via card-click and back — the Inspector
      transcript swaps both ways without stale state. `selection`
      survives the `tickAutoFollow` cycle (no regression on
      `inspector-agent-conversation` AC11).
- [ ] **AC12** **Real Tauri shell hero**: launch the app on the live
      session corpus, click the MAIN AGENT panel body (not the
      header), capture screenshot showing
      (a) panel ring in selected state, (b) Inspector showing
      `<AgentConversationBody>` with the parent agent's transcript.
      Per `feedback_real_app_launch_qa`, this is the primary QA
      evidence; Playwright is supplementary.

### B2 — SUB-AGENTS tabs Active default (14 ACs)

- [ ] **AC13** `<SubAgentRollup>` renders a `role="tablist"`
      containing exactly 4 `role="tab"` elements in this order:
      **Active, All, Done, Failed**. No Stuck tab. No Idle chip.
      No `[All]` leading chip (the leading chip is replaced by the
      `All` tab in position 2).
- [ ] **AC14** On first paint of `AgentDetail` for a freshly-selected
      session, the `Active` tab is selected
      (`aria-selected="true"`, filled background, underline). The
      store value `subAgentStatusFilter` is `'active'`.
- [ ] **AC15** On session switch
      (`setSelectedSessionId(differentId)`), the filter resets to
      `'active'` (was `null` per `replay-detail-redesign` AC9). Verified
      via store unit test.
- [ ] **AC16** Each tab shows a count badge using the live derived
      counts. `failed` count = raw failed + raw stuck. Active and
      Done unchanged. All = total `subAgents.length`.
- [ ] **AC17** Tabs follow WAI-ARIA tabs pattern: Left/Right arrow
      cycles selection, Home/End jump to ends, focus moves with
      selection (manual activation). `tabIndex` is `0` only on the
      selected tab; others are `-1`. Verified via keyboard a11y test.
- [ ] **AC18** Clicking a tab calls
      `setSubAgentStatusFilter(<bucket>)`. The filter value never
      becomes `null` via tab interaction (Active replaces the
      "deselect all chips" idiom from chips).
- [ ] **AC19** Selected tab visual: filled background
      `--bg-elevated`, 1.5 px `--accent-primary` underline,
      `--fg-primary` text. Unselected: transparent bg,
      `--fg-secondary` text, transparent underline (no layout shift
      on selection). Verified via visual-regression baseline at the
      3 reference viewports.
- [ ] **AC20** Disabled tab (count = 0 AND tab is not currently
      selected): `cursor: not-allowed`, `opacity: 0.5`,
      `aria-disabled="true"`. The Active tab is **never** auto-disabled,
      even at count 0.
- [ ] **AC21** Empty-state copy per selected tab when 0 cards
      visible:
      - Active 0: "No sub-agents are active right now. Switch to
        All or Done to review history."
      - All 0: "No Task sub-agents have been dispatched yet."
      - Done 0: "No sub-agents have completed yet."
      - Failed 0: "No failures or stuck sub-agents."
- [ ] **AC22** Stuck-status sub-agents render under the **Failed**
      tab and **only** the Failed tab. `SubAgentCardList`'s filter
      predicate maps `status === 'stuck' || status === 'failed'` →
      Failed bucket. Verified via unit test on the filter selector.
- [ ] **AC23** Stuck cards retain their existing visual treatment
      (soft-orange hairline border, "Why stuck?" affordance) — only
      the bucket they live in changes. Verified via Playwright on a
      stuck-card fixture.
- [ ] **AC24** `<SubAgentRosterStrip>` renders unchanged regardless
      of active tab. The 5 canonical role cards
      (`pm/designer/dev/qa/reviewer`) are filter-independent.
      Verified via Playwright on a fixture with `Active` tab and
      `Failed` tab — roster strip identical in both.
- [ ] **AC25** `<RollupRecoveryNotice>` is removed from the rollup.
      The component file may stay in the repo (unused export) or be
      deleted — Dev call. If deleted, the
      `tests/sessionDetail.SubAgentRollup.test.tsx` recovery-notice
      assertions are removed.
- [ ] **AC26** **Real Tauri shell hero**: launch the app on the
      9-stuck-cards session that motivated this spec. First-paint
      screenshot: Active tab selected, 0 cards, empty-state copy
      visible, 9 cards under the Failed tab badge. Per
      `feedback_real_app_launch_qa`, this is the primary QA
      evidence.

### Cross-cutting (3 ACs)

- [ ] **AC27** No regression on `inspector-agent-conversation`
      AC11/AC12: clicking a sub-agent card still routes the
      Inspector to that sub-agent's conversation. Both selection
      paths (panel click for main, card click for sub) coexist.
- [ ] **AC28** `bun run typecheck` clean. `bun test` green.
      `bun run e2e` green on the existing replay suites
      (`replay-detail-redesign`, `replay-page-refactor-v2`,
      `replay-two-tier-layout`, `inspector-agent-conversation`,
      `replay-content-density`).
- [ ] **AC29** Visual-regression baselines updated for:
      `replay-page-tier-main-hover`, `replay-page-tier-main-selected`,
      `replay-page-rollup-tabs-active`, `replay-page-rollup-tabs-failed`,
      `replay-page-rollup-tabs-active-empty`. Per
      `feedback_real_app_launch_qa` these are supplementary to the
      real-shell hero.

---

## Out of Scope

- **Underlying `deriveSubAgentStatus` stuck-misclassification fix**.
  Tracked in Later as `replay-subagent-status-classifier-fix`. B2
  cleans up the *default view* by burying mis-classified stuck
  cards under Failed, but the misclassification itself is a separate
  ship.
- **Topology card** replacing the strip+rollup+list stack. Tracked
  in Later as `replay-detail-topology-card`. B1 makes the panel
  click-target work; the topology 10× version comes later.
- **Multi-select tabs** (showing Active + Failed simultaneously).
  Linear and Datadog support multi-select on status filters; we
  don't need it yet — single-select tabs match GitHub PR list and
  Vercel deployments and the user's verbatim ask.
- **Tab keyboard shortcut** (e.g., `1/2/3/4` to jump to tabs). Nice
  to have; not asked for.
- **Active-tab pulse animation** when a previously-empty Active tab
  receives its first card during live updates. Defer to a follow-up
  if users report missing the moment.
- **Persisting the last-selected tab across sessions in
  localStorage**. Active is the right default for every session;
  persistence here would be regression-shaped (carries last-session
  noise into a fresh triage view).
- **Click handler on the `<SubAgentRosterStrip>`'s individual role
  cards** to filter the per-instance list to that role's instances.
  Out of scope; the roster strip is independent.
- **Updating the chip-style `<RollupRecoveryNotice>` to work with
  tabs**. Just remove it.

---

## Decisions

### D1 — Stuck → Failed merge (vs separate Stuck tab vs Active tab)

**Decision**: Merge `stuck` into the **Failed** tab.

**Reasoning**: Three options were considered:
- (a) **Merge into Failed** *(chosen)*. Stuck = "we can't confirm it
  finished, the parent has been live too long without a return event."
  In failure-mode taxonomy this is a degenerate failure — the user
  needs to investigate it the same way they investigate a real
  failure. Bucketing it under Failed declutters the default Active
  view (the user's primary pain) and matches the user's mental model
  ("things that need attention go to the Failed tab"). Cost: a Failed
  badge that overcounts when the underlying classifier is buggy.
  Acceptable until `replay-subagent-status-classifier-fix` lands.
- (b) Merge into Active. Rejected: stuck cards were active *in the past*;
  surfacing them under the live-triage tab defeats the entire point of
  the redesign.
- (c) Keep a 5th Stuck tab. Rejected: the user's verbatim ask was
  4 tabs ("Active, All, Done, Failed"). Adding a 5th tab violates the
  ask and re-introduces visual noise (every tab competes for header
  attention).

The merge is reversible — when
`replay-subagent-status-classifier-fix` lands, false-positive stuck
classifications will collapse back into Done, and the Failed badge
will accurately count real failures + genuine stuck cases.

### D2 — Tabs vs chips (visual treatment)

**Decision**: **Tabs** (segmented control, WAI-ARIA tabs pattern,
single-select, mutual exclusion).

**Reasoning**: User's verbatim word was "Tab". Tabs convey
single-select-mutual-exclusion semantically; chips convey filter-toggle
(deselectable) semantics. The current chip implementation in
`<SubAgentRollup>` already behaves like single-select-with-fallback
(clicking the same chip twice deselects to All) — we're really
implementing tabs already, just with chip chrome. Switching to true
tabs aligns vocabulary with semantics. GitHub Open/Closed, Linear
Active/Backlog/Done, and Vercel Building/Ready/Error all use tabs for
this exact pattern.

The leading "All · N" chip is absorbed into position 2 of the tab row
(Active first because it's the default, then All, then completion
states). This matches GitHub's PR-list pattern (Open is the leftmost
default tab, Closed second).

### D3 — Selected-state visual for the MAIN AGENT panel

**Decision**: Existing 3 px left stripe stays + **2 px solid ring**
in `--tier-accent-main` on the entire panel border when selected.

**Reasoning**: The 3 px stripe already announces "this is the main-agent
tier" — it's tier identity, not selection state. Selection is a
separate dimension. A 2 px ring around the entire panel border (not
just the left edge) is the same affordance pattern as
`<SubAgentCard>` selected-state (per `replay-content-density` /
`inspector-agent-conversation`), giving cross-tier visual consistency.
The ring color matches the tier accent so the selected state reads as
"this main-agent panel is the current Inspector subject" without
introducing a new color token.

### D4 — `<SubAgentRosterStrip>` is independent of the per-instance
tabs

**Decision**: The roster strip's 5 role cards (`pm/designer/dev/qa/
reviewer`) are **not** filtered by the new tabs. They render
identically across all 4 tabs.

**Reasoning**: The roster strip is a status-board for canonical roles —
it answers "is the dev role currently active across any dispatch?"
The per-instance card list is a queue of individual Task dispatches —
it answers "which Task instance do I want to drill into?" Different
questions, different scopes, different UI primitives. Filtering the
roster strip would conflate them and break the always-visible
status-board contract from `replay-page-refactor-v2` AC9.

QA must explicitly verify this (AC24).

---

## Open Questions

- **Q-DESIGN-1**: Hover ring on the MAIN AGENT panel — solid or dashed?
  `<SubAgentCard>` uses solid in `replay-content-density`. Recommend
  solid for consistency.
- **Q-DESIGN-2**: When the Active tab transitions from N cards to 0
  cards mid-session (last active sub-agent finishes), do we
  auto-flip to Done? Spec says no (Active stays selected, empty-state
  copy shows). Designer can override if dogfood disagrees.
- **Q-DESIGN-3**: Tab badge styling — pill (`Active 3` with bg) or
  inline (`Active · 3`)? Recommend inline for density; matches
  ROADMAP-row counter style.
- **Q-DEV-1**: Where does the click handler live in code — on
  `<MainAgentTier>` itself (cleanest) or on a wrapper passed into
  `<MainAgentTier>` as a child? Recommend on `<MainAgentTier>` —
  the component is presentational today; making it interactive
  is a tier-of-responsibility change Designer should bless.
- **Q-DEV-2**: Should `setSubAgentStatusFilter` initial value be
  refactored to a config constant
  (`DEFAULT_SUB_AGENT_FILTER = 'active'`) so future flips are one
  line? Recommend yes.
- **Q-DEV-3**: Drop `<RollupRecoveryNotice>` entirely or keep for
  manual-pick-empty-bucket case (e.g., user picks Done with count
  0 while Active has cards)? Recommend drop entirely — the
  empty-state copy is honest and Active being default means stranded
  filters are now an explicit user choice. Simpler is better.
- **Q-DEV-4**: `failed` count = `failedRaw + stuck` — should the
  badge visually distinguish (`Failed 1+8`) or unify (`Failed 9`)?
  Recommend unify; the visual split would invite questions about
  the misclassifier and we don't want users distracted from triage.
  Tooltip on the Failed badge can explain ("Includes stuck
  sub-agents — see `replay-subagent-status-classifier-fix`").

---

## Priority

**P0 — v0.4.9 hotfix.**

Both fixes land on the surface that just shipped (5 features in 2
days: `replay-detail-redesign`, `replay-page-refactor-v2`,
`replay-two-tier-layout`, `inspector-agent-conversation`,
`replay-content-density`). They're surgical, low-risk, user-driven,
verbatim-quoted in the brief, and the file overlap with other in-flight
features is zero (`window-default-fullscreen` touches
`tauri.conf.json` + `App.css` + `store.ts.loadInspectorWidth`;
`perf-monitoring` touches `lib.rs` + new `src/perf/`;
`replay-node-graph iter-3` touches `FlowCanvas` / Step Inspector).

ROI: every dogfood session triggers both pains. Effort: S (~50 lines of
diff + tab a11y wiring + visual-regression baselines). Risk: low
(two surgical UI changes, both with clear ACs and clear regression
guards on the just-shipped surface).
