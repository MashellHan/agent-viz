# replay-page-refactor-v2 — Implementation

## Files Changed

### New
- `src/replay/CurrentActionBlock.tsx` — kind-tinted live-action panel (single source of truth for "what is the agent doing right now"); 3-line clamp + tooltip; aria-live polite; reduced-motion respected via CSS.
- `src/replay/SubAgentRosterStrip.tsx` — fixed 5-card roster (pm/designer/dev/qa/reviewer); memoized `<RoleCard>`; `×N` badge capped at `×9+`; `data-state` ∈ {idle,active,recently-finished,error}.
- `src/replay/selectors/deriveRoleStatus.ts` — pure selector `(roles, subAgents, now) → Map<role, RoleStatus>`; exports `ROLE_COOL_DOWN_MS = 30_000`. Active wins over recently-finished when overlapping.
- `src/replay/selectors/roleRoster.ts` — `CANONICAL_ROLES` constant + `orderRoster()` (canonical-first, alphabetical extras, dedupe; falls back to canonical 5).
- `src/ipc/roles.ts` — typed IPC wrapper `listAgentRoles()`; on empty/error returns canonical fallback.
- `src-tauri/src/lib.rs` — added `#[tauri::command] list_agent_roles()` that reads `<cwd>/.claude/agents/*.md` file stems; returns `Vec<String>`; empty on any IO error. Registered in `invoke_handler`.
- Tests:
  - `tests/sessionDetail.deriveRoleStatus.test.ts` (10)
  - `tests/sessionDetail.roleRoster.test.ts` (5)
  - `tests/sessionDetail.CurrentActionBlock.test.tsx` (5)
  - `tests/sessionDetail.SubAgentRosterStrip.test.tsx` (7)

### Modified
- `src/replay/MainAgentStrip.tsx` — removed `LastActionBody` and the `.main-agent-last-action` div; strip is now a single 36 px counters row. Body moved to `CurrentActionBlock` (single source of truth).
- `src/replay/SubAgentCardList.tsx` — replaced the dominant "No sub-agents yet" hero with a single quiet line (`.sub-agent-card-list-empty-quiet`); the RosterStrip now carries the visible status board.
- `src/replay/AgentDetail.tsx` — composition order: SessionHeader → MainAgentStrip → CurrentActionBlock → SubAgentRollup → SubAgentRosterStrip → SubAgentCardList → FilesTouchedPanel → ActivityMiniStrip. Reads `agentRoster` from store.
- `src/replay/store.ts` — added `agentRoster: string[]` (default = canonical 5) and identity-stable `setAgentRoster(roles)`.
- `src/App.tsx` — startup `useEffect` calls `listAgentRoles()` once; result fed to `setAgentRoster` (cancelled-flag protected).
- `src/replay/replay.css` — strip height 48 → 36 px; new sections for `.current-action-block` (kind tint via `color-mix`, 3-line clamp), `.sub-agent-roster-strip` (5-col grid, container query @720px → auto-fit), `.role-card` (state styling + 2 s linear cool-down fade), `.sub-agent-card-list-empty-quiet`. Reduced-motion overrides included.
- `tests/sessionDetail.MainAgentStrip.test.tsx` — replaced two stale LAST-breadcrumb tests with an absence assertion to prevent silent regression.

## Key Decisions

- **Cool-down state machine lives in the selector** (per Q-DEV-3 default). CSS owns only the 2 s opacity transition so `prefers-reduced-motion` can clamp it.
- **Tauri command vs build-time const for roster** — chose IPC over build-time constant so user-defined `.claude/agents/*.md` stems show up without a rebuild. Falls back to canonical 5 on any error so the UI never depends on Tauri shell.
- **`agentType` matched case-insensitively** against the roster — real spans observed both `Designer` and `designer`.
- **`×N` cap at `×9+`** — visual cap; exact count still available in the card title attribute.
- **Memoized `<RoleCard>`** — avoids re-render storms during high-frequency span pushes.
- **Empty state in `<SubAgentCardList>` demoted** to a single quiet line (no hero, no icon) — RosterStrip is now the visible always-on status board, so the card list's empty state would otherwise duplicate "nothing happening" twice on the page.

## Public API / Component Surface

- `<CurrentActionBlock spans now? />` — pure; no store reads.
- `<SubAgentRosterStrip roles subAgents now />` — pure; no store reads.
- `deriveRoleStatus(roles, subAgents, now): Map<string, RoleStatus>` — pure selector. `RoleStatus = { state, count, lastSeenAt, currentAction?, errorSummary? }`.
- `orderRoster(input: string[]): string[]` — canonical-first ordering.
- `CANONICAL_ROLES: readonly ['pm','designer','dev','qa','reviewer']`.
- `ROLE_COOL_DOWN_MS = 30_000`.
- IPC: `listAgentRoles(): Promise<string[]>` wraps `invoke('list_agent_roles')`.
- Store: `agentRoster: string[]`, `setAgentRoster(roles: string[]): void`.

## Tests

- `tests/sessionDetail.deriveRoleStatus.test.ts` — idle/active/recently-finished/error transitions; cool-down boundary; case-insensitive role match; active-wins-over-cool-down overlap; current-action picked from latest active span; error summary surfaces.
- `tests/sessionDetail.roleRoster.test.ts` — canonical-first ordering; alphabetical extras; dedupe empties; fallback to canonical 5; case preservation.
- `tests/sessionDetail.CurrentActionBlock.test.tsx` — empty state copy + `data-kind="empty"`; kind tint custom property set; 3-line clamp + full-text title; `aria-live="polite"`; relTime formatting.
- `tests/sessionDetail.SubAgentRosterStrip.test.tsx` — renders 5 cards in canonical order; `×N` badge appears at count ≥ 2; `×N` capped at `×9+`; idle/active/recently-finished/error data-state mapping; recently-finished decays after `ROLE_COOL_DOWN_MS`; container has region role + aria-live.
- `tests/sessionDetail.MainAgentStrip.test.tsx` — asserts the `main-agent-last-action` element is absent.

Full suite: 84 files / 587 tests GREEN. `tsc --noEmit` clean. `cargo check` clean.

## Known Limitations

- `list_agent_roles` reads from process cwd (Tauri app dir), not the project being inspected. For now the canonical fallback is what users see in production unless they happen to be running the dev server from a project with `.claude/agents/`.
- Cool-down uses store-time `now` from props, not a wall-clock timer — the UI only repaints when the parent re-renders. Acceptable because the parent already re-renders on span pushes; a stale roster card is visually almost identical to a fresh one for the brief gap.
- `<CurrentActionBlock>` reuses `deriveLastAction` (single pass over spans). For very large span arrays we may want memoization upstream; not measured as a hotspot yet.

## Follow-ups

- Replace cwd-based `list_agent_roles` with a session-scoped lookup once the project-path concept lands in the store.
- Consider a `useNow()` hook (1 Hz tick + reduced-motion clamp) so cool-down decays even when no span pushes arrive.
- Visual regression baselines for the new components (Designer / QA pass).
