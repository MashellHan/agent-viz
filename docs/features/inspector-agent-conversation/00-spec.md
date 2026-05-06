# inspector-agent-conversation — 00-spec

> Owner: PM. Generated 2026-05-06. Source: user dogfood feedback (verbatim,
> Chinese) on the Replay-page Inspector (right column) shipped through
> `flow-layout-redesign` / `replay-page-refactor-v2` / `replay-two-tier-layout`.
> Surgical UX hotfix on the existing `Inspector` + `AgentConversationBody`
> components. No backend, no new IPC.

---

## Problem

The right-column Inspector on the Replay page has three concrete failures
that, together, neutralize a panel that should be the page's secondary hero.

### Failure 1 — Width control feels broken; default is unreadable

`src/inspector/Inspector.tsx` mounts a 4 px-wide drag handle
(`.inspector-resize`) at `left:-2px` of an `aside` whose width is driven by
`useReplayStore.inspectorWidth` (default **480 px**, min 320, max 900,
persisted at `agent-viz.inspector.width`). The handle math is correct for a
right-anchored panel (`delta = startX - clientX`). But two things kill it on
the user's actual Tauri window:

1. The **hit area is 4 px wide** and visually invisible until hover paints
   `rgba(accent, 0.4)`. With `cursor: col-resize` only triggering inside
   that thin strip, users sweep past it; they conclude "调整无效" because
   they never actually grabbed the handle.
2. **480 px default is too narrow** for the new `agent-convo-scroll` body,
   which renders 12 px monospace conversation rows with `padding: 8px 12px
   16px` and a 2-column `convo-row-meta` header. A typical assistant turn
   wraps 3-4× before being readable. Users with 2560-wide displays see the
   panel as a sliver.

The handle works mechanically when grabbed — `setInspectorWidth` clamps and
persists to `localStorage` — but the affordance is invisible and the
default sits below the content's readability floor.

### Failure 2 — Role of the panel is unclear

The Inspector currently presents three different bodies depending on
selection kind, with no header signal of which one is showing:

- `selection.kind === 'span'` → `<InspectorBody>` (kind-tinted card +
  `NodeBody`). Was the v0.4.1 ship.
- `selection.kind === 'agent'` + `mode === 'flow'` → `liveBodyFor(agentId)`
  (small live-status synopsis).
- `selection.kind === 'agent'` + `mode === 'replay'` →
  `<AgentConversationBody>` (terminal-style conversation scrollback).
- otherwise → `<InspectorEmpty>` (mouse-pointer glyph + "Click any node…").

The user's verbatim ask:

> 点击 Replay 页面的主 agent 或者 sub agent 之后,可以展示出来对应 agent 的
> 对话历史内容,可以上下滑动 就像看 terminal 一样。不考虑动画,直接展示到
> 最新的内容就行

Translation: clicking a main-agent or sub-agent in Replay should make the
right column show that agent's full conversation history, terminal-style,
auto-scrolled to the latest. The component to do this
(`AgentConversationBody`) **already exists** and already auto-scrolls (see
`src/inspector/AgentConversationBody.tsx` line 76-80). The failure is
discoverability and wiring:

- Clicks on `<MainAgentStrip>`, `<SubAgentRosterStrip>`, and individual
  `<SubAgentCard>` rows do not consistently call
  `setSelection({kind:'agent', sessionId, agentId})`. Audit needed.
- The panel's header reads a generic "Inspector" + breadcrumb, with no
  indication that the body below is a conversation transcript.

### Failure 3 — No main-vs-sub label

The user explicitly asks: "要标注一下是主 agent 还是 sub agent". Today
`AgentConversationBody` does render an internal header badge (`MAIN AGENT`
/ `SUB AGENT`, see line 86-89), but:

- It sits **below** the global Inspector header, so the eye reads
  "Inspector" first and the badge second.
- The badge label for sub-agents is `subagent · ${agentType}` which is
  correct in spirit but loses prominence next to the giant gray
  "Inspector" title above it.
- For main vs. sub, color is the only differentiator (blue vs. purple).
  No persistent positional or typographic hierarchy.

---

## User & Use Case

**Persona.** Solo developer running the agent-viz harness against a real
Claude Code session with a main agent + N Task sub-agents. macOS Tauri
window at 1440-2560 px wide. Mouse user. Has the Replay tab open and just
clicked one of nine sub-agent cards in the rollup.

