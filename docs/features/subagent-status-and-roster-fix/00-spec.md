# subagent-status-and-roster-fix

**Status**: DRAFT (PM, iteration 1) · **Priority**: P0 hotfix · **Target version**: v0.4.10
**Stacks on**: `replay-content-density`, `replay-two-tier-layout`, `main-agent-panel-clickable`
**Subsumes**: Later `replay-subagent-status-classifier-fix` (same Bug 1 root cause; broader scope)

---

## Problem

Real dogfood on 2026-05-07 (screenshot-grounded) exposed two bugs that
neutralize the freshly-shipped Replay SUB-AGENTS tier:

### Bug 1 — All sub-agents stuck in `stuck` status forever

Filter pills read e.g. `0 done · 21 stuck`; per-card body reads `NO ACTIVITY 23h`
even for cleanly-completed dispatches.

**Root cause** (verbatim from triage):
- `src-tauri/src/parser.rs:405-422` correctly emits `subagent_dispatch` for
  `Agent` / `Task` tool calls but **never parses `tool_result` entries into
  `subagent_return` actions**.
- `src/replay/selectors/deriveSubAgentStatus.ts:28-35` looks for
  `sp.action.kind === 'subagent_return'` to decide done/failed; finding none,
  the file falls through to the `(now − lastTs > 60_000ms) → 'stuck'`
  heuristic at line 40.
- The `subagent_return` shape is **already defined** in
  `docs/features/session-foundation/00-spec.md` (lines 139–140) — Rust simply
  never implemented the decoder.

### Bug 2 — Roster cards (PM/DESIGNER/DEV/QA/REVIEWER) all empty; everything dumped in `OTHER ×9+`

Every dispatched sub-agent collapses into a single `OTHER ×9+` bucket labeled
`SUBAGENT → subagent`. The 5 canonical role cards render as 5 dashes.

**Root cause** (verbatim — note this is NOT a field-extraction bug):
- `parser.rs:411-416` reads `subagent_type` correctly and the real JSONL
  contains literal `pm`/`designer`/`dev`/`qa`/`reviewer`. The actual cause
  is that `parser.rs:410` hardcodes `child_session_id: None` (the inline
  comment admits "Cross-link is a v0.3 Replay feature").
- Child sessions live on disk at `<parent-sid>/subagents/agent-*.jsonl` with
  companion `agent-*.meta.json` containing `agentType` — but the dispatch ↔
  child join is never made. Result: sub-agent records arrive in the UI with
  empty `agentType`, fall back to literal `"subagent"`
  (`SubAgentRosterStrip.tsx:73`), and the bucketer
  (`deriveRoleStatus.ts:114-126`) routes every dispatch to OTHER.

### Why this matters

The just-shipped `replay-two-tier-layout` (2026-05-06) made the SUB-AGENTS
tier the load-bearing surface for "what is my multi-agent harness doing right
now?". With both bugs live, that tier renders as: 5 inert canonical cards,
one bloated OTHER bucket, every chip mis-classified `stuck`. The user cannot
distinguish completed dispatches from genuinely-hung ones, cannot see which
role is currently working, and cannot click into a known-good role's card.

### Empirical verification (Lead pre-spec investigation — capture as evidence)

| Strategy | Sample | Hit rate |
|---|---|---|
| `tool_use_id ↔ tool_result.tool_use_id` join | 4 sessions, 135 dispatches | **134/135 = 99.3%** (1 unmatched = currently still running) |
| `tool_result.is_error: true` flags failure cleanly | same corpus | 100% of observed failures correctly tagged |
| `<sid>/subagents/agent-*.meta.json` exists w/ `agentType` | 4 sessions | **136/136 = 100%** |
| `parent.input.description == meta.description` join | 4 sessions | 100% |
| Parent prompt prefix == child first user message prefix | 4 sessions | 100% |

### Stability matrix (carry forward from triage — drives layered fix design)

| Data dependency | Source | Stability |
|---|---|---|
| `tool_use_id ↔ tool_result.tool_use_id` | Anthropic API public contract | 🟢 extremely stable |
| `tool_result.is_error` | Anthropic API public contract | 🟢 extremely stable |
| `Agent.input.subagent_type` | CC public tool schema | 🟢 stable |
| `<sid>/subagents/agent-*.meta.json.agentType` | CC internal disk layout, undocumented | 🟡 medium — already migrated once (sidechain → subagents/) |
| `parent.description == meta.description` join | Coincidental — harness writes same string twice | 🟠 weak |

---

## User & Use Case

**Persona**: agent-viz primary user (Lead-of-the-harness). Runs `/feature` and
watches the Replay tab to see PM → Designer → Dev → QA → Reviewer execute.

