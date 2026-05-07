# replay-detail-redesign — 00-spec

> Owner: PM. Generated 2026-05-06. Source: user dogfood feedback on real session
> with main agent + 9 Task subagents. Screenshot evidence in
> `docs/features/replay-detail-redesign/screenshots/` (provided by user).

---

## Problem

The Replay tab's session detail page (mounted at `src/replay/AgentDetail.tsx`,
shipped in `flow-live-activity` and prior `session-agent-detail` work) has two
concrete failures that, together, hide what the page exists to show:

### Failure 1 — Duplicate prompt text

Today the page renders, top-to-bottom:

1. `<SessionHeader>` — big bold title via `deriveTitle(session, spans)`
   = **latest** non-meta `user_message`, ≤80 chars.
   (`src/replay/SessionHeader.tsx`, `src/replay/selectors/deriveTitle.ts`).
2. `<MainAgentStrip>` — "MAIN AGENT" label + status badge + a body line via
   `deriveTaskLine(spans)` = **first** non-meta `user_message`, ≤120 chars.
   (`src/replay/MainAgentStrip.tsx`).

For the common case of a single-prompt session (the user's screenshot:
"我今天学习到了claude code的subagent 帮我详解一下这个功能"), both selectors
resolve to the same string. The user sees the prompt printed twice in adjacent
rows — wasted vertical real estate and broken information hierarchy.

### Failure 2 — Default filter hides the topology

`<SubAgentRollup>` (`src/replay/SubAgentRollup.tsx`) renders four pills:
`active · done · failed · stuck`. The store's `subAgentStatusFilter` defaults
to `null` (= show all), but in the user's screenshot the visible state was
`0 active · 0 done · 0 failed · 9 stuck` with the "active" pill visually
selected. The card list below showed "No sub-agents match this filter."

Two intertwined bugs here:

- **(a) Filter UX**: the filter is "sticky" with no auto-fallback. If the
  current filter resolves to an empty bucket while non-empty buckets exist,
  the user is stranded looking at an empty list.
- **(b) Status mislabel** (separate concern, flagged as open question): a
  Task subagent that actually completed got bucketed as `stuck` because
  `deriveSubAgentStatus.ts` treats absence of a `subagent_return` span on
  the parent's timeline + parent-still-live + lastTs > 60s as "stuck".
  Completed Task subagents typically have their return event recorded on
  the *child* session, not synthesized onto the parent.

The user's verbatim demand: he wants to *see* "Claude Code 后面挂着多个
subagent 已经在跑了" — the parent + children topology, not the prompt twice.

### Cost of not solving

- Page fails its core job (showing what the agent is doing) on the most
  common shape of session: one prompt, many Task subagents.
- Forces the user to bounce to the Flow Replay graph (`⌘1`) or `cat | jq`
  the JSONL to see what subagents exist — the exact workaround Replay was
  built to eliminate.
- Erodes trust: a page that says "0 active, 9 stuck, 9 total" while
  rendering "no sub-agents" is internally contradictory and reads as broken
  to a power user.

---

## User & Use Case

**Persona**: project owner / power Claude Code user dogfooding agent-viz on
his own real sessions. Has multiple Task subagents in flight (or just done)
under a single main agent. Opens the Replay tab → clicks a session in the
sidebar → expects the detail pane to be a live cockpit for that agent +
children.

**Scenario** (verbatim from screenshot):

1. User pastes one prompt: "我今天学习到了claude code的subagent 帮我详解一下这个功能".
2. Claude Code spawns ~9 Task subagents to do parallel research.
3. User opens Replay → clicks the session.
4. **Today**: sees prompt twice, then "No sub-agents match this filter."
   Has to discover the filter pills are clickable, click "stuck", then see
   his 9 subagents.
5. **After**: prompt once (in the header). Main-agent strip becomes a
   compact status row. Subagent list is *visible immediately* with all
   9 cards — the page's hero.

---

## Proposed Behavior

### Information hierarchy (top → bottom of detail pane)

```
┌────────────────────────────────────────────────────────────┐
│ SessionHeader (sticky, ~56 px)                             │
│   • derived title (one place, one source of truth)         │
│   • status chip (active/idle/ended)                        │
│   • cwd · git branch (meta line)                           │
├────────────────────────────────────────────────────────────┤
│ MainAgentStrip (~48 px, compact — NO prompt body)          │
│   • "MAIN AGENT" label · status chip · counters (spans /   │
│     files / tokens / duration) · last-action breadcrumb    │
├────────────────────────────────────────────────────────────┤
│ SubAgentRollup (sticky filter bar, ~40 px)                 │
│   • "SUB-AGENTS" label · pills with counts · total         │
│   • new "All" pill (default-active) on left                │
├────────────────────────────────────────────────────────────┤
│ SubAgentCardList (the hero — fills remaining height)       │
│   • all subagents visible by default                       │
│   • virtualized at >8                                      │
├────────────────────────────────────────────────────────────┤
│ FilesTouchedPanel (collapsed-by-default in this redesign,  │
│   keyboard `f` still focuses)                              │
├────────────────────────────────────────────────────────────┤
│ ActivityMiniStrip (existing)                               │
└────────────────────────────────────────────────────────────┘
```

