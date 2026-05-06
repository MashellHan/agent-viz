# replay-page-refactor-v2 — 00-spec

> Owner: PM. Generated 2026-05-06. Iteration on top of the `replay-detail-redesign`
> feature (currently in reviewer phase per its `PIPELINE-STATE.json`). This spec
> treats `replay-detail-redesign` 00-spec.md as the **as-built baseline** and
> only deltas the two pieces called out by user dogfood feedback.
>
> Source: user dogfood screenshot 2026-05-06. Visible failure modes documented
> in §Problem below. No new IPC, no new spans — visual + role-roster refactor.

---

## Page mission (one paragraph, restated)

The Replay-tab session-detail page is the **real-time situational-awareness
console** for the agent team. Its single job: in under two seconds of glance,
the user must know (a) **what the main agent is currently doing**, in concrete
human-readable terms (tool, target, age), and (b) **which roles in the agent
team are active right now** vs. idle, against the canonical roster. Everything
else on the page (counters, files-touched, activity strip, sub-agent cards) is
secondary and exists to support drill-down once the user has the at-a-glance
answer.

---

## Problem

The `replay-detail-redesign` ship (current reviewer-phase HEAD) put us 80%
there: prompt-duplication is gone, the strip is slim, the rollup defaults to
"All". But on the user's live dogfood session two failures remain:

### Failure 1 — Current action is ellipsis-clipped

`<MainAgentStrip>` (`src/replay/MainAgentStrip.tsx`) renders both the counters
row (`N spans · N files · N tok · started <relTime>`) **and** the LAST-action
breadcrumb (`LAST [icon] BASH → bun run typecheck …`) on the same 48 px row.
At the project's reference pane width (≤ 760 px) and longer command strings
(`bun run typecheck && bun run test:visual` etc.), the `last-summary` span
gets truncated to one line by CSS `text-overflow: ellipsis`, so the user
literally cannot read what the agent is executing right now. The screenshot
showed `BASH → bun run typecheck …` cut to the right of the viewport.

This breaks the primary mission of the page (situational awareness): the
single most-important piece of information — **what is the agent doing this
second** — is the one being clipped.

### Failure 2 — Sub-agents area is dead space when nobody is running

`<SubAgentCardList>` empty-state today (`subAgents.length === 0`) is a static
placeholder reading `"No sub-agents yet — when the main agent dispatches a
Task, it will appear here."` That copy is correct for a one-shot session but
**actively misleading for the harness use-case**: the harness has a fixed,
known roster of 5 roles (`pm`, `designer`, `dev`, `qa`, `reviewer`) defined
at `.claude/agents/*.md`. Most of the day at least one of them is running.
When none are, the user wants to *see the roster* (so the page communicates
"the team exists, it's just idle right now") rather than a generic empty
state. When one fires up, that role's card should light up — no scroll, no
filter click, no remount blink.

The Replay page currently makes no use of the canonical roster file even
though it's on disk. Result: the bottom 60% of the page is an empty rectangle
instead of a status board.

### Cost of not solving

- The page can claim "real-time situational awareness" only when the agent
  is mid-flight on a short command and ≥1 sub-agent is active. That's a
  minority of sessions. The other 80% of sessions present poorly.
- The user has to reconstruct "who is doing what" from the sidebar list
  (which orders by recency, not role) plus opening individual session
  details — exactly the workflow the Replay tab was supposed to replace.
- We ship a Tauri-native cockpit whose centerpiece (live work) is the
  thing being truncated. That's an embarrassment fix.

---

## User & Use Case

**Persona**: the harness operator (this user). Has 5 subagent roles defined
in `.claude/agents/`. Runs `/feature` end-to-end pipelines autonomously and
checks Replay periodically to monitor progress. Often the main agent is
mid-tool-call (Bash, Edit, Read) and the user wants to know **what file or
command** without context-switching.

**Scenario A — main-agent mid-Bash (the screenshot case)**:
1. `/feature replay-page-refactor-v2` is running.
2. Lead is mid-pipeline; Dev subagent is currently executing
   `bun run typecheck && bun run test:visual`.
3. User flips to Replay → sees the main session.
4. **Today**: `MAIN AGENT · ACTIVE · 1117 spans · 0 files · 65m tok ·
   started 1h ago · LAST 🔧 BASH → bun run typeche…` (clipped right of the
   viewport). User can't tell typecheck from test from build.