**Scenario in scope**:
> "I dispatch a feature. Within seconds the PM card flips from idle to
> active. When PM returns the card flips to recently-finished (and the chip
> bar at top reads `1 done · 0 failed · 0 stuck`). Designer activates next.
> If Dev's tool_result comes back with `is_error: true`, that card flips to
> `error` with the failure summary. The OTHER bucket appears only when a
> non-canonical agent (e.g. an ad-hoc `gstack-investigate` skill agent)
> dispatches, never as the catch-all sink."

---

## Proposed Behavior — layered fix

### Layer 1 — Parser emits `subagent_return` (Bug 1, zero-risk)

The Rust parser (`src-tauri/src/parser.rs`) gains a `tool_result → AgentAction::SubagentReturn`
branch. For every `tool_result` JSONL entry whose `tool_use_id` matches a
prior `Agent`/`Task` dispatch in the same session, emit:

```rust
AgentAction::SubagentReturn {
    parent_span_id: <span id of the matched dispatch>,
    ok: !tool_result.is_error,           // is_error=true ⇒ ok=false ⇒ failed
    result_preview: <first ~200 chars of tool_result.content>,
}
```

The frontend selector `deriveSubAgentStatus.ts` already consumes this shape
correctly — no TS code change needed for the happy path. The 60-s silence
heuristic stays in the file but is **demoted to last-resort tiebreaker**
(see AC4): it may only fire when (a) parent is live AND (b) no
`subagent_return` event exists for the dispatch.

### Layer 2 — Hook-driven dispatch join table (Bug 2 primary)

A new hook `.claude/hooks/persist-dispatch.sh` fires on `SubagentStop` and
appends a JSONL record we own to `.claude/agent-viz-state/dispatches.jsonl`:

```json
{"tool_use_id":"toolu_…","child_agent_id":"agent-01HX…","agentType":"dev","parentSessionId":"…","status":"ok","at":"2026-05-07T12:34:56Z"}
```

The Rust parser reads this file (or a Tauri command surfaces it) and uses
it as the **primary** join from a `subagent_dispatch` to `agentType` /
`child_session_id`. Schema is fully under our control → not subject to CC
internal layout drift.

### Layer 3 — Meta.json reverse-lookup fallback (Bug 2 fallback)

