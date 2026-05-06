# replay-content-density — Implementation

v0.4.7 hotfix coordinating three Replay-surface dogfood bugs (B1, B2, B3) into a single density-improvement pass.

## Files Changed

### B1 — MainAgentStrip CurrentActionBlock parent-drilled state
- `src/replay/selectors/deriveCurrentActionDisplay.ts` (NEW) — pure selector resolving 4 display states (`parent-empty | parent-own | parent-drilled | parent-dispatch-terminated`). Q-DEV-3 option C: reads in-store sessions map, no IPC change.
- `src/replay/CurrentActionBlock.tsx` (REWRITTEN) — accepts `spansBySession?` + `parentSessionId?`; renders Row C `via <stub> →` caption when drilled; click selects child agent in Inspector.
- `src/replay/AgentDetail.tsx` — wires the new props.
- `tests/sessionDetail.deriveCurrentActionDisplay.test.ts` (NEW, 9 tests) — covers all 4 states, multi-active tie-break, and the "never literal subagent" guarantee.
- `tests/sessionDetail.CurrentActionBlock.test.tsx` — added 2 tests (drilled caption + terminated label).

### B2 — Roster strip OTHER aggregator + active-card body
- `src/replay/selectors/deriveRoleStatus.ts` — added `OTHER_ROLE_KEY = '__other__'`; bucket non-canonical agentTypes into a synthetic OTHER status; extracted `computeBucketStatus` helper.
- `src/replay/selectors/deriveRoleToActiveDispatch.ts` — initialises empty array for OTHER_ROLE_KEY; routes non-canonical actives into OTHER bucket.
- `src/replay/SubAgentRosterStrip.tsx` — renders OTHER card at right end (Q-DESIGN-2); extended `RoleCardProps` with `displayLabel?` + `tooltipBucket?`; defensive AC7 fallback (`active && !action` → "working…" instead of em-dash).
- `tests/sessionDetail.SubAgentRosterStrip.test.tsx` — added 3 tests (OTHER renders right-end; OTHER absent when all canonical; OTHER-only when canonical empty).

### B3 — Sub-agent conversation: lazy fetch + 3 honest empty states
- `src/replay/SubAgentCard.tsx` — compact variant gained the `onClick={() => onSelect?.(id)}` body handler (B3a / AC13); compact open button uses `e.stopPropagation()` (AC14).
- `src/inspector/AgentConversationBody.tsx` (REWRITTEN) — added `childSpans` + `childFetchState` state; lazy-fetches child session via `getSessionSpans(childSessionId)` when not in parent frame cache; subscribes to `onSessionUpdated` for live child growth; derives `subAgentStatus` for the empty-state badge mirror; new `EmptyState` subcomponent renders 4 variants (`loading | no-child | zero-turns | main-empty`) with skeleton rows and 70%-opacity dispatch preview.
- `src/inspector/inspector.css` — appended styles for `.agent-convo-empty-loading`, `.agent-convo-skeleton`, `.agent-convo-skeleton-row` (with shimmer keyframe + reduced-motion override), `.agent-convo-empty-no-child`, `.agent-convo-empty-zero-turns`, `.agent-convo-empty-copy`, `.agent-convo-empty-secondary`, `.agent-convo-empty-badge`, `.agent-convo-dispatch-preview`.
- `tests/inspector.AgentConversationBody.test.tsx` — refactored mock to per-session map; added 2 tests (no-child preview, zero-turns variant).
- `tests/sessionDetail.SubAgentCard.test.tsx` — added 2 tests (compact body click → onSelect; compact open button → no body click).

## Key Decisions

- **Q-DEV-3 → option C (selector through in-store sessions map)**. Rejected widening the IPC surface; rejected hoisting child-session cache into the store. The `deriveCurrentActionDisplay` selector consumes whatever the store already has and silently degrades to "parent-empty" when the child isn't loaded yet.
- **Q-DEV-1 → keep lazy-fetch local to `AgentConversationBody`**. Cache lives for the lifetime of the selection (re-mount on selection change clears it). Keeps the store narrow and avoids a second source of truth for child spans.
- **Q-DEV-2 → dispatch preview lives inside the empty-state container**, dimmed to 70% opacity. User sees the prompt that started the no-child sub-agent without it competing with real conversation rows.
- **Q-DESIGN-2 → OTHER card at right end always**. Design preferred consistency over conditional positioning; the card hides entirely when the bucket is empty.
- **Active-card "working…" fallback (AC7)**. When `state==='active'` but `currentAction===null` (data race or empty child), render "working…" instead of an em-dash so an active card never reads as inactive.
- **STUCK threshold heuristic in AgentConversationBody**: `parentLive` derives from "any parent span newer than 5 minutes" — same heuristic underpinning replay-page-refactor-v2. Avoids reading parent Session metadata which the store keys differently from frame caches.

## Public API / Component Surface

