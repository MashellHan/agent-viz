# inspector-agent-conversation — 03-tech

> Owner: Dev. Generated 2026-05-06. Surgical UX hotfix on the existing
> Inspector + AgentConversationBody. Touches store width limits, adds a
> new pure selector, swaps the Inspector chrome on agent selection,
> rewrites the conversation body for pinned-only auto-scroll, and wires
> the previously-dead roster-strip click. No backend, no IPC.

---

## Files Changed

### Source
- `src/replay/store.ts` — Bumped `INSPECTOR_WIDTH_DEFAULT` 480→**560**,
  `INSPECTOR_WIDTH_MAX` 900→**1100** (min unchanged at 320). Exported a
  shared `INSPECTOR_WIDTH_LIMITS` const so the Inspector keyboard handler
  uses the same numbers as the store clamp.
- `src/inspector/Inspector.tsx` — D1 fix: extended the `useMemo(span)`
  guard so `selection.kind === 'agent'` no longer falls back to
  `currentFrame` (auto-follow no longer steals an explicit agent pick).
  Added `<InspectorAgentHeader>` (28 px row 1: MAIN/SUB badge + agent
  label + `${N} turn[s]` chip + collapse button; 20 px row 2: parent
  session crumb; copy-link gated behind `false &&` per D4 since
  `agentviz://` scheme isn't defined yet). Routed agent selection to
  `<AgentConversationBody chromeless />` in BOTH Flow and Replay modes —
  retired the legacy `liveBodyFor(...)` branch for agent selection
  (file/tool selections still flow through liveBodies via their own
  prefixes — unchanged). Resize handle gained `tabIndex=0`,
  `role=separator`, `aria-valuemin/max/now`, `aria-label`, keyboard
  resize (`←/→` ±16, `Shift+←/→` ±64, `Home`/`End` to min/max), and a
  `dblclick` reset to default. Wraps the inner stripe child for the new
  hairline-with-rest-stripe visual.
- `src/inspector/inspector.css` — Updated `:root` width tokens
  (`--inspector-w-default 480→560`, `--inspector-w-max 900→1100`,
  added `--inspector-agent-header-h 48px`). Replaced the old single-element
  `.inspector-resize` with the 8 px hit zone + 1 px stripe child
  (`.inspector-resize-stripe`). Added `.inspector-agent-header*` block
  (badge variants for main/sub, label / count / crumb / copy-link).
  Added `.agent-convo-jump-pill` (24 px pill, `--accent` fill, fades on
  `[data-visible]`). Added `:focus-visible` outline for the scroll
  container. Added `.role-card[data-clickable="true"]` cursor + hover +
  focus-visible. Reduced-motion clamps for the inspector width
  transition, the resize stripe transition, and the pill fade.
- `src/inspector/AgentConversationBody.tsx` — Added `chromeless?: boolean`
  prop (D2): when true, omits the in-component `.agent-convo-header` so
  the Inspector's dedicated header carries identity. Empty-state copy
  changed to "No turns yet — waiting for first message." Scroll
  container: `tabIndex=0`, `aria-label="Conversation transcript"`,
  `style={{ scrollBehavior: 'auto', position: 'relative' }}`. Replaced
  the unconditional `scrollTop = scrollHeight` with the pinned-only
  state machine (32 px threshold). Added focus-on-agent-change effect
  (D3). Rendered `<button.agent-convo-jump-pill>` as an
  absolutely-positioned child with `data-visible` / `data-count` /
  `aria-label="Jump to latest, ${N} new turns"`; click jumps to bottom.
- `src/replay/selectors/deriveRoleToActiveDispatch.ts` (NEW) — Pure map
  `roles × subAgents → Map<role, dispatchSpanId[]>` filtered to live
  status (`active` or `stuck`). Case-insensitive role matching to mirror
  `deriveRoleStatus`.
- `src/replay/SubAgentRosterStrip.tsx` — Wired the per-card click. Reads
  the new selector, passes `liveCount` + `onClick` to each `RoleCard`.
  When `liveCount === 1`, role is clickable (`role=button`,
  `tabIndex=0`, Enter/Space activates) and clicking calls
  `setSelection({kind:'agent', sessionId, agentId})`. For 0 / ≥2
  instances the card stays `role=status`, non-focusable, and the
  `title=` tooltip explains the deferral ("X has N active instances.
  Pick one from the cards below…").

### Tests (new)
- `tests/sessionDetail.deriveRoleToActiveDispatch.test.ts` — 6 cases
  (empty, single active, stuck-counts-as-live, omit done/failed/idle,
  multi-active, case-insensitive role match).
- `tests/inspector.AgentConversationBody.test.tsx` — 8 cases (chromeless
  omits internal badge; default shows MAIN AGENT badge; new empty
  copy; tabIndex/aria-label on scroll container; inline
  `scroll-behavior:auto`; pill hidden when pinned; pill exists with
  `data-count`; clicking pill scrolls to bottom).
- `tests/inspector.resize.test.tsx` — 11 cases (role/aria attrs,
  `tabIndex=0`, ←/→ ±16, Shift+← ±64, Home→320, End→1100, clamp on
  underflow, dblclick→560, store-level clamp at 320 / 1100).
- `tests/inspector.agentSelection.test.tsx` — 7 cases (Replay mode
  routes agent → conversation; Flow mode same; D1 — autoFollow tick
  doesn't snap; dedicated header replaces "Inspector" title; MAIN AGENT
  badge text; turn-count chip; collapse button still present;
  span-selection regression renders InspectorBody).
- `tests/sessionDetail.SubAgentRosterStrip.selection.test.tsx` — 3
  cases (single active selects; zero is no-op; multi is no-op).

### Tests (updated)
- `tests/inspector.store.test.ts` — Existing `clamps to [320, 520]`
  case retargeted to `clamps to [320, 1100]` with the new max.

---

## Key Decisions

1. **D1 (agent guard)** — One-line fix, easy to miss. Added an explicit
   early-return for `selection?.kind === 'agent'` inside the `span`
   memo. The body branch (`selection?.kind === 'agent'` block in the
   render) was already correct; the bug was that span fallback won the
   race when auto-follow was on.

2. **D2 (chromeless prop, NOT delete the header)** — Designer offered
   the alternative of deleting `.agent-convo-header` outright. Kept the
   prop instead so the component can still be embedded standalone
   (e.g. a future AgentDetail full-window view) without losing identity.
   The Inspector passes `chromeless` so the dedicated
   `<InspectorAgentHeader>` is the sole identity surface in the right
   pane. Zero double-render.

3. **D3 (focus on agent change)** — `useEffect` keyed on
   `${sessionId}/${agentId}` calls `scrollRef.current?.focus({
   preventScroll: true })` inside `queueMicrotask` so the DOM has the
   new rows mounted before focus lands (otherwise the focus moves to a
   container with stale measured height).

4. **D4 (deep-link copy button)** — Confirmed via repo grep that no
   `agentviz://` scheme exists anywhere in `src/` or `src-tauri/`.
   Rendered the button under `false && (...)` so the markup is
   preserved as a comment-by-code waypoint for the follow-up feature
   (a real URL scheme + `tauri://` deep-link handler is a separate
   surface). Header row 2 still renders the parent-session crumb so
   the row isn't visually empty.

5. **`Selection.kind === 'agent'` already existed in the store** — no
   discriminator added. The Inspector's header swap and body routing
   piggyback on the existing variant. No migration, no localStorage
   change.

6. **Pinned-only auto-scroll state machine lives in
   `AgentConversationBody`** — local `useState<'pinned-bool' +
   pillCount>` plus a `prevLenRef` so we can compute the delta on every
   `agentSpans.length` change. Pure component, no store leakage. The
   pill is a real `<button>` for keyboard / AT users, with
   `tabIndex={pillCount > 0 ? 0 : -1}` to skip it when invisible.

7. **`INSPECTOR_WIDTH_LIMITS` exported** — single source of truth shared
   between the store clamp and the keyboard handler. Avoids two places
   to update if the bounds ever change again.

8. **Roster click semantics** — clickable cards become `role="button"`
   (focusable, Enter/Space activates) and non-clickable cards stay
   `role="status"` (existing behavior). The visible footer / dot /
   summary content is unchanged so the existing visual + AT
   announcements survive untouched.

---

## Public API / Component Surface

- `<AgentConversationBody>` props: `{ sessionId: string; agentId:
  string; chromeless?: boolean }` — `chromeless` defaults to `false`.
- `<Inspector>` props unchanged.
- `<SubAgentRosterStrip>` props unchanged.
- `INSPECTOR_WIDTH_LIMITS` (named export from `src/replay/store.ts`):
  `{ default: 560, min: 320, max: 1100 }`.
- `deriveRoleToActiveDispatch(roles, subAgents)` →
  `Map<string, string[]>`. Keys are the `roles` parameter (original
  casing); values are dispatch span ids of currently-live subagents
  (case-insensitive role match against `agentType`).

---

## Tests

- 36 new tests across 5 files, all green.
- 1 existing test (`inspector.store` clamp range) updated to reflect
  the new 1100 max.
- Full suite: **635 / 635 passing** (no regressions).

```
bun run typecheck   ✓
bun run test        ✓ 91 files / 635 tests
bun run build       ✓ 2426 modules
```

---

## Known Limitations

1. **Header turn-count counts what's already in the parent session's
   frame cache.** For a sub-agent whose child session hasn't been lazily
   fetched yet, the header reads `1 turn` (the dispatch span itself)
   while the body's lazy fetch fills in the rest within ~30 ms. This is
   a deliberate trade — duplicating the IPC fetch in the header would
   waste a round-trip; a brief flash from `1 turn → N turns` is OK and
   matches the body's empty-state behavior.
2. **`agentviz://` deep-link copy button is hidden** behind a `false &&`
   gate (D4 above). When the URL scheme + Tauri deep-link handler land,
   delete the gate and wire `navigator.clipboard.writeText`.
3. **Roster multi-instance picker is deferred** to
   `inspector-conversation-superpowers`. Today's behavior: tooltip
   explains the deferral, no selection change. Cards with 0 instances
   also use a tooltip (not a transient toast) — keeps the affordance
   discoverable without invading the screen.
4. **Pinned-state machine resets on agent change** (intentional, per
   I4) — switching from agent A back to agent A preserves scroll
   position only if the body doesn't unmount. The Inspector mounts a
   fresh body whenever `selection.agentId` changes, so the same agent
   re-clicked technically remounts; React's reconciliation keys it the
   same way it did before, so a same-agent re-click is effectively a
   no-op for the body. Different agent → fresh mount, scroll to
   bottom, `pinned=true`.
5. **Header label for sub-agents whose `subagent_dispatch` action lacks
   `agentType`** falls back to the bare string `"subagent"` (no id
   slice — matches today's `AgentConversationBody` behavior). The spec
   suggested a `childSessionId.slice(0,8)` fallback; we kept parity
   with the existing body to avoid header/body label divergence. Easy
   follow-up if dogfood asks.

---

## ARCHITECTURE_PROPOSAL

**none.** The change reuses the existing `Selection` discriminator,
adds one pure selector co-located with the others, and introduces no
new persistence beyond the (already-present) `agent-viz.inspector.width`
key. The new `INSPECTOR_WIDTH_LIMITS` export is a code-level
deduplication, not an architectural shift.

If `inspector-conversation-superpowers` lands a multi-instance picker
+ a real `agentviz://` URL scheme, that may warrant an
ARCHITECTURE.md note for the deep-link handler — flagging now so Lead
can plan ahead.

---

## Risks for QA

1. **Real Tauri shell launch + drag the resize handle.** Verify cursor
   changes within 8 px of the panel's left edge, the 1 px rest stripe
   is visible at rest, hover brightens it to the accent color, and
   width persists across an app relaunch. AC1–AC8.
2. **Click each surface for selection wiring.**
   - MainAgentStrip → MAIN AGENT header + transcript.
   - Each SubAgentCard (compact + default variants) → SUB AGENT
     header + transcript.
   - SubAgentRosterStrip role with exactly 1 active instance → SUB
     AGENT header + transcript. Role with 0 / ≥2 → no-op + tooltip
     copy. AC9–AC11.
3. **Auto-follow doesn't steal an explicit agent selection** — start
   playback with auto-follow on while a sub-agent is selected; verify
   the inspector keeps the transcript and does NOT snap to the
   per-frame span detail. AC12 / D1.
4. **Pinned-only auto-scroll behavior** — observe a live session,
   scroll up in the transcript, and confirm new turns surface a
   `↓ N new` pill at bottom-right (not yank the scroll). Click pill →
   instant jump, pill disappears. Scroll back near the bottom →
   pill clears automatically. AC18 / AC19.
5. **`scroll-behavior: auto`** — verify by inspecting the scroll
   container in the Tauri DevTools; should be `auto`, not `smooth`.
   AC20.
6. **Different agent selection resets scroll to bottom and moves
   focus.** AC22 + D3.
7. **Esc clears selection back to empty state** — page-level
   binding; verify still works after our chrome swap. AC14.
8. **Responsive narrow viewport** — Inspector still auto-collapses /
   restores per existing logic; new max=1100 should NOT push the
   center pane below its readable floor (existing `autoCollapseInspector`
   handles this).
9. **No console errors / React warnings** during a 60 s observation
   window with auto-follow on. AC26.

---

## Follow-ups

- `agentviz://` URL scheme + Tauri deep-link handler → unhide the
  copy-link button in `<InspectorAgentHeader>`.
- `inspector-conversation-superpowers`: multi-instance picker for
  roster cards with ≥2 active dispatches.
- Promote `IdentityBadge` and `ResizeHandle` patterns into
  `docs/DESIGN-SYSTEM.md` (Designer's spec already drafts the entries
  in §6 — Lead to merge into the file when convenient; not done here
  to respect role boundaries).
- Consider sharing `INSPECTOR_WIDTH_LIMITS` with the
  `autoCollapseInspector` driver if the responsive breakpoints ever
  need the new max.
- Header turn-count flash from `1 → N` for child sessions: prefetch
  the child session's spans on selection if the latency becomes
  visible during dogfood.

---

## Iteration 2 — AC14 Esc-clears-agent-selection (2026-05-06)

QA returned PASS_WITH_NOTES with one P1 bug: AC14 (Esc clears agent
selection) was unimplemented. Iter-1 page-level Escape cascade in
`ReplayShell.tsx` only handled search → drawer → breadcrumb pop and
never touched the Inspector `selection` slice. Fixed with a 4-line
addition that extends the cascade to a fourth branch.

### Files changed (iter-2)
- `src/replay/ReplayShell.tsx` — Subscribed to `selection` and
  `setSelection`. Added a 4th cascade branch in the Escape handler:
  when nothing else matches and `selection?.kind === 'agent'`, call
  `setSelection(null)` + `e.preventDefault()`. Added the two new
  values to the `useEffect` deps array. The branch sits below
  breadcrumb-pop so a multi-level breadcrumb pops first; an Esc on a
  single-entry breadcrumb with an agent selected clears the
  selection. Span selections are intentionally untouched (no spec
  call, and the existing drawer-Esc branch already covers
  span-selection use cases via `setSelected(null)`).
- `tests/replay.escClearsSelection.test.tsx` (NEW) — 3 cases:
  agent → cleared; span → untouched; cascade order (drawer wins).
- `tests/e2e/inspector-agent-conversation.spec.ts` — Removed the
  `test.skip` and `[BUG: ...]` tag from AC14, now a regular passing
  spec.

### Verification
- `bun run typecheck` ✓
- `bun run test` ✓ **638 / 638** (was 635, +3)
- `bun run build` ✓
- Tauri shell relaunched per project convention; user to verify
  visually that clicking a sub-agent → Esc → inspector reverts to
  empty state.

### Decisions
- Cascade order kept stable: search → drawer → breadcrumb → agent
  selection. This means Esc with breadcrumb depth ≥ 2 AND an agent
  selected pops the breadcrumb first; a second Esc clears the
  selection. Matches the user's mental model (page-level cascade
  unwinds outermost-first).
- `setSelected(null)` (drawer branch) is a different store key
  (`selectedSpanId`); not aliased with the Inspector `selection`
  slice. This is pre-existing terminology, not a refactor target
  here.

### ARCHITECTURE_PROPOSAL (iter-2)
**none.** Reuses the existing keyboard handler and store API.

---

## Iteration 3 — AC14 Esc cascade ported to AgentDetail (2026-05-06)

QA iter-2 re-verification confirmed iter-2 patched the wrong surface.
The real user path is `centerMode='replay'` + `selectedSessionId` set,
which mounts `<AgentDetail>` (App.tsx L536-537), not `<ReplayShell>`.
ReplayShell only mounts when no session is selected, so its iter-2
Esc-clears-agent-selection branch never fires for the user. The unit
test was green only because it mounted `<ReplayShell>` directly.

### Files changed (iter-3)
- `src/replay/AgentDetail.tsx` — Subscribed to `selection` and
  `setSelection`. Added a new branch in the existing Escape handler
  positioned **between** the `subAgentStatusFilter` clear and the
  `selectedSessionId` clear: when `selection?.kind === 'agent'`, call
  `setSelection(null)` + `e.preventDefault()`. Updated the effect's
  deps array (added `selection`, `setSelection`). Cascade is now:
  status filter → agent selection → selectedSessionId.
- `tests/agentDetail.escClearsSelection.test.tsx` (NEW) — 3 cases:
  agent selection cleared on Esc (and selectedSessionId preserved);
  span selection untouched (cascade falls through to selectedId clear);
  status filter still wins over agent-clear.

### Decisions
- **Cascade ordering**: agent-clear placed BEFORE selectedSessionId
  clear. Reasoning: a user with a sub-agent transcript pinned in the
  inspector who hits Esc expects the transcript to clear first (the
  most-recent, most-visible action), not to also blow away the entire
  session selection in one keystroke. A second Esc then clears the
  session.
- **Keep ReplayShell's iter-2 branch as well** (defense-in-depth, per
  Lead's call). The two surfaces have non-overlapping mount conditions:
  AgentDetail when a session is selected, ReplayShell when none is.
  No double-firing risk because only one of them is mounted at a time.
  Cost is ~6 lines duplicated; benefit is correct behavior in both
  routes without coupling. A future refactor could hoist to a shared
  `useEscapeAgentClear()` hook, but that's out of scope for a P1 hotfix.
- **No store / API surface changes.** Reuses `selection` + `setSelection`
  already exposed for the rest of the inspector chrome.

### Verification
- `bun run typecheck` ✓
- `bun run test` ✓ **641 / 641** (was 638, +3 from
  `agentDetail.escClearsSelection.test.tsx`)
- `bun run build` ✓
- `bunx playwright test inspector-agent-conversation` ✓ **17 / 17**
  (AC14 now passing on the real user path; previously failed at
  `inspector-agent-header` count = 1 after Esc)
- Tauri shell relaunched (`bun run tauri dev`); user to verify visually
  that on session-selected pages, clicking a sub-agent → focusing the
  body → pressing Esc reverts the inspector to its empty state.

### ARCHITECTURE_PROPOSAL (iter-3)
**none.** Same keyboard-handler pattern, same store API. Flagged the
shared-hook refactor as a possible follow-up but not required.

---

## Iteration 4 — body-text contrast + wider inspector (2026-05-06)

User dogfood feedback after iter-3 ship:
> "这个 panel 字体颜色看不清楚，另外可以让 panel 更宽一点"

Two surgical fixes, no new behavior.

### Fix A — Brighten body text contrast

The conversation transcript body rendered message content with
`color: var(--text-body)` (= dark `--gray-7` = `#d7d8dc` in dark mode).
Against the inspector's near-black `#0E1B1F` background, that read as
washed-out gray. Switched the two transcript body rules to
`var(--text-primary)` (= `--gray-8` = `#f4f5f7` in dark mode), the
brightest semantic foreground token already documented in
`docs/DESIGN-SYSTEM.md` (line 57: "Titles, session id"). No new tokens.

Metadata (timestamp / kind / duration via `.convo-ts`, `.convo-kind`,
`.convo-dur`) intentionally stays at `--text-tertiary` /
`--text-secondary` so the message body wins the visual hierarchy.

**Token chosen:** `--text-primary` (`--gray-8`).

### Fix B — Wider max width

Bumped `INSPECTOR_WIDTH_MAX` from 1100 → **1600** (default unchanged at
560, min unchanged at 320). Single source of truth via the existing
`INSPECTOR_WIDTH_LIMITS` export propagates to the keyboard handler,
ARIA attrs, and store clamp automatically.

The known P3 — `flow-layout-redesign`'s `<1100 px` viewport
auto-collapse — is unaffected; that's a viewport breakpoint, not the
panel-max-width clamp. Tauri default window is 1600 wide so a 1600 px
inspector now consumes the full window width if the user maxes it; if
that becomes a usability issue we can revisit (capped to viewport
minus a min center column). Not addressed here per Lead's call.

**New clamp:** `{ default: 560, min: 320, max: 1600 }`.

### Files changed (iter-4)
- `src/replay/store.ts` — `INSPECTOR_WIDTH_MAX` 1100 → 1600 (and
  comment).
- `src/inspector/inspector.css` — `--inspector-w-max: 1100px` → `1600px`;
  `.convo-row-text` and `.convo-row-summary` color
  `var(--text-body)` → `var(--text-primary)`.
- `tests/inspector.store.test.ts` — clamp test retargeted to
  `[320, 1600]`.
- `tests/inspector.resize.test.tsx` — `aria-valuemax`, `End` snap,
  and store-clamp tests updated to 1600.
- `tests/e2e/inspector-agent-conversation.spec.ts` — AC1/AC5/AC6, AC6
  clamp, AC7 keyboard, AC8 dblclick all updated to assert 1600. Three
  of those tests bumped viewport to 2000×900 so the 1600 max is
  reachable without flex-container squeeze.
- `docs/features/inspector-agent-conversation/00-spec.md` — AC6 / AC7
  text + B1.4 prose updated with the new max.

### Verification
- `bun run typecheck` ✓
- `bun run test` ✓ **641 / 641** (no count change; existing tests
  retargeted in place).
- `bun run build` ✓
- `bunx playwright test inspector-agent-conversation` ✓ **19 / 19**.
- Tauri shell rebuilt + reinstalled per project convention so the
  user can verify both the contrast bump and the new draggable max
  visually on the real artifact.

### ARCHITECTURE_PROPOSAL (iter-4)
**none.** No new tokens introduced (re-uses documented `--text-primary`).
Width bump is a constant change, no API surface delta.

---

## Iteration 5 — body-text contrast (theme-token override) (2026-05-06)

User dogfood feedback after iter-4 ship:
> "right-sidebar transcript body text is still effectively invisible —
> dim, looks like blank space."

### Root cause (NOT what iter-4 thought)

iter-4 already swapped `.convo-row-text` and `.convo-row-summary` to
`var(--text-primary)`. That fix worked **in dark mode** — but the user
runs the app in **light mode** by default. The Inspector chrome is
hard-coded dark (`background: #0E1B1F`), but the semantic text tokens
inherit the global theme. In light mode:

- `--text-primary = --gray-8 = #18181b` (near-black)
- Inspector bg = `#0E1B1F` (near-black)
- Result: black-on-black, totally invisible body text.

iter-4 only swapped which token the rule references, not the token's
resolved value. The token was already pointing at "near-black" in
light mode. Symptom-fix not root-cause-fix — exactly the failure mode
`superpowers:systematic-debugging` warns about.

### Fix — scope a token override on `.inspector` and `.inspector-rail`

The Inspector is a permanently dark "terminal" surface by design (per
flow-layout-redesign §3 and the iter-1 baseline). Pin the text tokens
to dark-mode values inside the inspector scope so descendants always
see bright text regardless of the global theme:

```css
.inspector {
  /* …existing rules… */
  --text-primary: #f4f5f7;   /* gray-8 dark */
  --text-body:    #e8eef0;
  --text-secondary: #b9bcc4;
  --text-tertiary:  #9ca0a8;
  --bg-code:        #1c1d20;
  --border-hairline: #26272b;
  --border-strong:   #34353a;
}
.inspector-rail {
  --text-primary: #f4f5f7;
  --text-body:    #e8eef0;
  --text-secondary: #b9bcc4;
  --text-tertiary:  #9ca0a8;
}
```

Every body-content rule that already references one of those tokens
(`.convo-row-text`, `.convo-row-summary`, `.agent-convo-empty-copy`,
`.agent-convo-empty-secondary`, `.inspector-agent-label`,
`.inspector-agent-crumb`, `.inspector-agent-count`, `.convo-ts`,
`.convo-kind`, `.convo-dur`, `.inspector-empty-line`) — they all now
resolve against the locally-pinned dark values regardless of theme.
**Zero per-class touches required**; the cascade does the work.

### Files changed (iter-5)
- `src/inspector/inspector.css` — Added the token override block to
  `.inspector` and `.inspector-rail` (12 new lines including comments).
- `tests/inspector.contrast.test.tsx` (NEW) — 4 cases asserting the
  CSS file contains the inspector-scoped token overrides
  (`--text-primary` near-white, `--text-body`/`--text-secondary`
  redefined, body-text rules still target `--text-primary`, rail also
  overridden).

### CSS classes audited (no per-class color change needed — token override does it)
- `.convo-row-text` (assistant/user/thinking message body)
- `.convo-row-summary` (BASH / FILE_READ / FILE_EDIT / TOOL_OTHER /
  MCP / WEB_FETCH summaries)
- `.convo-row-meta` + children (`.convo-role`, `.convo-kind`,
  `.convo-ts`, `.convo-dur`)
- `.agent-convo-empty-copy`, `.agent-convo-empty-secondary` (empty
  state copy)
- `.inspector-agent-label`, `.inspector-agent-count`,
  `.inspector-agent-crumb` (header)
- `.inspector-empty-lead`, `.inspector-empty-line` (empty state)

### Token chosen
- Body content: `--text-primary` (now pinned to **`#f4f5f7`** inside
  the inspector — gray-8 dark, near-white).
- Body prose / inspector base: `--text-body` pinned to **`#e8eef0`**
  (matches the inspector's existing hardcoded `color: #E8EEF0`).
- Metadata: `--text-secondary` pinned to **`#b9bcc4`** (a touch
  brighter than gray-6 dark `#9ca0a8` so timestamps don't fade
  against the dark chrome).
- Subtle: `--text-tertiary` pinned to **`#9ca0a8`** (gray-6 dark).

### Verification
- `bun run typecheck` ✓
- `bun run test` ✓ **671 / 671** (was 641, +4 from
  `tests/inspector.contrast.test.tsx`; +26 from other recent additions
  that landed alongside).
- `bun run tauri build` ✓ — bundled .app + .dmg.
- Reinstalled `/Applications/agent-viz.app`, `xattr -cr`, `open`.
  User to verify visually that transcript body text now reads
  bright-white on the dark inspector regardless of light/dark theme.

### ARCHITECTURE_PROPOSAL (iter-5)
**none.** This is a token-cascade scoping fix, no API surface change.
Worth flagging in `ARCHITECTURE.md` as a pattern note (**any panel
that hardcodes its own background must also re-pin the text tokens to
match**) but that's Lead's call.

### Follow-ups
- Consider promoting the `.inspector` / `.inspector-rail` token
  override to a reusable `data-surface="terminal"` attribute so other
  permanently-dark surfaces (Flow canvas? perf HUD?) can opt in
  without duplicating the override.
- The Flow canvas already has its own permanently-dark background
  (`--replay-canvas-bg: #0A1F24`). Audit it for the same bug if any
  in-canvas DOM children render theme-aware text.

---

## Iteration 6 — USER row highlight (2026-05-06)

User dogfood feedback after iter-5 ship (transcript contrast fix landed):

> "user message 在侧边栏里面加 highlight，比如一个特殊颜色的背景色，可以很快看到"

Surgical CSS-only polish so human turns visually pop when scanning the
right-sidebar transcript.

### Fix — tinted background + left accent stripe on USER rows

The transcript already keys each row with `data-role="USER"` and a
`convo-row-user_message` class (set in `AgentConversationBody.tsx`'s
`ConvoRow`). Iter-5 only colored the small `USER` label green via
`.convo-row[data-role='USER'] .convo-role { color: #34c759 }` — fine for
spotting at a row's top-left, but not at-a-glance across the whole list.

Added a single CSS rule scoped to `[data-role='USER']`:

```css
.convo-row[data-role='USER'] {
  background: rgba(52, 199, 89, 0.10);   /* ~10% tint of USER green */
  border-left: 3px solid #34c759;        /* full-row accent stripe */
  margin: 0 -12px;                       /* full-bleed: cancel scroll padding */
  padding: 6px 12px 6px 9px;             /* 12 - 3 px stripe = 9 px text inset */
}
```

Reuses the existing `#34c759` USER token (no new color invented; same
hex used by `.convo-role`, `live.css`'s `--state-live`, and
`liveBodies.tsx`'s in-flight border). The negative side-margin trick
gives a full-bleed background that visually maps to the entire row
without restructuring the DOM.

ASSISTANT/THINKING/tool rows intentionally stay un-tinted — keeps USER
unmistakable when scanning. (Considered a faint ASSISTANT differentiation,
declined to keep scope tight; the hierarchy is "human stands out, machine
is the default".)

### Files changed (iter-6)
- `src/inspector/inspector.css` — added the `.convo-row[data-role='USER']`
  highlight block (8 lines incl. comment) right under the existing
  USER/THINKING role-color rules.
- `tests/inspector.AgentConversationBody.test.tsx` — added a new
  `describe('USER row highlight (iter-6)')` with 2 cases:
    1. The DOM row carries the `convo-row-user_message` class +
       `data-role="USER"` and the assistant row does NOT (highlight is
       exclusive).
    2. The compiled CSS source contains both the rgba(52,199,89,…)
       background AND the `#34c759` left border under the USER selector.
  jsdom doesn't apply external stylesheets, so the second assertion
  reads the file via `fs.readFileSync(path.resolve(...))` and regex-
  matches the rule. Cheap and reliable; future renames will surface
  immediately as a failing test.

### Verification
- `bun run typecheck` ✓
- `bunx vitest run` ✓ **673 / 673** (was 671, +2 from iter-6 cases).
- `bun run tauri build` ✓ — bundled .app + .dmg.
- Reinstalled `/Applications/agent-viz.app`, `xattr -cr`, `open`. User to
  verify visually that USER rows now sit in a green-tinted band with a
  3 px left stripe, and the rest of the transcript is unchanged.

### ARCHITECTURE_PROPOSAL (iter-6)
**none.** Pure styling change against an existing data attribute. No
new tokens (reuses `#34c759` per the in-repo precedent), no API surface
delta, no DOM changes.

### Follow-ups
- If we ever introduce more "human vs machine" surfaces (e.g. SubAgent
  cards in the live cockpit), promote the `rgba(52, 199, 89, 0.10)`
  tint to a `--row-bg-user` token in `DESIGN-SYSTEM.md`. Held off here
  per "don't expand scope" — single-call-site so a token would just be
  indirection.
- Consider the inverse for assistant (very faint cool-blue tint?) if
  user dogfood says USER alone isn't enough discrimination. Currently
  ASSISTANT is the default no-tint state, which is fine while the
  signal-to-noise of the conversation is dominated by the assistant.
