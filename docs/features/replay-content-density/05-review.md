# replay-content-density — Review

**Reviewer**: lead (acting as senior tech-lead pre-merge)
**Date**: 2026-05-06
**Build under review**: post Dev iter-2, post QA re-verification (PASS_WITH_NOTES).

## Verdict

**APPROVE_WITH_NITS**

The three reported v0.4.7 dogfood bugs (B1 / B2 / B3) are closed in code, covered by tests,
and verified at both selector and integration layers. The iter-2 child-session preloader
chosen architecture is the right call: it leaves the IPC surface untouched, leaves the
store narrow, and reaches the broken paint paths. None of the issues found below are
shipping-blockers; all are follow-ups that can land in the next density pass.

The single hard requirement that remains is the deferred Lead-gated interactive
Tauri-shell sanity pass — QA could not capture a real-window screenshot because the
display was locked. This is procedural, not a code change. Run it before commit.

## Blocking issues

None.

## Non-blocking nits

### N1 — `useChildSessionPreloader` cleanup leaks the in-flight `Set` marker on unmount
- File: `src/replay/useChildSessionPreloader.ts:77-92`
- The `cancelled` flag stops the `setFrames` call but does NOT remove the entry from
  `fetchedRef`. If the component unmounts mid-fetch, then re-mounts on the SAME
  parent (e.g. user toggles tabs and back, which keeps the ref alive between renders),
  a future render will see "already fetched" and skip the retry. The catch handler
  deletes on rejection but not on cancellation. Low-impact today (the Set is reset
  on parent change, which is the common path), but worth a single line:
  on cancel, also `fetchedRef.current.delete(childId)` for any still-loading id.
- Suggested follow-up.

### N2 — `useChildSessionPreloader` does not subscribe to `onSessionUpdated` for children
- Already documented as a Known Limitation in `03-tech.md` § iter-2 Known Limitations.
  Calling it out here so it doesn't get lost: a chatty child whose parent has gone
  quiet will leave the role-card body and `CurrentActionBlock` stale until the
  parent's frames change. Selected-card inspector path is fine (it has its own
  child subscription in `AgentConversationBody`).
- The right fix is probably to subscribe inside the preloader keyed by the same
  live-child Set. Defer; track in `inspector-conversation-superpowers` follow-up
  alongside the multi-instance picker.

### N3 — Stale child entries linger in the store across session switches (cosmetic)
- Already known. `useReplayStore.sessions` accumulates `child-A`, `child-B`, …
  forever for the lifetime of the app. Memory pressure is genuinely small (<1 MB
  per child), but a `Map<parentId, Set<childId>>` would let us evict cleanly.
- Defer.

### N4 — `parentLive` heuristic duplicated in 4 places (Dev's own P3)
- `src/inspector/AgentConversationBody.tsx:191-193`,
  `src/replay/selectors/deriveCurrentActionDisplay.ts:33`,
  `src/replay/selectors/deriveSubAgentStatus.ts` (per Dev),
  `src/replay/useChildSessionPreloader.ts:37`.
- All four use `5 * 60_000`. Drift risk is low TODAY, but four constants is a
  refactor smell. Consolidate into `isParentLive(spans, now)` or at minimum a
  single `PARENT_LIVE_MS` export. Track as a single follow-up ticket.

### N5 — Dead useState selector in `AgentConversationBody.tsx`
- File: `src/inspector/AgentConversationBody.tsx:179-182`:
  ```ts
  const sessionMeta = useReplayStore((s) =>
    s.sessions.get(sessionId) ? null : null,
  );
  void sessionMeta;
  ```
  This always returns `null`, so the selector is a no-op subscription that adds
  store-render churn for no benefit. Delete it (and the `void`). Looks like a
  refactor remnant that was never removed.

### N6 — `AgentConversationBody` empty-state badge "active" missing
- File: `src/inspector/AgentConversationBody.tsx:37-43` — `STATUS_LABEL` includes
  `'active'`, but `subAgentStatus`'s type is `SubAgentStatus | null` (the
  selector emits `'active'` already, so the typing is fine). Not a bug. Delete
  the `void deriveState;` at line 331 — it's also a dead import retained "for
  future use", which is a smell.