For historical sessions (predating Layer 2's hook), the parser scans
`<parent-sid>/subagents/agent-*.meta.json` and joins by `description` (and
prompt-prefix as second-tiebreaker). Reads are best-effort — missing files
or schema drift degrade to Layer 4 silently, never crash.

### Layer 4 — Dynamic canonical role list (polish)

`src/replay/selectors/roleRoster.ts` currently hardcodes the 5 canonical
roles (`pm`, `designer`, `dev`, `qa`, `reviewer`). Replace with a one-shot
read from the existing Tauri command `list_agent_roles`
(parses `.claude/agents/*.md`). Falls back to the hardcoded 5 if the
command is unavailable. Result: harnesses with extra roles (e.g.
`harness-doctor`, `obsidian-syncer`) get first-class cards instead of OTHER.

### Layer 5 — OTHER bucket (defensive ceiling)

A sub-agent whose `agentType` cannot be resolved by Layer 2, Layer 3, OR
matched against the dynamic roster STILL renders into OTHER (existing
behavior preserved). OTHER must continue to work — but in the happy path
on a healthy session it should be empty (AC15).

### Status taxonomy after the fix (visible in the chip bar)

| Status | When it fires |
|---|---|
| `done` | `subagent_return.ok === true` (from Layer 1 parser) |
| `failed` | `subagent_return.ok === false` |
| `active` | parent live, no return yet, last span ≤ 60 s ago |
| `stuck` | parent live, no return yet, last span > 60 s ago (last-resort tiebreaker only) |
| `idle` | parent not live, no return |

---

## Acceptance Criteria

### Bug 1 — `subagent_return` emission & status flips

- [ ] **AC1** — Parser emits an `AgentAction::SubagentReturn` span for every
      `tool_result` JSONL entry whose `tool_use_id` matches a prior `Agent`
      or `Task` dispatch in the same session. Verified on the 4-session
      empirical corpus: ≥99% emission rate (within 1 of the 99.3% observed
      join rate; the 1 expected miss = a still-running dispatch).
- [ ] **AC2** — `tool_result.is_error: true` ⇒ `SubagentReturn.ok = false`.
      `is_error: false` (or absent) ⇒ `ok = true`. Verified on a fixture
      session containing at least one of each.
- [ ] **AC3** — `deriveSubAgentStatus` returns `'done'` for any sub-agent
      whose span set contains a `subagent_return.ok === true`, and
      `'failed'` for `ok === false`. (Existing TS code; just no longer
      starved of input.)
- [ ] **AC4** — The 60-s silence heuristic only emits `'stuck'` when (a)
      parent is live AND (b) no `subagent_return` exists. On the empirical
      corpus the post-fix rate of `'stuck'` is < 1% of completed dispatches
      (vs. today's 100%).
- [ ] **AC5** — On a real Tauri-shell launch viewing a recent
      `/feature`-completed session, the SUB-AGENTS chip bar reads
      `≥1 done · 0 stuck` (vs. today's `0 done · 21 stuck`). Captured in
      a Tauri-window screenshot per QA convention.

### Bug 2 — Roster bucketing via layered join

- [ ] **AC6** — A new hook `.claude/hooks/persist-dispatch.sh` is wired
      into `.claude/settings.json` on the `SubagentStop` event. On every
      sub-agent completion, the hook appends one JSONL record to
      `.claude/agent-viz-state/dispatches.jsonl` with the schema shown in
      Layer 2. Hook failure logs but never blocks the harness.
- [ ] **AC7** — The parser reads `dispatches.jsonl` (or a thin Tauri
      command surfaces it) and uses it as the primary lookup for
      `(tool_use_id) → (agentType, child_session_id)`. Records with no
      hit fall through to AC8.
- [ ] **AC8** — When the hook table has no record for a dispatch (e.g.
      historical session), the parser falls back to scanning
      `<parent-sid>/subagents/agent-*.meta.json` and joining on
      `description` (primary) then prompt prefix (secondary). Hit rate
      ≥99% on the 4-session empirical corpus.
- [ ] **AC9** — When neither Layer 2 nor Layer 3 yields an `agentType`,
      the dispatch lands in OTHER (existing behavior; degrades gracefully,
      no crash).
- [ ] **AC10** — On the same Tauri-shell launch as AC5, each canonical
      role card (PM / DESIGNER / DEV / QA / REVIEWER) shows a non-empty
      body for at least one role that actually ran in the session
      (vs. today's 5 dashes). Captured in screenshot.
- [ ] **AC11** — `roleRoster.ts` consumes the existing `list_agent_roles`
      Tauri command at app startup; the hardcoded 5-role constant becomes
      a fallback only. Adding a new file `.claude/agents/harness-doctor.md`
      results in a 6th canonical card on next app launch (no code change).
- [ ] **AC12** — When all dispatches in a session have a successful Layer
      2 or Layer 3 join, the OTHER card is **not rendered** at all (the
      strip's existing "hide when empty" path still works).

### Regression guards (do not break already-shipped surface area)

- [ ] **AC13** — Existing OTHER bucket UI (label, ×N badge, tooltip
      enumerating bucketed `agentType`s) still works for legitimate
      non-canonical roles (e.g. an ad-hoc skill-driven dispatch); covered
      by unchanged unit tests in `tests/sessionDetail.SubAgentRollup.test.tsx`.
- [ ] **AC14** — `replay-content-density`'s "active drilling" — clicking
      a role card with exactly one live dispatch selects it in the
      Inspector — still works post-fix. Verified by unchanged
      `tests/e2e/replay-detail-redesign.spec.ts` passing.
- [ ] **AC15** — `main-agent-panel-clickable`'s Failed tab still groups
      `failed` AND `stuck` (the legacy heuristic catch-all is preserved
      so users don't lose visibility on dispatches that genuinely have no
      `tool_result`, e.g. crashed runs).
- [ ] **AC16** — A session that contains zero sub-agent dispatches
      renders 5 idle canonical cards and no OTHER card (unchanged).
- [ ] **AC17** — Parser unit tests in `tests/` pass without modification
      to existing assertions; new assertions cover the
      `tool_result → subagent_return` path with both `is_error: true`
      and `is_error: false` fixtures.

### Real-shipped-artifact evidence (per QA convention — primary)

- [ ] **AC18** — QA launches the actual Tauri shell against a live
      session containing a mix of (a) a still-running dispatch, (b) at
      least one completed `done` dispatch, (c) at least one `failed`
      dispatch. Real-window screenshot is the primary QA artifact;
      Playwright-with-mocks is supplementary.
- [ ] **AC19** — In the same Tauri shell, after a fix is applied, QA
      relaunches the app (per "re-run app after every fix" preference)
      and captures a follow-up screenshot showing the chip bar reading
      something like `3 done · 1 failed · 0 stuck`.
- [ ] **AC20** — At least one Tauri screenshot shows ≥3 distinct
      canonical role cards (e.g. PM, DEV, QA) in non-idle states,
      proving the roster bucketing works end-to-end.
- [ ] **AC21** — Hook installation is verified by running a fresh
      `/feature` after install, observing a new line in
      `.claude/agent-viz-state/dispatches.jsonl` per sub-agent, and
      confirming the new dispatch appears in the canonical bucket on
      next Replay view.

---

## Out of Scope

- **Refining the 60-s silence heuristic.** It stays in the codebase as a
  last-resort tiebreaker for the genuinely-no-`tool_result` case (crashed
  runs, network drops). Tuning the threshold or replacing it with a
  pluggable strategy is a future feature.
- **Backfill / migration of historical sessions.** Layer 3 (meta.json
  reverse-lookup) gives best-effort coverage but we do not promise 100%
  on archived sessions older than the schema migration that introduced
  `subagents/agent-*.meta.json`.
- **Cross-session aggregation** (e.g. "show me all my Designer dispatches
  this week"). Different feature surface; out of scope here.
- **Designer / Dev / QA / Reviewer persona definitions or behavior changes**.
  This fix touches only the parser, selectors, harness hook, and a small
  UI fallback constant. The agent personas themselves are untouched.
- **New Tauri IPC commands surfacing the dispatch table directly to the
  frontend** — Lead's preference is parser-side absorption (one new
  command at most; see Q-DEV-3).

---

## Open Questions

### Q-DESIGN

- **Q-DESIGN-1** — Status icon for `done` vs `failed`. Today the role
  card uses a coloured dot + textual state. Should `done` get a check
  glyph in the dot region, and `failed` get an X (or use the existing
  KIND_META `error` colour)? Designer to lock the visual against
  existing DESIGN-SYSTEM tokens — do not invent new colours.
- **Q-DESIGN-2** — How to visually distinguish "no return event yet"
  (legitimate active work) from "explicit failure" on a card whose
  parent is no longer live. Today both can land in the `error` bucket
  if the heuristic misfires. Designer should propose either (a) a
  fourth state visual ("unknown — possibly cancelled") or (b) accept
  that the heuristic now only fires when truly ambiguous and the
  visual cost is acceptable.
- **Q-DESIGN-3** — OTHER bucket presence when join fully succeeds.
  Layer 5's behavior is "hide when empty" — but the legacy `OTHER ×9+`
  card shipped 2 days ago is the user's primary screenshot of the bug.
  Designer should confirm that the post-fix happy state (no OTHER
  card visible) is a deliberate, recognisable improvement vs.
  confusing the user who was trained to look for it.

### Q-DEV

- **Q-DEV-1** — Where to mount the new hook reader. Options: (a) the
  parser reads `dispatches.jsonl` once at session-load time and merges
  into a session-local map (simple, sync), (b) a separate background
  task watches the file with `notify` and emits Tauri events
  (consistent with the existing `~/.claude/projects/` watcher).
  Lead leans (a) for first iteration; revisit if write latency becomes
  a UX issue.
- **Q-DEV-2** — Sync vs. async read of `dispatches.jsonl`. Reading on
  every span batch could spike I/O. Dev should propose a cache strategy
  (e.g. in-memory map keyed by `tool_use_id`, invalidated on file
  mtime change).
- **Q-DEV-3** — Whether to add a new Tauri command (e.g.
  `list_dispatches(session_id)`) or piggyback the existing parser pass.
  Piggyback is cheaper but couples the join to the parser; a separate
  command keeps the data plane clean. Dev to decide; document in
  `03-tech.md`.
- **Q-DEV-4** — Hook script needs `jq` to parse the SubagentStop
  payload (per existing `persist-handoff.sh` precedent). Should we
  document `jq` as a hard requirement in README, or shell-out a tiny
  Python alternative? Pick one and stick with it across all hooks.

---

## Priority

**P0 hotfix.** Reasoning:

- Both bugs are visible on the *just-shipped* (2026-05-06) Replay
  SUB-AGENTS tier — the surface area for the entire `replay-two-tier-layout`
  + `replay-content-density` arc.
- The root cause of Bug 1 is a known gap in the data plane
  (`subagent_return` defined in `session-foundation` but never implemented
  in Rust). Every downstream feature that touches sub-agent completion
  signals — `flow-live-activity`, `main-agent-panel-clickable`, future
  insights — is silently mis-classifying its data right now.
- All the "deep work" (root-cause, empirical join-rate, stability
  matrix) is already done by Lead pre-spec. Effort here is small and
  contained: one Rust branch, one shell hook, two TS selector tweaks,
  one constants file change.
- Risk profile: 4 of the 5 layers depend only on stable public Anthropic
  contracts or schemas we own. The one yellow-tier dependency
  (meta.json) is fallback-only.

---

## Success Metrics

- Post-fix `'stuck'` rate on the empirical 4-session / 135-dispatch
  corpus: **< 1%** (vs. today's effective 100% for completed dispatches).
- Post-fix OTHER-bucket population rate on canonical-role-only sessions:
  **0%** (vs. today's 100%).
- User-visible chip bar on a freshly-completed `/feature` session reads
  the actual `done`/`failed` counts within 1 s of QA-confirmed
  completion.
- Zero new crashes / zero new UI fallbacks to em-dash on canonical roles
  for a session that ran the standard PM→Reviewer pipeline.