**Scenario.** User sees the sub-agent card highlight, glances right
expecting the panel to fill with that sub-agent's conversation, can't tell
from the header what's showing, drags what they think is the panel edge,
nothing happens, gives up, scrolls the page.

**Target end-state.** Same click → panel fills with a clearly-labeled
"SUB AGENT · designer" header (or "MAIN AGENT · main session"), terminal-
style scrollback below, auto-scrolled to the latest turn. User grabs a
visible 8 px-wide handle on the panel's left edge, drags left, panel
widens, width persists to next launch.

---

## Proposed Behavior

### B1 — Working, discoverable resize

1. Resize handle hit area widens to **8 px** (visual width 2 px, with
   transparent padding extending the grab zone). On hover the visible
   stripe brightens to the accent color at 60% opacity for affordance.
2. `cursor: col-resize` applied across the full 8 px hit area, not just
   the 2 px stripe.
3. Handle is `aria-orientation="vertical"`, focusable, and supports
   keyboard resize (`←`/`→` = ±16 px, `Shift+←`/`Shift+→` = ±64 px,
   `Home`/`End` = min/max). Defers to existing `setInspectorWidth`
   clamping (320-900 px).
4. Default width raised from **480 px → 560 px**. Min stays 320; max
   raised from 900 → 1100 (iter-1) → **1600** (iter-4, user feedback
   "panel 更宽一点") to accommodate large displays.
5. Width continues to persist to `localStorage` under
   `agent-viz.inspector.width` (keep existing key, no migration needed).
6. Double-click on the handle resets to the new 560 px default.

### B2 — Selection wiring (the missing plumbing)

Audit and ensure every agent-clickable surface on the Replay page calls
`setSelection({kind:'agent', sessionId, agentId})`:

- `<MainAgentStrip>` body → `agentId: 'main'`
- `<SubAgentCard>` (in `SubAgentCardList`) → `agentId: <dispatchSpanId>`
- `<SubAgentRosterStrip>` role cards → if a single active instance exists
  for that role, select it; if multiple, no-op (deferred to the
  `inspector-conversation-superpowers` follow-up).
- Selection persists across the auto-follow tick and the playhead so the
  Inspector doesn't snap back to "current span" once the user picks an
  agent.

Selection visual feedback: clicked card receives `aria-selected="true"` +
1 px accent left-border. Already present on `SubAgentCard`; verify
`MainAgentStrip` and `SubAgentRosterStrip` have parity.

### B3 — Conversation as the primary view when an agent is selected

When `selection.kind === 'agent'`:

1. The `<InspectorEmpty>`, `<InspectorBody>`, and the live-mode
   `liveBodyFor(...)` branch are bypassed in **both** `mode === 'flow'`
   and `mode === 'replay'`. Single behavior: conversation scrollback.
   (Out of scope: re-evaluating Flow's live body. That can be a
   `flow-inspector-live-mode` follow-up.)
2. The Inspector's existing chrome header (44 px "Inspector" + breadcrumb)
   is **replaced** with a dedicated agent-conversation header when an
   agent is selected:
   - Row 1: kind badge (`MAIN AGENT` blue / `SUB AGENT` purple) +
     agent label (`main session` or `subagent · ${agentType}` or
     `subagent · ${childSessionId.slice(0,8)}` if no agentType) +
     turn-count chip (`${spans.length} turns`).
   - Row 2: small subtitle with parent session name (breadcrumb tail) +
     copy-link button (copies a deep link to this agent within the
     session) + collapse arrow.
3. Body is the existing `AgentConversationBody` component, untouched
   except for: scroll container gets `scroll-behavior: auto` (no smooth
   animation, per user request), and the empty state copy becomes "No
   turns yet — waiting for first message." instead of "No spans for this
   agent yet."
4. Auto-scroll to bottom on new turns is preserved (already implemented,
   line 77-80). `scrollTop = scrollHeight` runs on every `agentSpans.length`
   change — this is correct behavior, no animation, jumps direct.

### B4 — Span selection still works

When `selection.kind === 'span'`, the existing `InspectorBody` (kind card
+ NodeBody + actions + context peek) renders unchanged. The two views
swap based on selection kind; neither is a permanent mode. Switching
between them does not lose scroll position **within the same selection**
(if you re-select the same agent, scroll stays at bottom; if you select
a different agent, scroll resets to bottom).

### B5 — Empty state when nothing is selected