### B1 — Single source of truth for the prompt

- **Header keeps the title.** `SessionHeader` is the canonical place the
  prompt text is rendered as a title (truncated to 80 chars by
  `deriveTitle`).
- **MainAgentStrip drops the prompt body.** Replace the current 56-px
  `main-agent-intent` row with a single ~24-px row of metadata:
  `<spans count> spans · <files count> files · <tokens> tokens · started <relative time>`,
  followed by a one-line breadcrumb of the last action
  (e.g. `last: Bash → npm test (12s ago)` or `last: Task → research-agent`).
- **Tooltip parity preserved.** Hovering the header title still shows the
  full untruncated prompt + title source (existing `title` attr).

### B2 — Filter default that never strands the user

New filter rules for `<SubAgentRollup>` + the store:

1. **Default filter is "All"** (not `null`-with-no-affordance — a real
   "All" pill, default-active, sits leftmost in the rollup).
2. When the user clicks a bucket pill, the filter sticks for that session
   detail view (same as today).
3. **Auto-recovery**: if the active filter's bucket count drops to 0
   *and* total > 0, the rollup renders a one-line inline notice under the
   pills: `"No sub-agents are <bucket> right now. Showing all."` with a
   pill-style "Show all" button. Filter is auto-cleared after the notice
   is shown (or the user clicks the button — both paths converge).
4. **Cold-start safety**: on entering a new session detail, the filter
   resets to "All" (do not carry the previous session's filter across
   selections). This kills the "I clicked stuck once, now every session
   opens filtered to stuck" failure mode.

### B3 — Subagent list as the hero

- The `<SubAgentCardList>` body must be visible above the fold for any
  session with ≥1 subagent. Concretely: the cumulative height of
  `SessionHeader (56) + MainAgentStrip (48) + SubAgentRollup (40)` =
  **144 px** of chrome above the first card, vs today's ~210 px (header
  +duplicated prompt strip +rollup).
- Empty-state copy when `total === 0`:
  > "This session has no sub-agents yet. When the main agent dispatches a
  >  Task, it will appear here."
- Empty-state copy when `total > 0` but a filter resolves to 0 (only
  reachable transiently, see B2.3): same auto-recovery flow as B2.

---

## Acceptance Criteria

QA must verify each on a real Tauri-shell launch with the user-supplied
session (prompt + 9 subagents). Playwright fixtures supplementary only
(memory: `feedback_real_app_launch_qa`).

### Header / strip

- [ ] **AC1** — In a single-prompt session, the prompt text appears
  exactly once in the detail pane (verified by counting DOM
  occurrences of the prompt string in `[data-testid="agent-detail"]`).
- [ ] **AC2** — `<MainAgentStrip>` renders no element with the full
  prompt text in its body. The strip's body is the metadata line
  (counters + last-action breadcrumb).
- [ ] **AC3** — `<SessionHeader>` continues to render the derived title
  via `deriveTitle` with the existing 3-source priority (user-message
  / cwd / id) and tooltip.
- [ ] **AC4** — Hover-tooltip on the header title shows the full
  untruncated prompt (existing behavior preserved).

### Filter / rollup

- [ ] **AC5** — A new "All" pill is rendered as the leftmost item in
  `<SubAgentRollup>`, with `data-testid="rollup-all"` and an aria-pressed
  state matching `subAgentStatusFilter === null`.
- [ ] **AC6** — On first mount of a session detail (cold start, no
  prior filter for this session), the "All" pill is visually selected
  and `subAgentStatusFilter === null`.
- [ ] **AC7** — Selecting a session from the sidebar always resets
  `subAgentStatusFilter` to `null` (no filter carry-over across sessions).
- [ ] **AC8** — When the active non-null filter resolves to 0 cards
  *and* `subAgents.length > 0`, the rollup renders the inline
  recovery notice (`data-testid="rollup-empty-recovery"`) with a
  "Show all" button that resets the filter to `null`.
- [ ] **AC9** — In the user's reference session (9 subagents currently
  bucketed `stuck`, 0 in every other bucket), the page on first mount
  shows all 9 cards in the list (filter = "All").

### Subagent list / hero