5. **After**: above the counters row sits a dedicated 2–3 line tinted block
   that reads `BASH · bun run typecheck && bun run test:visual · 12s ago` in
   readable type, full text wrapped, no ellipsis.

**Scenario B — between subagent dispatches**:
1. PM subagent has just returned; Designer hasn't started yet (1–2 second gap).
2. User glances at Replay.
3. **Today**: bottom of page reads "No sub-agents yet" — implying the harness
   doesn't have subagents at all.
4. **After**: 5 role cards (pm / designer / dev / qa / reviewer) are always
   visible. PM is in `recently-finished` cool-down (subtle highlight); the
   other four are in `idle` placeholder state. Within 1–2 seconds Designer
   transitions to `active` and lights up.

---

## Proposed Behavior

### Information hierarchy (top → bottom of detail pane, deltas marked **NEW**)

```
┌────────────────────────────────────────────────────────────┐
│ SessionHeader (sticky, ~56 px)            [unchanged]      │
├────────────────────────────────────────────────────────────┤
│ MainAgentStrip — top metadata row (~48 px) [SHRUNK]        │
│   • MAIN AGENT label · status badge · counters             │
│   (LAST breadcrumb REMOVED from this row)                  │
├────────────────────────────────────────────────────────────┤
│ **NEW** CurrentActionBlock (~64–96 px, tinted)             │
│   • dedicated 2–3 line panel with the live action          │
├────────────────────────────────────────────────────────────┤
│ SubAgentRollup (sticky filter bar, ~40 px) [unchanged]     │
├────────────────────────────────────────────────────────────┤
│ **CHANGED** SubAgentRosterStrip + SubAgentCardList         │
│   • always-visible roster of 5 role cards on top            │
│   • dynamic subagent cards (Task instances) below           │
├────────────────────────────────────────────────────────────┤
│ FilesTouchedPanel · ActivityMiniStrip       [unchanged]    │
└────────────────────────────────────────────────────────────┘
```

### B1 — `CurrentActionBlock` (req 1)

A new presentational component, `src/replay/CurrentActionBlock.tsx`, owned by
Designer for the visual spec and Dev for the implementation. Sits **between**
`<MainAgentStrip>` and `<SubAgentRollup>`.

**Source of truth**: the existing `deriveLastAction(spans)` selector
(`src/replay/selectors/deriveLastAction.ts`). The component MUST reuse it —
do not introduce a parallel selector. Returns `{ kind, kindLabel, summary,
timestamp } | null`.

**Composition** (when `last !== null`):

```
[KindIcon]  KIND  ·  <summary, wrapped to 2–3 lines>
                                                       <relTime>
```

- `KIND` is the existing `kindLabel` (`BASH`, `EDIT`, `READ`, `TASK`, etc.),
  colored with the project's existing `KIND_META[kind].color`.
- `summary` is the *full untruncated* string from `deriveLastAction`. It MUST
  wrap up to 3 lines with CSS `-webkit-line-clamp: 3` (or equivalent
  `display: -webkit-box`). Lines beyond 3 are clamped with an ellipsis
  applied to the *last visible line*, not the whole string. Tooltip on
  hover shows the full string when clamped (reuse the existing tooltip
  pattern from `<LastActionBody>`).
- `relTime` (from `src/replay/selectors/relTime.ts`) renders bottom-right,
  small, secondary color.

**Sizing**:
- min height: **64 px** (one line of summary + label + relTime — ensures
  the panel is visible above the fold even when summary is short).
- max height: **96 px** (3 lines of summary at 16/20 line-height + chrome).
- horizontal: spans the same content width as the strip above (no margin
  collapse).