Unchanged — the `<InspectorEmpty>` mouse-pointer + "Click any node, lane,
or agent card to see details. Or hit Space to play." remains. We do not
auto-default to the main agent's conversation; that would surprise users
who expect Inspector to follow their click.

### B6 — Behavior when the selected agent has no messages yet

`AgentConversationBody` already handles `agentSpans.length === 0` with a
muted "No spans for this agent yet" line (rewritten in B3). Header still
shows the badge + label + `0 turns` chip so the panel's identity is
obvious even on an empty agent.

---

## Acceptance Criteria

QA verifies each on the real Tauri shell against a real session that
contains a main agent + ≥3 sub-agents.

### Resize (B1)
- [ ] **AC1** Hovering anywhere within 8 px of the panel's left edge
  shows `cursor: col-resize`. Verified visually + via DOM inspector.
- [ ] **AC2** Click-and-drag the left edge leftward widens the panel
  smoothly; drag rightward narrows it. No jump, no jitter.
- [ ] **AC3** Release ends the drag; panel stays at the released width.
- [ ] **AC4** Width persists across app relaunch. Set width to 720,
  quit Tauri, relaunch, panel reopens at 720 (within ±2 px).
- [ ] **AC5** Default width on first run (cleared `localStorage`) is
  560 px, not 480.
- [ ] **AC6** Width clamps at 320 (min) and 1600 (max, iter-4). Drags past
  bounds are absorbed silently.
- [ ] **AC7** Keyboard resize: focus the handle, `→` widens by 16 px,
  `Shift+→` by 64 px, `Home` snaps to 320, `End` to 1600.
- [ ] **AC8** Double-click on handle resets to 560 px.

### Selection wiring (B2)
- [ ] **AC9** Click main-agent area in `<MainAgentStrip>` → Inspector
  shows MAIN AGENT conversation. Card receives `aria-selected="true"`.
- [ ] **AC10** Click any `<SubAgentCard>` in `SubAgentCardList` →
  Inspector shows SUB AGENT conversation for that exact dispatch.
- [ ] **AC11** Click a `<SubAgentRosterStrip>` role card with exactly
  one active instance → Inspector shows that sub-agent. With zero or
  multiple instances → no-op (no selection change), and a tooltip
  explains the deferral.
- [ ] **AC12** Selection survives the play tick. With auto-follow on
  and play running, the Inspector keeps showing the agent's conversation
  rather than snapping to the current span.
- [ ] **AC13** Clicking a node on the Flow canvas while an agent is
  selected switches the Inspector back to the span detail view.
- [ ] **AC14** Pressing `Esc` while an agent is selected clears the
  selection and returns to `<InspectorEmpty>`.

### Conversation view (B3)
- [ ] **AC15** Header row 1 shows a colored badge `MAIN AGENT` (blue)
  or `SUB AGENT` (purple), the agent label, and a `${N} turns` chip.
  Badge and label are above-the-fold without scrolling.
- [ ] **AC16** Header row 2 shows the parent session name (breadcrumb
  tail) and a copy-link icon button. Collapse arrow on the far right.
- [ ] **AC17** Body renders one row per span in chronological order.
  Roles `USER` (green), `ASSISTANT` (blue), `THINKING` (orange) are
  visually distinct. Tool spans render with kind label + summary +
  duration.
- [ ] **AC18** New turns appended to the agent (live mode) auto-scroll
  the container to the bottom **without animation**. Verified by
  appending a synthetic span and observing `scrollTop === scrollHeight`
  after the next paint.
- [ ] **AC19** User can scroll up to read history. Auto-scroll only
  fires when the user is already pinned to the bottom (within 32 px).
  If the user has scrolled up, new turns do **not** yank them back —
  instead, a small "↓ N new" pill appears at the bottom-right; click
  jumps to bottom. (This is a small refinement of today's blanket
  auto-scroll behavior; if Designer prefers strict-always-jump per the
  user's literal "直接展示到最新的内容", flip back to that and remove
  the pill. See Open Question Q1.)
- [ ] **AC20** `scroll-behavior: auto` on the scroll container — no
  smooth animation. Programmatic scroll jumps instantly.
- [ ] **AC21** Empty agent (`agentSpans.length === 0`) shows header
  with `0 turns` and body copy "No turns yet — waiting for first
  message."
- [ ] **AC22** Selecting a different agent resets scroll to the bottom
  of the new agent's transcript.

### Span view preservation (B4)
- [ ] **AC23** With `selection.kind === 'span'`, the existing
  kind-tinted card + NodeBody + actions + context peek render
  unchanged. No regressions in the span-detail view.
