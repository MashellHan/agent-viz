# replay-content-density — v0.4.7 hotfix (3 dogfood bugs on the just-shipped Replay surface)

> Created 2026-05-06, hours after `replay-page-refactor-v2` and `inspector-agent-conversation` shipped. User dogfooded immediately and found three concrete failures that collectively neutralize the page's purpose: real-time situational awareness of who is doing what across the agent team. Two are content-density bugs (we have the surfaces; they're empty), one is a regression on a feature shipped <1h ago.

---

## Problem

The Replay session-detail page now has all the right *containers* — `<MainAgentTier>` with a `<CurrentActionBlock>`, a `<SubAgentRosterStrip>` with 5 role cards, a `<SubAgentCardList>` with per-instance cards, and a right-column Inspector with `<AgentConversationBody>`. None of them carry useful content during real Claude-Code sessions.

Side-by-side reality check (user's terminal vs. our app, 2026-05-06):

| Pane | Terminal (Claude Code itself) | agent-viz |
|---|---|---|
| What is the parent agent doing? | `dev(Dev iter-4 contrast + max width)` / `Search(pattern: '--data-theme...', path: 'src/styles/tokens.css')` / `Read(src/styles/tokens.css)` / `Read(docs/features/inspector-agent-conversation/00-spec.md)` / `+13 more tool uses` / `Choreographing… 1m 4s · ↓ 1.3k tokens` | `SUBAGENT_DISPATCH → subagent` |
| Which sub-agent is active? | the live tool stream above implicitly answers this | all 5 role cards show `—`, no active marker |
| Click a sub-agent card → see its conversation | (n/a — terminal scroll IS the conversation) | clicking any of 10 stuck cards → empty inspector body |

The user has been explicit that the Replay page's mission is **glanceable in <2 s situational awareness across main + sub-agents** (`replay-page-refactor-v2` § 00-spec). Right now the page passes the layout sniff-test from `replay-two-tier-layout` but fails the content sniff-test that comes next. The cost of not solving this: three of the last four shipped features (`replay-detail-redesign` / `replay-page-refactor-v2` / `replay-two-tier-layout` / `inspector-agent-conversation`) collectively render as decorative chrome around empty content; the user cannot use any of them to actually monitor an agent run, which forces them back to the terminal to see what's happening — exactly the workflow the harness is supposed to replace.

A related forcing-question pass (`gstack-office-hours`):
- **Demand reality**: visible from a single annotated screenshot session and direct verbatim "subagents 页面不直观看到是哪个 subagent 在工作". Not speculative.
- **Status quo**: (a) read the terminal, (b) `tail -f ~/.claude/projects/.../*.jsonl | jq`, (c) third-party wrappers like Vibe Island. The third option is exactly what the GitHub issue we're losing to is asking Anthropic to ship — see [#48246](https://github.com/anthropics/claude-code/issues/48246). We are competing for that slot.
- **Unique angle**: we already have the data on disk and a typed parser; nobody else has the JSONL → typed `AgentAction` translation we have, so we can render the *richest* current-action breadcrumb in the field — we're the only tool that can show `BASH → bun run typecheck && bun test` with a kind tint, exit code, and duration in one place. We are the only tool that has both a parent `current-action` block AND a 5-role status board AND a click-to-conversation inspector in the same column. We just don't have any of them populated.

---

## Root-cause analysis (for Designer + Dev — based on direct code read)

### Issue 1 — main agent's current action shows literally `subagent`

`src/replay/CurrentActionBlock.tsx` reads `deriveLastAction(spans)` (`src/replay/selectors/deriveLastAction.ts`).

`deriveLastAction` walks parent-session spans, **excludes sidechain spans** (`isVisible: !sp.isSidechain`), and picks the latest by timestamp. When the parent agent is currently waiting on a dispatched sub-agent, the latest visible non-sidechain span IS a `subagent_dispatch`. `summarize()` for `subagent_dispatch` returns:

```ts
case 'subagent_dispatch':
  return action.agentType?.trim() || 'subagent';
```

So when `agentType` is empty (a known data-shape — see B3 hotpatch in `SubAgentCard.tsx` already special-cases this for cards), the current-action body is just the literal string `subagent`. We are throwing away (a) the real-time tool calls happening *inside* the dispatched sub-agent, all of which are in `allSpans` as sidechain spans; (b) the dispatch's own `prompt` argv (the actual task description); (c) the elapsed time / "Choreographing…" framing the terminal uses.

### Issue 2 — all 5 role cards show `—` even when an agent is active

`src/replay/SubAgentRosterStrip.tsx` renders 5 `<RoleCard>`s and reads `deriveRoleStatus` (`src/replay/selectors/deriveRoleStatus.ts`). The selector buckets sub-agents by **case-insensitive exact match** on `agentType` against the canonical roster (`pm / designer / dev / qa / reviewer`). When `agentType` is empty (see B3 hotpatch above), no sub-agent buckets to any role → every card falls through to `FALLBACK_IDLE` → every body renders `—`.

A second failure mode: the canonical roster in `replay-page-refactor-v2`'s spec is `pm / designer / dev / qa / reviewer`. But Task subagents in real Claude-Code sessions are dispatched with `subagent_type` = `general-purpose` or arbitrary user-defined names. The role binding rule is too strict for the data we actually receive.

### Issue 3 — clicking a stuck/done/failed sub-agent card → empty inspector (regression on `inspector-agent-conversation`, shipped commit `cbf4dd3` / `18b8189`)

Three failure modes layered:

1. `src/replay/SubAgentCard.tsx` wires `onClick={() => onSelect?.(id)}` **only on the default (non-compact) variant**. The compact variant (centre pane <720 px) has no card-body click handler — only the `→` button calls `onOpenReplay`. AC-12 of `inspector-agent-conversation` ("clicks anywhere route to AgentConversationBody") is silently violated whenever the layout collapses to compact.
2. Even when `onSelect` does fire, `src/inspector/AgentConversationBody.tsx` resolves the dispatch via `spans.find(s => s.id === agentId)` against the **parent session's spans** only. For sub-agents whose `childSessionId` lives in a separate session JSONL file (Claude-Code persists each Task subagent to its own file in `~/.claude/projects/<project>/<sessionId>.jsonl`), the parent's frame cache holds only the dispatch span. `agentSpans = [dispatch]`. The body renders one row — a single `subagent_dispatch` line — and the user perceives "empty".
3. When the parent session has a `subagent_return` for the dispatch but the child session was not co-loaded into the parent's `getSessionSpans` IPC payload, `agentSpans = [dispatch]` again, and the empty-state copy `"No turns yet — waiting for first message."` is wrong: this sub-agent IS terminated, just unfetched. The user perceives a regression.

Issue 3 is the most acute — it breaks a feature shipped less than an hour before. Fix is non-trivial because it spans card click wiring, inspector data fetch, and empty-state copy, all of which need to be correct simultaneously.

---

## User & Use Case

**Persona**: agent-viz's primary user, dogfooding the harness in real time. Has a live Claude-Code session running with one main agent that has just dispatched 1+ Task subagents (typical mid-feature state during the harness pipeline).

**Scenario**:
1. User glances at the Replay page expecting to see, in <2 s, "Dev is currently doing `Read(src/styles/tokens.css)`".
2. Today they see "MAIN AGENT … SUBAGENT_DISPATCH → subagent" and a roster of 5 dashes.
3. They click one of 10 stuck sub-agent cards expecting to see the transcript that the just-shipped `inspector-agent-conversation` promised. Inspector body stays empty (or shows just one dispatch row).
4. They alt-tab back to the terminal to actually see what is happening.

This last step is the harness's failure mode. We must close it.

---

## Proposed Behavior

This spec scopes only the three reported issues. The 10× topology card (`replay-detail-topology-card`) and the role-binding refactor for non-canonical agent types (`replay-subagent-status-classifier-fix`) remain explicitly out of scope and continue to live in `Later`.

### B1 — Main agent CurrentActionBlock learns to drill into active sub-agents

When the latest visible span on the parent's non-sidechain timeline is a `subagent_dispatch` AND that dispatch is still active (no matching `subagent_return` AND `now - lastActivityAt < 5 min` per `deriveState`'s sidechain-grace rule), the block instead surfaces the **most-recent visible action from the most-active dispatched sub-agent**, prefixed with a small dispatch breadcrumb.