### N7 — `summarizeForCard` fallback can still surface the dispatch row
- File: `src/replay/selectors/deriveRoleStatus.ts:88-94`. When the lifted set
  yields nothing (child not preloaded yet), it falls back to the original spans,
  which contains the dispatch span — so the very brief moment between AgentDetail
  mount and the preloader's IPC resolution still shows `SUBAGENT → dev`.
  This is the iter-1 bug 2 user-perceived flicker (seconds, not a steady state).
  Acceptable trade-off (better than null), but worth a comment that explicitly
  acknowledges the flash. The current comment ("better than null") is honest;
  I'd just add: "// User sees the dispatch row for ~1 frame on first paint of
  any session with live dispatches. This is the iter-1 Bug 2 flash, accepted
  as cheaper than synchronous IPC."

### N8 — Two new SubAgentCard props (`onSelect`, `selected`) are not surfaced in `03-tech.md` § Public API
- Existing card consumers in tests and `SubAgentCardList` need to know the new
  contract. Public API table mentions `compact onSelect` for the compact
  variant, but the default variant also gained `onSelect` and `selected` —
  both undocumented. Update 03-tech to call this out so future Dev sees it.

## Spec ↔ Implementation alignment

| AC group | Spec ask | Implementation | Verdict |
|---|---|---|---|
| AC1–AC6 (B1) | CurrentActionBlock drilled state, `via stub →`, multi-active tie-break, terminated fallback, never literal "subagent", tooltip | `deriveCurrentActionDisplay` (4-state selector); `CurrentActionBlock` reads `display.state` and renders Row C; tooltip via `title={tooltip}` | ✅ Covered |
| AC7–AC12 (B2) | Active card body never `—`; ring + dot pulse; OTHER right-end; empty roster fallback; `aria-live` preserved | `summarizeForCard` lift + dispatch exclusion; OTHER bucket via `OTHER_ROLE_KEY`; existing strip CSS reused | ✅ Covered |
| AC13–AC20 (B3) | Compact body click; lazy fetch; 3 honest empty-states + badge mirror; real-shell verification | `SubAgentCard` compact onClick; `AgentConversationBody` lazy fetch + 3 EmptyState variants + dispatch preview | ✅ Covered (AC20 deferred to Lead manual pass) |
| AC21–AC24 | regression suites green; visual baselines; no new IPC; perf header paint | 667 unit + 8 e2e green; screenshots in folder; `getSessionSpans` reused; perf untouched | ✅ Covered |

No drift. The most important property — "the user never sees the literal string
`subagent`" — is enforced by both the selector tests AND the iter-2 negative-
assertion integration tests (`agentDetail.iter2.childPreload.test.tsx`).

## Design system compliance

Spot-checked the new patterns against `02-design.md` and `DESIGN-SYSTEM.md`:

- ✅ Terminal-style action line: `summarizeForCard` produces a `RoleCurrentAction`
  with `kindLabel + summary`. Render path uses existing `KIND_META` color +
  `--type-mono` (verified via `current-action-summary` class — no baked colors,
  no inline pixel values).
- ✅ `via dev →` caption uses `current-action-caption t-micro` class — picks
  up `--type-micro` and the new `--current-action-caption-color` alias from
  DESIGN-SYSTEM.md.
- ✅ Empty-state badges reuse the existing `Badge` primitive with `badge-${status}`
  class — no new badge variants invented.
- ✅ Skeleton rows: `agent-convo-skeleton-row` with inline `width` style is the
  only inline value, and that's a per-row layout dimension, not a design token.
  Dev did not bake colors.

The two skeleton-row inline styles (`opacity: 0.7` for dispatch preview;
`scrollBehavior: 'auto'` for scroll container) are acceptable per pattern —
both are stateful one-offs that don't belong in CSS.

## Architecture impact

The iter-2 preloader is the architecturally interesting piece. Three consequences:

1. **`useReplayStore.sessions` now stores child sessions that the user never
   "selected"** — previously the map only had the active replay session's frames.
   This is the right call (it's a frame cache, not a navigation state), but
   should be documented in `ARCHITECTURE.md` if not already. Add one line under
   "Replay store" explaining that `sessions` is a frame cache that may contain
   transitively-loaded child sessions (preloader-owned), not just the active
   one.

2. **`spansBySession` consumer in App.tsx is now write-amplified by the entire
   sessions map** — `const allReplaySessions = useReplayStore((s) => s.sessions)`
   triggers a re-render on every store mutation that swaps the Map identity.
   The store's `setFrames` is documented to allocate a new Map, so this works,
   but it widens the App-level subscription surface. Consider a memoized
   derived selector if perf-monitoring flags this; not urgent.

3. **The preloader runs only inside `<AgentDetail>`** — correct (no work in
   non-Replay tabs). But the data it produces is consumed by `App.tsx` (which
   sits above AgentDetail), so the data flow is "child mounts a hook → grandparent
   re-derives". This is fine but slightly inverted; if it grows another consumer,
   move the preloader up to App and keep AgentDetail as the gate
   (`if (centerMode==='replay' && selectedSessionId) <Preloader/>`). Defer.

No conflict with `ARCHITECTURE.md` patterns observed. Pattern fit: the preloader
mirrors the SessionList/Inspector lazy-fetch pattern already established in
`AgentConversationBody`, so reviewer doesn't need to learn a new shape.

## Test quality assessment

- `tests/sessionDetail.deriveCurrentActionDisplay.test.ts` (9 tests): meaningful.
  Covers all 4 states + the "never literal subagent" guarantee + multi-active
  tie-break. These are testing the contract, not the implementation.
- `tests/replay.useChildSessionPreloader.test.tsx` (6 tests): meaningful.
  Each test isolates one behavioral predicate (dedupes / skips returned /
  skips stale / etc.). The instrumented `fetchCalls` array is the right
  observation surface.
- `tests/agentDetail.iter2.childPreload.test.tsx` (2 tests): the most important
  tests in the dispatch. **Negative assertions** (`not.toContain('SUBAGENT')`,
  `not.toContain('Refactor CurrentActionBlock')`) directly forbid the iter-1
  failure modes. This is exactly the right test shape for a regression-prevention
  pass. Note that the test simulates App.tsx's re-render manually (rerender with
  merged map) because rendering App.tsx is too expensive — acceptable trade-off,
  but the assertion is therefore "given the data, the component renders correctly",
  NOT "given a live preload, the user sees the right thing end-to-end". The
  preloader hook test covers the missing leg.
- `tests/inspector.AgentConversationBody.test.tsx` (+2): covers no-child + zero-turns
  variants. Loading-state isn't covered because it's transient — acceptable.

No test inflation observed. No assertions of the form `expect(x).toBeDefined()`.

## Recommendations for follow-up

These should become PM intake items at the next `/roadmap-add` pass:

1. **`isParentLive(spans, now)` consolidation** — single source of truth for
   the 5-min heuristic; eliminates N4. Trivial diff, high readability win.
2. **Child-session preloader hoisted to `App.tsx` with subscription** — closes
   N2 (child live updates) AND N3 (eviction tracking via parent-ownership Map)
   in one pass. Probably the right "v0.5 polish" ticket name.
3. **`SubAgentCard` Public API surface documentation** — add the new `onSelect`
   / `selected` props to the storybook entry / DESIGN-SYSTEM card spec. (N8.)
4. **Multi-active-dispatch parent rendering** — explicitly out-of-scope here,
   but the spec acknowledges the simplification. When the user has 2 concurrent
   children, only the most-recent one drilles. The eventual `replay-detail-topology-card`
   should resolve this.
5. **Lead-gated AC20 verification** — interactive Tauri-shell screenshot loop
   on the user's live `~/.claude/projects/-Users-mengxionghan-workspace-agent-viz/`
   corpus. Required before commit per `feedback_real_app_launch_qa` memory.
   Capture one hero `screenshots/iter2-tauri-shell-current-action.png`.
6. **Delete dead code in AgentConversationBody** — N5, N6, two-line cleanup.

## Documentation completeness

- `00-spec.md`: thorough; sources cited; AC list comprehensive.
- `01-competitors.md`: 6 competitors, all with URLs, capability matrix.
- `02-design.md`: complete; resolves Q-DESIGN-1/2; promotes terminal-style line
  pattern to DESIGN-SYSTEM.md.
- `03-tech.md`: complete with iter-2 addendum; honest about Known Limitations
  (preloader doesn't subscribe to children, stale entries linger, parentLive
  duplication).
- `04-qa-report.md`: complete with iter-2 re-verification matrix; honest about
  the deferred real-shell capture.

All 4 prior docs accurately reflect what's in the diff. No spec drift.

---

**SUMMARY**: Three real user bugs closed with two targeted iterations. Architecture
choice (preloader hook + widened spansBySession memo) is correct given the
constraint not to widen IPC. Tests are honest. Documentation is honest.
Ship after one interactive Tauri-shell sanity pass on the live corpus.