### Selectors
- `deriveCurrentActionDisplay(parentSessionId, spansBySession, now?, dispatchSubagentSpans?) → CurrentActionDisplay` — discriminated union of `{state: 'parent-empty' | 'parent-own' | 'parent-drilled' | 'parent-dispatch-terminated', ...}`.
- `deriveLastActionAllowSidechain(spans, now?) → LastAction | null` — like `deriveLastAction` but lifts the isSidechain filter so child-session spans pass.
- `deriveRoleStatus(roles, subAgents, now?) → Map<string, RoleStatus>` — now also emits `OTHER_ROLE_KEY` entry when non-canonical agentTypes exist.
- `deriveRoleToActiveDispatch(roles, subAgents) → Map<string, string[]>` — keyed by canonical role + OTHER_ROLE_KEY.
- `OTHER_ROLE_KEY = '__other__'` — exported sentinel.

### Components
- `<CurrentActionBlock spansBySession?, parentSessionId?, ... />` — new optional props enable drilled rendering.
- `<SubAgentCard compact onSelect />` — compact variant body click now invokes `onSelect`.
- `<AgentConversationBody sessionId agentId chromeless? />` — unchanged surface; internally lazy-fetches child sessions and renders 4 empty-state variants instead of 1.

### Empty-state data attributes
- `data-testid="agent-convo-empty"` with `data-variant="loading|no-child|zero-turns|main-empty"`
- `data-testid="agent-convo-dispatch-preview"`
- `data-testid="agent-convo-empty-badge"` with `data-status="active|done|failed|stuck|idle"`

## Tests

| File | New / Total | Coverage |
|---|---|---|
| `tests/sessionDetail.deriveCurrentActionDisplay.test.ts` | 9 / 9 | parent-empty, parent-own, parent-drilled, parent-dispatch-terminated, multi-active tie-break, never-literal-subagent guarantee |
| `tests/sessionDetail.CurrentActionBlock.test.tsx` | +2 | drilled caption rendering; terminated label never reads "subagent" |
| `tests/sessionDetail.SubAgentRosterStrip.test.tsx` | +3 | OTHER right-end position; OTHER absent for canonical-only; OTHER-only when canonical empty |
| `tests/sessionDetail.SubAgentCard.test.tsx` | +2 | compact body click → onSelect; compact open button stopPropagation |
| `tests/inspector.AgentConversationBody.test.tsx` | +2 | no-child variant + dispatch preview; zero-turns variant after empty child fetch |

Full suite: **659 / 659 passing**, typecheck clean, `bun run build` green, Tauri release bundle built and installed to `/Applications/agent-viz.app`.

## Known Limitations

- Multi-instance role click is still a no-op (Q-DEV path defers to follow-up `inspector-conversation-superpowers`); tooltip explains the no-op.
- Child-session lazy-fetch cache is per-component, so re-selecting after an unselect re-fetches. Acceptable for v0.4.7 (Q-DEV-1 deliberate).
- `parentLive` uses a 5-minute heuristic over span timestamps; if the parent JSONL stops being written for >5 minutes between user actions, downstream STUCK badge may flip prematurely.
- `deriveCurrentActionDisplay`'s "active dispatch" check uses 5-minute staleness; very slow sub-agents (>5 min between turns) will be mis-classified as terminated even before their `subagent_return` arrives.

## Follow-ups

- **inspector-conversation-superpowers** — multi-instance role-card disambiguation picker; cross-agent search/filter inside the transcript.
- **child-session cache hoisting** — if many users repeatedly click between sub-agents in one parent session, lift `childSpans` into a parent-keyed Zustand slice to avoid re-fetch jitter.
- **STUCK heuristic centralization** — `parentLive` is now duplicated in 3 places (AgentConversationBody, deriveSubAgentStatus, deriveCurrentActionDisplay). Consolidate behind a single `isParentLive(spans, now)` helper.
- **CurrentActionBlock click target ergonomics** — currently the whole block is clickable when drilled; consider visually distinguishing the drilled block (subtle hover state) so users know it's interactive.

---

## Iteration 2 — B1+B2 architectural fix (2026-05-06)

### Why
QA `04-qa-report.md` Bugs 1 + 2: `parent-drilled` state was unreachable in the `<AgentDetail>` mount because `App.tsx`'s `spansBySession` only carried the parent session's frames. Child sessions referenced via `subagent_dispatch.childSessionId` were never preloaded into the in-store `useReplayStore.sessions` map, so `deriveCurrentActionDisplay` fell through to `parent-dispatch-terminated` and the active role-card body read `SUBAGENT → dev` instead of the spec's terminal-style child action.

### Fix (Option B — eager preload)

1. **NEW** `src/replay/useChildSessionPreloader.ts` — custom hook that:
   - Walks `parentSpans` for `subagent_dispatch` entries with `childSessionId`.
   - Filters to LIVE dispatches: no `subagent_return` on the parent timeline AND within `FRESHNESS_MS = 5 min` of `now`.
   - For each unique live child id NOT yet fetched (per-instance `useRef<Set<string>>` dedupe), calls `getSessionSpans(childId)` and writes via `useReplayStore.getState().setFrames(childId, spans)`.
   - Resets the dedupe Set when `parentSessionId` changes (new AgentDetail mount).
   - Cancels in-flight fetches via a `cancelled` flag in cleanup.
   - On fetch failure, removes the id from the dedupe Set so future renders may retry.