Rendering:
```
[icon] BASH                                                    3s ago
dev → Read(src/styles/tokens.css)
```
Where:
- The kind tint and icon belong to the *child action* (so the panel pulses through the agent's own activity), not the dispatch.
- The first line is the child action's `kindLabel` and relative timestamp (current behavior, but for the child).
- The second line is `<agentType-or-prompt-stub> → <child-action-summary>`.
  - `agentType-or-prompt-stub` falls back through: `agentType` → first 24 chars of dispatch `prompt` (clean, single-line) → `subagent`.
- If the parent has multiple concurrent active dispatches, we drill into the one with the most-recent `lastActivityAt`. Acceptable simplification for iter-1; multi-active layout is `replay-detail-topology-card`.
- When the parent's latest action is NOT a dispatch (i.e. parent is doing its own work), behaviour is unchanged from today.
- When there are no active dispatches AND the latest visible parent span IS a (terminated) dispatch, fall back to surfacing the dispatch's `prompt` (truncated to `SUMMARY_MAX = 60`) so we never re-render the literal `subagent`.

### B2 — Role roster shows real activity and falls back gracefully

Two changes:

1. **Active marker is unmistakable.** When a role's `state === 'active'`, the card renders (in addition to the existing dot): (a) a 1-px accent-coloured outer ring, (b) the `live` pulse animation already defined for the strip, (c) a 1-line `currentAction` body (kind icon + kindLabel + truncated summary) replacing the `—` em-dash, sourced from the same `deriveLastAction(child.spans)` already wired in `summarizeForCard`. The current code path already produces `currentAction`; the bug is that the `RoleCard` body's empty branch (`status.state === 'idle' || !action`) renders `—` instead. AC requires the body to fall back to the icon+label even when `currentAction` is null but the role state is active (defensive — should never happen but caught one user case).
2. **Roster binding tolerates non-canonical agent types.** `deriveRoleStatus` falls back to a **synthetic 6th card** labelled `OTHER` when sub-agents with non-roster `agentType`s exist. The synthetic card aggregates count + most-recent currentAction across all unmatched sub-agents. Out-of-scope alternative — letting the user define their own roster — defers to a future preferences sweep. (We already render *all* sub-agents in `<SubAgentCardList>` below, so no data is lost; this is purely about the at-a-glance roster strip.)

If the canonical roster is empty (the `list_agent_roles` Tauri command returns `[]` in fallback mode and the user has no `.claude/agents/*.md` files at all), the strip renders only the `OTHER` card (with the live count), so it never goes dark.

### B3 — Clicking ANY sub-agent card opens its conversation, with a real fallback for empty transcripts

Three coordinated changes (each must land for the user-perceived bug to disappear):

1. **Compact-variant `SubAgentCard` gets the same body click handler the default variant has.** `onClick={() => onSelect?.(id)}` on the outer `<div>`, mirroring the default variant. The `→` button continues to call `onOpenReplay` and `e.stopPropagation()`s.
2. **`AgentConversationBody` lazy-loads the child session when the dispatch references a `childSessionId` not present in the parent's frame cache.** Add an additional `getSessionSpans(childSessionId)` IPC fetch when (a) `dispatch.action.kind === 'subagent_dispatch'`, (b) `dispatch.action.childSessionId` is set, (c) no spans with `sessionId === childSessionId` are present in the current `spans` array. Merge the fetched spans into the local `agentSpans`. Cache by `(parentSessionId, agentId)` for the lifetime of the selection. (Selector contract unchanged.)
3. **Empty-transcript fallback copy is honest about which empty case applies.** Three states:
   - **Pending fetch** (`childSessionId` set, fetch in flight): skeleton row "Loading transcript…" with shimmer (reuse existing skeleton tokens).
   - **No child session at all** (`childSessionId === undefined`): copy `"This sub-agent finished without a separate conversation log. Only the dispatch turn was recorded."` Render the dispatch row beneath as the lone turn.
   - **Child session loaded but contains zero non-meta spans**: copy `"This sub-agent has no recorded turns yet."` (current copy `"No turns yet — waiting for first message."` only applies to the still-active case; rewording removes the misleading "waiting" framing for terminated agents).

A `<status>` badge mirroring the card status (`STUCK` / `DONE` / `FAILED`) appears beside the empty-state copy so the user knows immediately why the transcript is empty (it's not "loading", it's "this finished poorly").

---

## Acceptance Criteria

QA must verify each on the **real shipped Tauri shell** (per the `feedback_real_app_launch_qa` memory) using the live in-flight harness session as the test corpus. Playwright-with-mocks is supplementary.

### B1 — CurrentActionBlock content density

- [ ] **AC1** When the parent's latest visible span is an active `subagent_dispatch`, `<CurrentActionBlock>` renders the most-recent visible action from the dispatched sub-agent's spans (icon + kindLabel + summary), not the literal string `subagent`.
- [ ] **AC2** AC1's rendering is prefixed with `<dispatch-stub> →` where dispatch-stub falls through `agentType → prompt[:24] → "subagent"` exactly in that order.
- [ ] **AC3** When the parent's latest visible span is NOT a dispatch (parent doing its own work — bash, edit, web fetch, etc.), behaviour is byte-identical to today.
- [ ] **AC4** When the parent's latest visible span is a *terminated* `subagent_dispatch` (return present OR `now - dispatch.timestamp > 5 min`), the block renders the dispatch's `prompt` (truncated to 60 chars) — never the literal `subagent`.
- [ ] **AC5** When multiple concurrent active dispatches exist, the block surfaces whichever has the largest `lastActivityAt`. (Verified with a fixture having 2 concurrent dispatches with timestamps 10 s apart.)
- [ ] **AC6** Tooltip on the body row exposes the *full* untrunctated child summary so the user can read e.g. the full grep pattern.

### B2 — Roster strip content density

- [ ] **AC7** When a role has `state === 'active'`, the role card body renders the kind icon + kindLabel + summary of the most-recent action — never the `—` em-dash.
- [ ] **AC8** Active role cards have a visually-distinct accent-coloured outer ring (1 px, role-tint) AND the existing dot pulse — the active card must be identifiable from across the room without label-reading. Verified with a 1-second glance test on a real shell screenshot containing 1 active role and 4 idle.
- [ ] **AC9** When sub-agents with `agentType` not in the canonical roster exist, a 6th `OTHER` card appears at the right end of the strip with the aggregated count and current action.
- [ ] **AC10** When the canonical roster is empty (`list_agent_roles` returns `[]` AND no fallback hardcoded), the strip renders only the `OTHER` card — never goes dark.
- [ ] **AC11** Click on an active role card with exactly 1 live dispatch sets the inspector selection (already implemented in `inspector-agent-conversation` AC11 — verify regression-free).
- [ ] **AC12** `aria-live` on the strip continues to announce role transitions (preserve existing accessibility).

### B3 — Inspector populated on every sub-agent card click

- [ ] **AC13** Compact-variant `SubAgentCard`'s outer `<div>` has the same `onClick={() => onSelect?.(id)}` wiring the default variant has. The `→` button stops propagation and continues to call `onOpenReplay`.
- [ ] **AC14** Clicking ANY card variant (default OR compact) AND ANY status (active / idle / done / stuck / failed) reliably calls `setSelection({kind:'agent', sessionId, agentId})` exactly once. Verified with a fixture matrix of 5 statuses × 2 variants = 10 cases.
- [ ] **AC15** When the selected sub-agent's `dispatch.action.childSessionId` is set AND the child's spans are NOT in the current store cache, `<AgentConversationBody>` issues a `getSessionSpans(childSessionId)` IPC fetch within 50 ms of selection and merges the result into the rendered transcript.
- [ ] **AC16** During the fetch (AC15), the body shows a shimmering skeleton row labelled "Loading transcript…" — never an empty white panel and never the misleading "No turns yet — waiting for first message." copy.
- [ ] **AC17** When `childSessionId === undefined`, the body renders copy `"This sub-agent finished without a separate conversation log. Only the dispatch turn was recorded."` AND the dispatch row beneath it as a single transcript row.
- [ ] **AC18** When the child session loaded but contains zero non-meta spans, the body renders copy `"This sub-agent has no recorded turns yet."` — distinct from AC17's copy.
- [ ] **AC19** All three empty-state variants (AC16/17/18) are accompanied by a small mirror of the sub-agent's status badge (`STUCK` / `DONE` / `FAILED`), so the user knows why the transcript is empty in <1 s.
- [ ] **AC20** Real-Tauri-shell screenshot (per memory `feedback_real_app_launch_qa`): launch the app on the user's actual `~/.claude/projects/-Users-mengxionghan-workspace-agent-viz/` corpus, click each of the 10 stuck cards observed in the original bug report; the inspector body must populate non-empty for each, with the appropriate fallback copy if the underlying log truly is empty.

### Cross-cutting / regression guards

- [ ] **AC21** `tests/sessionDetail.SubAgentRollup.test.tsx`, `tests/sessionDetail.SidebarTabs.test.tsx`, and the existing `inspector-agent-conversation` Playwright e2e all continue to pass.
- [ ] **AC22** Visual-regression baselines updated for: `<CurrentActionBlock>` parent-doing-its-own-work, `<CurrentActionBlock>` parent-waiting-on-active-dispatch, `<SubAgentRosterStrip>` 1-active-4-idle, `<SubAgentRosterStrip>` with synthetic OTHER card, `<AgentConversationBody>` loading state, `<AgentConversationBody>` no-childSessionId state.
- [ ] **AC23** No new Tauri commands beyond `list_agent_roles` (already exists from `replay-page-refactor-v2`). The B3 lazy-load uses the existing `getSessionSpans` IPC.
- [ ] **AC24** Performance: the B3 lazy fetch must not block the inspector header render; header paints from cached frames within 16 ms of selection (existing behaviour preserved).

---

## Out of Scope

- The 10× topology card replacing the entire main+sub layout (`replay-detail-topology-card` — Later/P2, v0.5).
- Letting the user customise the canonical roster (deferred to a future preferences sweep).
- Multi-active-dispatch parent rendering — when 2+ Task subagents are concurrent, only the most-recent-activity one surfaces in the parent CurrentActionBlock (B1 simplification). The full picture is the topology card.
- The "Choreographing… 1m 4s · ↓ 1.3k tokens" framing string from the terminal — we already surface elapsed time and tokens in `<MainAgentStrip>`. No need to duplicate inside the action block.
- Multi-instance role-card disambiguation picker (deferred to `inspector-conversation-superpowers`).
- Re-bucketing the `STUCK` heuristic for sub-agents whose return event lives only in the child JSONL (`replay-subagent-status-classifier-fix` — Later/P2, v0.5).
- Synced playhead ↔ conversation cursor (out of `inspector-agent-conversation` original scope; still out).

## Open Questions

- **Q-DESIGN-1**: For B1, when the parent's latest action is a sub-agent dispatch and we drill into the child, do we keep the parent's "MAIN AGENT" tier-header label or relabel it `MAIN AGENT (dispatched)` / `MAIN AGENT → DEV` so the user understands the kind tint comes from the child? Designer call.
- **Q-DESIGN-2**: For B2 AC9, should the `OTHER` card sit at the right end of the strip (consistent with "extras"), at the left (most-active-first), or auto-position by recency? Designer call.
- **Q-DEV-1**: For B3 AC15, should the lazy-fetch be hoisted into the replay store (so the second click on the same agent is instant) or kept local to `<AgentConversationBody>`? Lead leans toward store, but the existing `getSessionSpans` consumers don't memoize. Dev call.
- **Q-DEV-2**: For B3 AC17, does the dispatch row inside the empty-state really belong in the transcript area, or should it live in the inspector header subtitle so the empty state is purely textual? Dev/Designer joint call.
- **Q-DEV-3**: For B1, the drill-into-child logic needs the child session's spans available to `deriveLastAction`. Today `<MainAgentTier>` only receives the parent's spans. Either (a) wider IPC payload (`getSessionSpans` with `includeChildSessions: true`), (b) a new top-level effect that fetches child sessions for any active dispatch on the parent, or (c) a derived selector that walks the in-store sessions map. Spec leans (c) (no IPC change) but Dev should confirm feasibility.

---

## Priority

**P0** — Blocks the harness from being usable as a real-time monitor. Three of the last four shipped features (`replay-detail-redesign`, `replay-page-refactor-v2`, `replay-two-tier-layout`, `inspector-agent-conversation`) collectively render as decorative chrome around empty content until this lands. Issue 3 is a regression on a feature shipped <1h ago; treating it with the urgency of a Sev-2 hotfix is appropriate. Issue 1 is the highest-leverage single fix — it converts the page's most-prominent panel from a literal "subagent" placeholder to a useful current-action breadcrumb.

Reasoning vs. alternatives: bumping any other Now/P0 to deprioritize this would prolong the period the user can't actually monitor a live run. The other Now items (e.g. `inspector-agent-conversation` reviewer phase, `perf-monitoring`) operate on surfaces the user can't currently use anyway. Land density first, then revisit perf and review-phase queue.