**Tinting / background**:
- Background uses a **kind-aware soft tint** layered on `--bg-panel`. The
  exact token is Designer's call (suggest `color-mix(in srgb,
  var(--kind-color) 8%, var(--bg-panel))` so each tool kind gets a subtle
  family color — Bash green-ish, Edit blue-ish, Read neutral, Task amber).
  This makes the block visually distinct from the strip above and the
  rollup below without introducing a new hard color.
- 1 px hairline border on top and bottom, `var(--border-hairline)`.
- Border-left accent of 3 px in the full kind color (echoes the kind dot
  pattern used elsewhere in DESIGN-SYSTEM.md — Designer to confirm).

**Empty state** (`last === null`, e.g. session just opened, no spans yet):
- Block still renders at the **min height (64 px)** to prevent layout
  thrash when the first action arrives.
- Body shows secondary-color italic copy:
  `"Waiting for the agent's first action…"`
- Tint is neutral (`var(--bg-panel-elevated)` — no kind-color since none
  exists).

**Dead-state** (session ended, last action is the final span):
- Same composition as live, but the relTime continues to count up
  (`12m ago`). No special "ended" treatment in the block itself — the
  status badge in the strip already conveys ended state.

**MUST NOT**:
- Duplicate the LAST breadcrumb in `<MainAgentStrip>`. The strip's
  `<LastActionBody>` row is REMOVED in this iteration; the block is the
  only place LAST renders.
- Show a different action than `deriveLastAction(spans)` returns. One
  source of truth.

### B2 — `SubAgentRosterStrip` (req 2)

A new component, `src/replay/SubAgentRosterStrip.tsx`, sits **above**
`<SubAgentCardList>` and **below** `<SubAgentRollup>`. The existing
`<SubAgentCardList>` continues to render dynamic Task-spawned subagents
(unchanged — still virtualized at >8, still filterable).

**Source of the role list**:
- **At app startup**, read `.claude/agents/*.md` filenames (or, more
  robustly, parse the YAML frontmatter `name:` field of each file). Cache
  in memory; do not re-read per render.
- Implementation locus is Dev's call (Tauri command vs. build-time const
  vs. runtime fs read on the renderer side). Spec defers to Dev; the
  observable behavior is: 5 cards render with names matching the 5 files
  currently on disk. If a 6th agent file is added later, it must appear
  without code changes (Q-DEV-1 in OPEN-QUESTIONS).
- **Hard fallback**: if the read fails, hardcode the canonical list
  `['pm', 'designer', 'dev', 'qa', 'reviewer']`. Better to ship a static
  roster than an empty roster.

**Card composition** (per role):
- Compact card, ~88 px tall, ~140 px wide, horizontally laid out as a
  flex row that wraps on narrow panes (5 cards fit one row at 760 px
  pane width: 5 × 140 + 4 × 12 gap = 748 px — Designer to verify).
- Top: role name (uppercase micro-label: `PM`, `DESIGNER`, etc.) +
  state dot.
- Body (state-dependent — see §States below).
- Bottom: relative time (`12s ago`, `idle 4m`, or em-dash for never).

**States** (each role card is in exactly one):

| State | Trigger | Visual | Body content |
|---|---|---|---|
| `idle` | Role has no current or recent activity in this session | Neutral border, dim role name, hollow state dot | em-dash (`—`) or `"idle"` if a prior run exists in this session |
| `active` | Role has ≥1 currently-running subagent span (no `subagent_return` yet) | **Strong accent** border (left 3 px in role color), filled state dot, role name in primary color, optional pulse animation (Designer call) | one-line summary of the role's *current action*: same `kind → summary` shape as `CurrentActionBlock` but compressed to one line |
| `recently-finished` | Role's most recent subagent span returned within the last **30 s** | Soft tint, fading from accent to neutral over 30 s (CSS transition acceptable) | `"finished <relTime>"` + last action kind icon |
| `error` / `blocked` | Role's most recent subagent span ended with `status: 'failed'` or `'blocked'` | Red/amber border, filled red/amber dot, role name in error color | `"failed: <error summary>"` truncated to one line, full in tooltip |

**State derivation**:
- New selector `src/replay/selectors/deriveRoleStatus.ts` (Dev to implement,
  Designer to spec the input/output shape). Inputs: the canonical role list
  + the existing `subAgents: SubAgentDerived[]` array (already derived in the
  store) + `now`. Output: `Map<roleName, { state, lastTs, currentAction? }>`.
- Mapping subagents → roles uses the subagent's name field (e.g. a
  `Task → pm-research-skip` subagent maps to role `pm`). Dev to grep the
  parser for the exact field; spec is shape, not field name. **Fallback**:
  if a subagent's role can't be inferred, it does NOT light up any role
  card (it still shows in `<SubAgentCardList>` below as today).

**Multiple subagents per role**:
- If a role has >1 active subagents (e.g. two Dev instances in parallel),
  the role card shows the **most recent** action plus a small badge
  `×N` next to the role name. Tooltip lists all N current actions.

**Cold-start (no subagents ever in this session)**:
- All 5 cards render in `idle` state. This is the new "hero" empty state
  for sub-agents — replaces the current "No sub-agents yet" copy.

**Coexistence with `<SubAgentCardList>`**:
- Roster strip shows the **fixed 5 roles** (status board).
- Card list below shows **per-instance dynamic Task subagents** (history /
  drilldown). Both are visible simultaneously; they are not redundant —
  one is the "team status" and one is the "task instances".
- The `<SubAgentRollup>` filter (active / done / failed / stuck) continues
  to scope the **card list only**, not the roster strip. The roster strip
  is always all-roles, always visible.

### B3 — Removal of LAST breadcrumb from MainAgentStrip

To prevent duplication with `CurrentActionBlock`:
- `<MainAgentStrip>` row 1 reduces to: label + status badge + counters
  only. The `last-action` `<div>` and `<LastActionBody>` subcomponent are
  removed from this file.
- `deriveLastAction` selector itself stays (now consumed by
  `<CurrentActionBlock>`).
- Strip height drops from 48 px to ~36 px (Designer to confirm exact).

### B4 — Vertical-budget impact

Approximate above-the-fold chrome before card list:

|  | Today (post replay-detail-redesign) | Proposed |
|---|---|---|
| SessionHeader | 56 | 56 |
| MainAgentStrip | 48 | 36 |
| **CurrentActionBlock** | — | 64 (min) – 96 (max) |
| SubAgentRollup | 40 | 40 |
| **SubAgentRosterStrip** | — | 96 |
| **Total** | **144** | **292 (min) – 324 (max)** |

This is intentional — the page now answers "what is happening" above the
fold even on a 900-px-tall window. The dynamic `<SubAgentCardList>` below
is reachable by scroll; per AC10 of `replay-detail-redesign`, the *first*
dynamic card should still be visible above the fold at the reference
viewport (1440×900). Designer to verify in mockup; if the budget breaks
AC10, shrink `SubAgentRosterStrip` to 72 px (single-row dense variant)
before sacrificing `CurrentActionBlock` height.

---

## What we're keeping vs. changing from `replay-detail-redesign`

| `replay-detail-redesign` decision | Status in this spec |
|---|---|
| `SessionHeader` is the canonical place the prompt renders | **Keep** — unchanged |
| `MainAgentStrip` drops duplicated prompt body | **Keep** — and additionally drop the LAST breadcrumb |
| `MainAgentStrip` shows counters (spans · files · tok · started) | **Keep** |
| `MainAgentStrip` shows LAST action inline | **Change** — moved to dedicated `CurrentActionBlock` |
| `SubAgentRollup` has default-active "All" pill | **Keep** — unchanged |
| `RollupRecoveryNotice` (200 ms auto-reset on stranded filter) | **Keep** — unchanged |
| Per-session filter reset on `setSelectedSessionId` | **Keep** — unchanged |
| `<SubAgentCardList>` empty-state copy `"No sub-agents yet…"` | **Change** — empty state for *dynamic* card list still applies, but the **roster strip above is always populated** so the user no longer sees a wholly empty area |
| `deriveLastAction`, `deriveMainAgentCounters`, `relTime` selectors | **Keep** — reused by `CurrentActionBlock` |
| Virtualization threshold (>8) and card height (156 px) | **Keep** |

No other components, selectors, IPC channels, or store reducers change
beyond what's listed above. **No backend / Tauri-side changes** unless the
Dev investigation in Q-DEV-1 (reading `.claude/agents/*.md` from the
renderer) requires a small Tauri command — and even then it's a one-shot
read on app startup, not a streaming channel.

---

## Acceptance Criteria

QA verifies on a real Tauri-shell launch with a live `/feature` pipeline
running (memory: `feedback_real_app_launch_qa`). Playwright fixtures
supplementary only. Capture screenshots in scenarios A and B above.

### CurrentActionBlock

- [ ] **AC1** — `<CurrentActionBlock>` renders between `<MainAgentStrip>`
  and `<SubAgentRollup>`, with `data-testid="current-action-block"`.
- [ ] **AC2** — When `deriveLastAction(spans)` returns non-null, the block's
  body shows the full `summary` string. For a 120-char summary at the
  reference 760 px pane width, the text wraps to ≥2 visible lines with no
  mid-string ellipsis (verify by querying DOM `textContent` includes the
  full source string).
- [ ] **AC3** — When the summary exceeds 3 lines worth at 760 px, the block
  clamps at exactly 3 lines and the *last* visible line ends with `…`. Full
  string is in the `title` attribute for hover tooltip.
- [ ] **AC4** — Block height at the reference pane width is in [64 px, 96 px].
  Verify with DOM `getBoundingClientRect`.
- [ ] **AC5** — Background tint is the kind-derived soft tint. Verify
  `getComputedStyle(...).backgroundColor` is non-transparent and differs
  from the strip's background. Border-left is 3 px in `KIND_META[kind].color`.
- [ ] **AC6** — Empty state (no spans yet) renders at min-height 64 px with
  italic body `"Waiting for the agent's first action…"`. Tint is neutral.
- [ ] **AC7** — `<MainAgentStrip>` no longer renders the LAST breadcrumb.
  Specifically: no descendant element with `data-testid="main-agent-last-action"`
  exists in the strip (the testid moves to `current-action-block` or is
  retired).
- [ ] **AC8** — `relTime` in the block updates as time advances (verify by
  ticking `now` prop in a fixture; existing relTime selector behavior).

### SubAgentRosterStrip

- [ ] **AC9** — `<SubAgentRosterStrip>` renders 5 cards on first mount of any
  session, in the canonical order `pm · designer · dev · qa · reviewer`,
  matching the files in `.claude/agents/*.md`. Verify by querying
  `[data-testid="role-card"]` and reading their `data-role` attributes.
- [ ] **AC10** — Each role card has a `data-state` attribute in the set
  `{idle, active, recently-finished, error}`.
- [ ] **AC11** — On a session with **zero** subagents ever, all 5 role cards
  render with `data-state="idle"`. The "No sub-agents yet" copy is **not**
  the dominant element (it may still appear in the dynamic card list area
  below, but the roster strip is the visible status board above it).
- [ ] **AC12** — When a subagent for a role becomes active in real time,
  that role's card transitions to `data-state="active"` within ≤500 ms of
  the span's `start_ts` arriving via the rollup-derived state. The other 4
  cards remain `idle`.
- [ ] **AC13** — When a role's subagent finishes, the card transitions to
  `recently-finished` for 30 seconds, then to `idle`. Verify by ticking
  `now` past 30 s in a fixture.
- [ ] **AC14** — When a role has multiple concurrent active subagents (≥2),
  the card shows a `×N` badge next to the role name and a tooltip listing
  all N current actions.
- [ ] **AC15** — When `.claude/agents/` read fails or returns < 5 entries,
  the strip falls back to the hardcoded canonical list `pm, designer, dev,
  qa, reviewer`. Verify by simulating read failure (Dev's choice of seam).

### Coexistence

- [ ] **AC16** — `<SubAgentCardList>` continues to render dynamic Task
  subagents below the roster strip. Filter pills in `<SubAgentRollup>`
  continue to scope only the card list, never the roster strip.
- [ ] **AC17** — At reference viewport 1440×900, both the
  `<CurrentActionBlock>` AND at least the *first* role card in
  `<SubAgentRosterStrip>` are visible above the fold without scroll.
- [ ] **AC18** — All `replay-detail-redesign` ACs (AC1–AC14 in that spec)
  continue to pass — this is a delta, not a regression.

---

## Out of Scope

- ❌ **New IPC channel** for live agent role updates. The roster derives
  state from the same `subAgents` array the rollup already reads. If the
  user later wants a separate "is the harness currently running anything"
  signal independent of session spans, that's a separate feature.
- ❌ **Editing agent role definitions from the UI**. The roster is read-only.
- ❌ **A 6th role for `lead`** (the orchestrator itself). Lead lives in the
  parent session; the roster strip shows *subagent* roles. Adding a Lead
  card is a separate UX question (Q-DESIGN-3).
- ❌ **Retiring `<SubAgentCardList>`**. The dynamic per-instance card list
  stays. Roster strip is additive, not a replacement.
- ❌ **Animated pulse / breathing on active cards** beyond a static accent.
  Designer may opt-in to a single subtle animation but it's not required
  for AC pass.
- ❌ **Per-role drilldown panel** (clicking a role card to expand its
  history). Roster cards may be clickable in a follow-up; iter-1 ships
  read-only cards that are not interactive (no hover-pop, no click handler).
- ❌ **Backend changes** to span emission, parser, or store schema. Selector
  layer only.
- ❌ **Reordering, hiding, or grouping** roles. Canonical list, canonical
  order, always all 5 visible.

---

## Edge Cases

- **Subagent name doesn't match any role file** (e.g. `Task → ad-hoc-helper`):
  the dynamic subagent appears in `<SubAgentCardList>` as today; no role
  card lights up. Counts as graceful degradation.
- **Two roles share a similar name** (e.g. user adds `dev2.md`): the strip
  reads all `*.md` files in the dir, so both `dev` and `dev2` get cards.
  Sort order is filename-alphabetical for any non-canonical entries.
- **`.claude/agents/` directory is missing entirely** (e.g. a brand-new
  agent-viz install before the harness is set up): hardcoded fallback
  per AC15.
- **Very long action summary** (e.g. multi-line bash heredoc, 800+ chars):
  `CurrentActionBlock` clamps at 3 lines per AC3; full text in tooltip.
- **Action summary with newlines** (`"\n"` in the string): treat newlines
  as soft wraps; still respect the 3-line clamp. Designer to confirm
  whether to render literal `\n` glyphs or actual line breaks (suggest
  actual line breaks via `white-space: pre-wrap` so heredocs read naturally).
- **Session with only one historical span and no current activity** (e.g.
  ended session): block shows the *final* action with relTime counting up
  ("4m ago"). No special "ended" treatment — status badge in strip handles
  it. Roster cards are all `idle` (or `recently-finished` if within 30 s
  of session end — a nice touch but not required).
- **Pane width < 560 px** (resized small): roster strip wraps roles to 2
  rows. `CurrentActionBlock` keeps its 3-line clamp but clamp triggers
  earlier (fewer chars per line). Both still render, no horizontal scroll.

---

## Open Questions

(Captured in `OPEN-QUESTIONS.md` — Designer / Dev to answer; do not block
on these.)

- **Q-DESIGN-1**: exact tint formula for `CurrentActionBlock` — is
  `color-mix(8% kind-color, panel)` enough contrast against the strip
  above, or do we need 12%? Designer's call after mockup.
- **Q-DESIGN-2**: should `recently-finished` cards visually fade over the
  30 s window (CSS transition) or step-snap from `recently-finished` →
  `idle` at the 30 s boundary? Default to fade unless it's expensive to test.
- **Q-DESIGN-3**: do we add a Lead card to the roster strip? Pro: completes
  the team picture. Con: Lead lives in the parent session, not subagent
  sessions, so its state is harder to derive consistently. Default: no
  Lead card in iter-1; revisit after dogfood.
- **Q-DEV-1**: `.claude/agents/*.md` read mechanism — Tauri command
  invoked at app startup, build-time bundled JSON, or renderer-side `fs`
  via Tauri allowlist? Dev's call. Acceptance is observable (AC9, AC15).
- **Q-DEV-2**: subagent-name → role mapping. Is the role inferable from
  the subagent's `Task → <name>` string by prefix match (`pm-*` → pm),
  by exact match against role names, or by a metadata field on the span?
  Dev to grep parser; spec is shape.
- **Q-DEV-3**: where does the 30-second `recently-finished` timer live —
  in the selector (recompute on each `now` tick) or in the component
  (local `setTimeout`)? Selector is preferred (pure, deterministic, no
  imperative cleanup). Dev's call.

---

## Priority

**P0** — directly addresses live user dogfood feedback on the page that is
the Replay tab's hero. Blocks Designer/Dev pipeline immediately.

Reasoning:
1. Coexists with the `replay-detail-redesign` ship currently in reviewer
   phase. We can land that as-is and stack this on top — no rebase pain.
2. Scope is intentionally tight: one new presentational block, one new
   roster strip, one selector for role status, one minor delete in
   `MainAgentStrip`. Estimated ≤1 day of Dev with TDD.
3. The two failure modes are concrete and screenshot-evidenced. No
   uncertainty about whether the user wants this — they asked for it
   verbatim.
