# replay-page-refactor-v2 — Review

## Verdict

**APPROVE_WITH_NITS** — Spec, design, and tests align cleanly with the
shipped code; one piece of dead CSS and a small bag of polish items
(noted below) are non-blocking. Real-app evidence + 18/18 ACs PASS.

One-line rationale: the two failure modes the user dogfood-screenshotted
are concretely fixed in production composition, the new selector +
component layer is pure and well-tested, and the only IPC addition is
read-only and fail-soft.

## Strengths

- **Clean selector boundary.** `deriveRoleStatus` is a pure
  `(roles, subAgents, now) → Map`, with the cool-down constant exported
  (`ROLE_COOL_DOWN_MS = 30_000`) and a sensible "active wins over
  recently-finished overlap" rule. Easy to test, easy to reason about,
  no React entanglement. 10 vitest cases cover idle/active/cool-down/
  error/case-insensitive/overlap. This is the right shape.
- **Fail-soft IPC.** `list_agent_roles` returns `Vec<String>` with
  empty-on-any-error semantics on the Rust side; `listAgentRoles` wraps
  with try/catch and returns canonical fallback; the store *also*
  defaults to the canonical 5 before the IPC resolves. Three layers of
  defense — the strip never renders fewer than 5. Matches AC15.
- **Design tokens honored.** No hardcoded colors in the new components;
  the kind tint flows via `--current-kind-color` inline custom property
  + `color-mix(... 10%, --bg-panel)` exactly as Designer locked. State
  palette uses `--agent-state-active/recently-finished/error/idle-ring`
  aliases. The 28 s + 2 s cool-down split is in the CSS transition
  (2000 ms linear) while the selector emits the boolean state — locus
  matches design spec verbatim.

## Issues

### Blocking

None.

### Non-blocking (file as nits / next iter)

1. **Dead CSS for `.main-agent-last-action`** in
   `src/replay/replay.css:895-948` — the JSX no longer renders this div,
   the testid is retired, and an absence assertion in
   `tests/sessionDetail.MainAgentStrip.test.tsx` enforces it; the
   `~55-line` ruleset (including the `@container (max-width: 720px)`
   hide rule) is now unreachable. Remove in a follow-up CSS sweep — not
   worth churning the diff now since QA's screenshot already proves the
   strip renders correctly.
2. **`void KIND_META` no-op in `deriveRoleStatus.ts:81`** — the
   selector imports `KIND_META` then explicitly silences the unused
   warning with `void KIND_META`. The selector doesn't actually need
   `KIND_META` (kind/label/color come from `deriveLastAction`); remove
   the import + the `void` line. Pure cosmetic, but it reads as a
   leftover from a refactor.
3. **Unused `nowMs` in `CurrentActionBlock` empty branch** — `nowMs` is
   computed at the top of the function (`now ?? Date.now()`) but only
   used in the non-empty render path. The empty branch returns before
   it's read. Trivially compilable, but moving the `Date.now()` call
   into the non-empty branch would avoid an unnecessary `Date.now()` on
   every empty-state re-render.
4. **`SubAgentRosterStrip` recomputes the status map on every `nowMs`
   tick** — `useMemo([roles, subAgents, nowMs])` invalidates whenever
   parent re-renders pass a new `now`. Because Dev hasn't introduced a
   `useNow()` hook yet (acknowledged in §Known Limitations), this is
   currently moot — `nowMs` only changes when the parent re-renders
   (which is when `subAgents` changes anyway). Worth re-examining once
   the 1 Hz tick lands so the memo dep stays useful.
5. **`role-card`'s `title` attribute leaks the action even in `idle`
   state** — line 101 of `SubAgentRosterStrip.tsx` sets
   `title={action ? ... : undefined}`. Because the selector now keeps
   `currentAction` populated even for `idle` roles (via
   `summarizeForCard(mostRecent.spans)` at the end of
   `deriveRoleStatus`), an idle card with a prior run will surface a
   tooltip describing an action that's no longer current. Spec says
   idle body shows em-dash; the tooltip should match. Easy fix; gated
   on `status.state !== 'idle'`.
6. **Hover/cursor mismatch with design spec** — `02-design.md §Hover
   behavior` calls for `cursor: default` and a tooltip via the existing
   `<Tooltip>` component on hover for `active/error/recently-finished`.
   The implementation uses the native `title` attribute (1.5 s browser
   delay) instead of the project's richer Tooltip — acceptable for
   iter-1 but worth flagging because Designer explicitly differentiated
   the two.
7. **CSS `line-clamp` standard property is present alongside the
   `-webkit-line-clamp` fallback** (good); however, no
   `display: -webkit-box` `+` `box-orient: vertical` fallback chain has
   been smoke-tested under Tauri's webview build mode for *both* the
   3-line clamp working AND the standard property silently overriding
   in the future. Worth a one-liner snapshot test if not already
   covered.

### Nits (cosmetic)

- `AgentDetail.tsx` passes `now={now ?? Date.now()}` to
  `SubAgentRosterStrip` but `now={now}` (undefined-pass-through) to
  `CurrentActionBlock`. Inconsistent ergonomics; one of them should
  win.
- `formatEndedBucket` and the "30+ DAYS AGO" sidebar grouping logic
  in `App.tsx` belong in a different feature (looks like
  flow-live-activity / sidebar work) and was lumped into this diff.
  Not this reviewer's blocker, but flag for the Lead: the diff includes
  cross-feature work the spec didn't claim.

## Spec ↔ Implementation alignment