2. **`src/replay/AgentDetail.tsx`** — calls `useChildSessionPreloader(session.id, spans, now)`. Only fires when AgentDetail is mounted (i.e., centerMode='replay' AND a session is selected) — the hook is a no-op when `parentSpans` is empty. Also builds a `mergedSpans` array (parent spans + any in-store child-session spans referenced by the parent's dispatches) and passes that to `deriveSubAgents`, so the role-card body and rollup counts both see the child timeline.
3. **`src/App.tsx`** — widened `spansBySession` memo: subscribes to the entire `useReplayStore.sessions` Map and, after seeding the parent, walks the parent's spans for live `subagent_dispatch.childSessionId` entries; if the store has any of those children loaded, the child entry is added to the surfaced map. (Map identity changes on every `setFrames` write, so the consumer re-renders when the preloader resolves.)
4. **`src/replay/selectors/deriveRoleStatus.ts` `summarizeForCard`** — narrowed to (a) exclude the `subagent_dispatch` meta-event from candidate spans and (b) lift the `isSidechain` filter (child-session spans are sidechain by construction). Falls back to the original span set when the lifted set yields nothing, so callers without preloaded children still emit *something* rather than `null`.

### Risks addressed (per brief)

| Risk | How it's handled |
|---|---|
| Debounce/dedupe preload against re-renders | `useRef<Set<string>>` dedupe (per-component instance), set BEFORE the await so synchronous re-renders see the in-flight marker. |
| Cleanup on session switch — don't leak stale child entries | Dedupe Set is reset when `parentSessionId` changes. Stale entries remain in the store (cheap; under 1 MB per session) — full eviction would require parent-ownership tracking, deferred. |
| Only preload "live" dispatches (no `subagent_return`, within freshness window) | Both gates implemented in the hook. |
| Don't fire in non-Replay tabs unless AgentDetail is mounted | Hook lives in `<AgentDetail>`, which only mounts when centerMode='replay' AND `selectedSessionId` is set. Hook is also a no-op when `parentSpans` is empty. |

### Tests (new in iter-2)

| File | Tests | Coverage |
|---|---|---|
| `tests/replay.useChildSessionPreloader.test.tsx` | 6 | fires for live dispatches, dedupes by childId across re-renders, skips returned dispatches, skips stale (>5 min) dispatches, skips dispatches without childSessionId, writes spans into the store keyed by childSessionId |
| `tests/agentDetail.iter2.childPreload.test.tsx` | 2 | CurrentActionBlock enters `parent-drilled` with READ summary once child loaded; active DEV role-card body shows child action (not "SUBAGENT") once child loaded |

Full suite: **667 / 667 passing**, typecheck clean, `bun run build` green, Tauri release bundle built and reinstalled to `/Applications/agent-viz.app`.

### Files Changed (iter-2)

- `src/replay/useChildSessionPreloader.ts` (NEW)
- `src/replay/AgentDetail.tsx` — wires preloader hook + merges child spans into `deriveSubAgents` input
- `src/App.tsx` — widened `spansBySession` memo to include in-store child sessions referenced by the parent's live dispatches
- `src/replay/selectors/deriveRoleStatus.ts` — `summarizeForCard` now excludes the dispatch meta-event and lifts sidechain filter
- `tests/replay.useChildSessionPreloader.test.tsx` (NEW, 6 tests)
- `tests/agentDetail.iter2.childPreload.test.tsx` (NEW, 2 tests)
- `docs/features/replay-content-density/03-tech.md` — this addendum

### Known Limitations (iter-2)

- Preloader does not evict stale child entries on session switch — they remain in the store keyed by childSessionId until the next page reload. Memory pressure is low (typical child JSONL < 1 MB). Eviction would need parent-ownership tracking (i.e., a `Map<parentId, Set<childId>>`).
- Preloader runs only at AgentDetail mount + parent-spans-change; it does not subscribe to `onSessionUpdated` for the children. The lazy fetch in `<AgentConversationBody>` (B3, iter-1) already subscribes for the *selected* sub-agent's child, so the inspector view stays live; the role-card body and CurrentActionBlock will only refresh when the parent's frames change (which triggers App.tsx's `getSessionSpans` refresh path on `session-updated`). For most live sessions this is sub-second; for very chatty children whose parent has gone quiet, the strip would lag.
- `summarizeForCard`'s "exclude dispatch span" logic is local to the role-card body. The inspector preview and the sub-agent card title still see the full span set, which is the correct behavior there. Worth keeping in mind when extending the selector.

### Follow-up: STUCK heuristic consolidation (P3 from iter-1)

Not consolidated in this iteration to keep the diff scoped to the QA-flagged regression. The three `parentLive` heuristic copies (`AgentConversationBody`, `deriveSubAgentStatus`, `deriveCurrentActionDisplay`) all use the same 5-min threshold so drift risk remains low; the `useChildSessionPreloader` hook also picks up the same 5-min `FRESHNESS_MS` constant. If a future feature changes the threshold, all four locations need updating — a single `isParentLive(spans, now)` helper would be the right consolidation point.