- [ ] **AC10** — When `subAgents.length > 0` and the filter is "All",
  `<SubAgentCardList>` renders ≥1 card visible without scrolling at
  the project's reference viewport (1440×900, pane width 760 px). QA
  measures DOM offsetTop of the first card vs viewport bottom.
- [ ] **AC11** — Empty-state copy for `total === 0` matches B3 verbatim.
- [ ] **AC12** — Existing keyboard cascade (`Esc` clears filter →
  selection → sidebar; `f` focuses files panel) continues to work.
  After auto-recovery in AC8, `Esc` falls through filter to selection
  on the next press.

### Regression guards

- [ ] **AC13** — `tests/sessionDetail.deriveTitle.test.ts` still passes
  (header title source unchanged).
- [ ] **AC14** — Existing virtualization threshold (`>8` cards) and
  estimated card height (156 px) unchanged.

---

## Out of Scope

Explicitly **not** in this feature — to prevent scope creep. Each item
captured as a roadmap or open-question follow-up.

- ❌ **Fixing the "stuck" misclassification.** The state-classifier bug
  in `deriveSubAgentStatus.ts` (treating absence of a parent-side
  `subagent_return` as "stuck" when the child is actually done) is real
  but separable. Tracked as `OPEN-QUESTIONS.md → Q-DEV-STUCK-CLASSIFIER`.
  This spec is correct *regardless* of how we fix the classifier —
  even with perfect statuses, default-filter UX still needs to be "All".
- ❌ **Topology-card layout** (the 10× version: replace the
  strip-+-list stack with a true tree/radial visualization that mirrors
  the Overview Island pattern). Captured as
  `roadmap-add: replay-detail-topology-card` follow-up.
- ❌ **Live status pulses / animation** on subagent cards beyond what
  exists today.
- ❌ **Renaming or restructuring `SubAgentCard`** — the card itself is
  fine; only its container behavior changes.
- ❌ **Changing `FilesTouchedPanel` or `ActivityMiniStrip`** beyond the
  vertical reflow forced by the strip shrinking.

---

## Edge Cases

- **0 subagents**: empty-state per AC11. Rollup shows only the "All"
  pill (and any non-zero idle micro-chip — already conditional). No
  `0 active · 0 done · …` noise.
- **All subagents in one bucket** (the user's case: 9 stuck): rollup
  shows accurate counts (`0 · 0 · 0 · 9`); filter "All" shows them all.
  Clicking the "stuck" pill filters; clicking "active" triggers AC8
  recovery flow.
- **Very long prompt** (>1000 chars): header truncates at 80 +
  ellipsis (existing); tooltip shows full; main-agent strip never
  renders the body (so length irrelevant there).
- **Whitespace-only prompt**: existing fallback chain
  (deriveTitle → cwd basename → id) covers the header. Strip's
  metadata line still renders (counters always defined).
- **Subagent count changes mid-view** (new dispatch arrives): rollup
  re-derives counts; if user is filtered to a now-empty bucket, AC8
  recovery fires.
- **User selects a different session while filtered**: AC7 resets the
  filter. No carry-over.

---

## Open Questions

(Captured in `OPEN-QUESTIONS.md` — Designer / Dev to answer.)

- **Q-DESIGN-1**: counter set in MainAgentStrip — is `spans · files ·
  tokens · started` the right four, or do we want `messages · tools ·
  files · duration`? Defer to Designer; spec is shape, not exact tokens.
- **Q-DESIGN-2**: visual treatment of the "All" pill — same chip style as
  bucket pills with neutral color, or a subtler text-only treatment to
  signal "no filter"?
- **Q-DEV-STUCK-CLASSIFIER**: separate ticket — when does a Task subagent's
  completion event reach the parent's span stream? If never, do we infer
  "done" from the child session existing + its own terminal span? Owner:
  Dev, after this redesign ships.
- **Q-DEV-RESET-FILTER**: where to place the cold-start reset for
  `subAgentStatusFilter` — in the store's `setSelectedSessionId`
  reducer, or in `<AgentDetail>`'s mount effect? Spec defers to Dev;
  acceptance is observable behavior (AC7), not implementation locus.

---

## Priority

**P0** — ships next, blocks Designer/Dev pipeline immediately.

Reasoning:
1. The page is the primary surface for the Replay tab (one of the app's
   three modes per `ROADMAP.md`). It's currently broken on the most
   common session shape.
2. Fix is small: one component shrinks (drop a row), one component
   gains a pill + a recovery notice, one store reducer resets a value
   on session-switch. Estimated ≤1 day of Dev with TDD.
3. The 10× topology-card vision is captured separately so this fix
   isn't held hostage to a bigger redesign.