| Spec section | Code locus | Notes |
|---|---|---|
| B1 — `<CurrentActionBlock>` (AC1–AC8) | `src/replay/CurrentActionBlock.tsx` + `replay.css §Current…Block` | Tight match. Tint formula, accent stripe, empty-state copy, `aria-live`, `data-testid`, 3-line clamp, `title` tooltip — all present. `data-kind="empty"` matches design. |
| B2 — `<SubAgentRosterStrip>` (AC9–AC15) | `SubAgentRosterStrip.tsx` + `deriveRoleStatus.ts` + `roleRoster.ts` + `ipc/roles.ts` + `lib.rs` | Match. `×N` cap at `×9+` implemented, canonical order via `orderRoster`, fail-soft IPC layered. State machine implemented in selector, CSS owns 2 s fade. |
| B3 — Strip slimmed, LAST removed | `MainAgentStrip.tsx` | Match. `LastActionBody` and `.main-agent-last-action` div removed from JSX; height drops 48→36 px in CSS. |
| AC15 fallback | three-layer (Rust empty Vec → IPC catch → store default) | Stronger than spec required. |
| AC17 above-the-fold | QA screenshot 01 confirms | Pass. |
| AC18 redesign ACs unaffected | 587/587 vitest green | Pass. |

## Design system compliance

- New tokens (`--agent-state-active/recently-finished/error/idle-ring`,
  `--kind-tint-current-action`, `--agent-cooldown-hold-ms`,
  `--agent-cooldown-fade-ms`) are referenced from CSS via `var(...)` —
  no baked literals.
- The pulsing dot reuses the existing `pulse-soft` keyframe (per
  Q-DESIGN-4); no new motion budget.
- One soft drift: the *card hover tooltip* uses native `title=` rather
  than the project's `<Tooltip>` component (see Issue 6). Native
  tooltip is consistent with `CurrentActionBlock` (which Designer
  explicitly approved as native), but Designer asked for the rich
  Tooltip on cards. Non-blocking.

## Architecture impact

`list_agent_roles` is a one-shot, read-only, fail-empty Tauri command
that walks `<cwd>/.claude/agents/*.md` and returns file stems. It is
small, well-scoped, and cleanly separated from the streaming-spans IPC.

**Recommend Lead add it to `ARCHITECTURE.md`** under an "Agent
discovery" subsection alongside `list_sessions` / `get_session_spans`.
Two reasons:
1. It is the **first IPC that reads project-config files** rather than
   session history, which is a new surface area worth documenting so
   future similar reads (e.g. `list_skills`, `list_commands`) follow
   the same fail-empty pattern.
2. Its **process-cwd dependency** is a known limitation (acknowledged
   in `03-tech.md`); explicit mention in ARCHITECTURE.md will keep the
   next dev from accidentally relying on it for project-scoped reads
   once the project-path concept lands.

The IPC is otherwise consistent with existing `#[tauri::command]` style
(`tracing::instrument` decorator, `String` return on error). Registered
correctly in `invoke_handler`.

## Test quality assessment

- Unit tests are **behavior-focused** (state transitions, cool-down
  boundary, ordering, fallback) rather than implementation-snapshots —
  good. The `case-insensitive role match` test is the kind of test you
  write because you found the bug (Dev mentions observing both
  `Designer` and `designer` in real spans). That's TDD bite.
- Component tests assert `data-testid`, `data-kind`, `data-state`,
  `aria-live`, `title`, count badge cap — all observable contract, no
  internal state introspection.
- `MainAgentStrip` test rewritten to assert *absence* of the LAST
  breadcrumb. This is the right way to lock in a deletion: future
  regressions surface immediately.
- E2E suite (22 tests) maps 1:1 to ACs with explicit AC labels in
  describe blocks. QA fixture exposes three scenarios (`empty`,
  `single-active`, `mixed`) — clean, reusable.
- **One gap noted by QA**: `prefers-reduced-motion` for the 2 s cool-
  down fade is verified by code-review only. Not blocking — the CSS
  rule is in place and the test pattern (Playwright emulated reduced-
  motion) is doable in a follow-up.

## Memory check

- ✅ Real Tauri-shell launch evidence: `screenshots/00-tauri-real-window-20260506-162802.png`
  (per `feedback_real_app_launch_qa`).
- ✅ No regressions reported in the existing test suite (587/587).
- ✅ The shipped code matches what's screenshotted (HOOK kind tint,
  5 idle cards, no LAST breadcrumb).

## Recommendations for follow-up

1. CSS sweep: remove dead `.main-agent-last-action` block (~55 lines
   in `replay.css`).
2. Tighten `deriveRoleStatus` imports (drop `KIND_META` + `void`).
3. Suppress `idle` card `title` tooltip when `state === 'idle'` to
   avoid surfacing stale action descriptions.
4. Implement `useNow()` 1 Hz tick (already in Dev's follow-ups) so
   cool-down decay is visible without a span push.
5. Replace cwd-based `list_agent_roles` with a session-scoped lookup
   once the project-path concept lands.
6. Commit Playwright `toHaveScreenshot()` baselines once kind-tint
   tokens stabilize across themes.
7. ARCHITECTURE.md: add an "Agent discovery" subsection describing
   `list_agent_roles` and the fail-empty IPC pattern for future
   project-config reads.
8. Consider whether the `SidebarTabs` / `formatEndedBucket` work in
   `App.tsx` belongs to a separate feature folder — it's stowed in
   this diff but isn't in `00-spec.md`.

---

**Sign-off**: APPROVE_WITH_NITS. Lead: please commit, write the
Obsidian digest, and file follow-ups #1–#7 against the next iter. The
two failure modes from the dogfood screenshot are credibly fixed in
the real shipped artifact.