- [ ] **AC24** Toggling between span and agent selection does not
  flicker layout, double-mount the body, or lose Inspector width.

### Cross-cutting
- [ ] **AC25** Real Tauri shell launch + screenshot on the user's
  reference session (≥1 main + ≥3 sub-agents). Hero screenshot shows
  the panel at 720 px with a sub-agent's transcript and the SUB AGENT
  badge clearly visible above the fold.
- [ ] **AC26** No console errors, no React warnings, no layout shift
  during a 60-second observation window with auto-follow on.

---

## Out of Scope

Explicitly deferred so PM / Designer / Dev don't drift:

1. **Synced playhead ↔ conversation.** Clicking a turn in the
   conversation does not jump the Replay scrubber to that frame. (10×
   feature, tracked in Later.)
2. **Search inside the conversation.** No `Cmd+F` over transcript.
3. **Filtering by role / kind.** No assistant-only / tool-only toggle.
4. **Pop-out / dedicated full-window view.** Inspector stays in-place.
5. **Inline diff for `file_edit` actions inside the scrollback.** Today
   they render as a one-line summary; deep diff stays in the span view.
6. **Re-evaluating Flow mode's `liveBodyFor` synopsis.** When agent
   selected, conversation wins in Flow too — but the legacy
   live-status body for non-agent selections is untouched.
7. **Width persistence per-session vs. global.** This iter persists
   **per-app** (single localStorage key). Per-feature or per-session
   width is tracked as a follow-up if real users ask.
8. **Touch / tablet drag handle behavior.** Mouse only this iter.
   Tauri on macOS desktop is the only target.
9. **Roster card click when multiple instances exist.** Returns no-op
   + tooltip; multi-instance picker is the
   `inspector-conversation-superpowers` follow-up.

---

## Open Questions

For Designer:
- **Q-DESIGN-1 (auto-scroll vs. pinned-only)** — User said "直接展示到
  最新的内容". Strictest reading: always jump to bottom on append. AC19
  proposes the slightly smarter pinned-only-with-pill pattern (matches
  Linear, Slack, terminal apps). Designer decides; if strict, drop the
  pill and AC19 becomes "always jumps".
- **Q-DESIGN-2 (badge prominence)** — Should the MAIN/SUB badge stay a
  small chip in row 1 or become a full-width tinted strip across the
  top of the body (like a breadcrumb of identity)? Test both in the
  02-design pass.
- **Q-DESIGN-3 (handle visual)** — Two options: (a) hairline that
  brightens on hover (current style, 2 px visible / 8 px hit), or (b)
  a Mac-Finder-style 3-dot grip glyph anchored at vertical center.
  (a) wins on minimalism, (b) wins on discoverability for this
  specific user who reported "调整无效".

For Dev:
- **Q-DEV-1 (selection on roster strip)** — Where does the lookup
  `role → activeDispatchSpanId` live? Suggest a new selector
  `src/replay/selectors/deriveRoleToActiveDispatch.ts` that returns
  `Map<role, dispatchSpanId[]>`. If exactly one entry, click selects;
  else no-op.
- **Q-DEV-2 (header replacement vs. composition)** — Cleanest path:
  conditionally render `<InspectorHeader>` vs.
  `<AgentConversationHeader>` from `Inspector.tsx` based on
  `selection.kind`. Don't try to overlay the badge inside the existing
  generic header — the visual hierarchy fights itself.
- **Q-DEV-3 (focus management)** — When selection switches to an
  agent, should focus move to the scroll container so keyboard
  PgUp/PgDn works immediately? Recommend yes, with `tabIndex={0}` and
  `aria-label="Conversation transcript"`.

---

## Priority

**P0 — v0.4.6 hotfix.**

Reasoning: this is dogfood-blocking. The Replay page just shipped its
two-tier layout (`replay-two-tier-layout`, 2026-05-06) so the
left/main column finally tells the parent/children story. The right
column is the page's secondary information surface and currently
returns nothing usable when the user clicks an agent. Without this
fix, every other Replay polish iteration (`replay-detail-topology-card`,
`replay-subagent-status-classifier-fix`) still ships into a half-dead
page. Effort is S — the conversation component already exists; this
is wiring + chrome + a 4-px-to-8-px handle change. Estimated CC time
~30 min; human-equivalent ~3-4 hours. ROI is among the highest open
items because it unlocks the latent work already on disk.
