# agent-overview-island (iter-1)

**Status**: DRAFT (PM, iteration 1) · **Priority**: P0 · **Target version**: v0.4.2

> A NEW page alongside Replay (⌘1) / Swimlane (⌘2) / Agent Detail. The
> Overview is **not** a timeline and **not** a replay scrubber. It is a
> live framework diagram of one session's agent topology — main agent
> at top, sub-agents as children — each node showing what it is doing
> right now (current tool, current file, last user message, last
> activity time). Hero element is the "Agent Island": a Dynamic-
> Island-style morphing card that springs open when sub-agents spawn,
> collapses when they finish, crossfades content as state changes.
> Freshness target is mio-class: visible update ≤500ms after a span
> lands on disk.

<!-- §PROBLEM -->
<!-- §USER -->
<!-- §BEHAVIOR -->
<!-- §AC -->
<!-- §NONGOALS -->
<!-- §DEPS -->
<!-- §QUESTIONS -->
<!-- §PRIORITY -->

## Problem

The user has the v0.4 Replay page (frame-by-frame DVR), the v0.2
Swimlane (multi-session wall-clock dot flow), and the v0.4.1 Agent
Detail roll-up (sidebar + status cards). All three are time-axis
artifacts. None of them answers:

> **"Right now, in this one session, what is the main agent doing,
> and if it has spawned sub-agents, what is each of them doing — as
> a picture, not a log?"**

Verbatim user complaints opening this feature:

1. Swimlane feels laggy and contents are not legible. (Sev2 follow-
   up — see `OPEN-QUESTIONS.md` Q-PERF-1; **out of scope here.**)
2. There should be a separate page that **describes the agent
   clearly** as a flowchart / framework diagram — beyond the flow-
   visualization pages, a comprehensive overview.
3. It should show parent → sub-agent topology, with each active
   sub-agent's current files / tools surfaced.
4. Sync (IPC ⇒ UI) should be **mio-grade prompt** — event-driven,
   low-latency, not poll-based.
5. Animation polish should match Apple's Dynamic Island — the
   container morphs between states with spring physics.

### Why each shipped page does not solve this

| Existing page          | What it answers                          | Why it's not the Overview                         |
|------------------------|------------------------------------------|---------------------------------------------------|
| Swimlane (⌘2)          | "Of N parallel sessions, who is busy?"   | Multi-session wall-clock; not a per-session map.  |
| Replay (⌘1)            | "Step through one session frame-by-frame"| Time-axis DVR; the user already picked the session and wants a picture, not a film. |
| Agent Detail (sidebar) | "Sub-agent status roll-up + files"       | Cards-on-a-list, not a topological diagram; no edges; no morph animation. |

**Design intent of the Swimlane (preserved for future readers)** —
the Swimlane was specced (`docs/features/swimlane-live-view/00-spec.md`)
to answer PRD US-1: "我同时开了 5 个终端跑 Claude，谁忙谁闲、谁卡住了？"
— a *cross-session* glance dashboard. It is intentionally **not** a
per-session view; the per-session views are Replay and Agent Detail.
The user's "laggy + unclear" complaint is a separate perf/typography
defect tracked as Sev2 — it does not invalidate swimlane's reason
to exist.

### Cost of not shipping

The user just dogfooded v0.4.1 and concluded that no current page
gives a "clear picture" of one session's agent graph. Without the
Overview, the product still reads as **three time-axis viewers** —
which is what claude-trace-replay and agents-observe already are.
The Overview is the visual primitive that earns the "framework
diagram" mental model and makes the Dynamic-Island animation a hero
moment for the README GIF.


## User & Use Case

**Persona — "Topology Tomo."** Same Triage Tina from
`session-agent-detail`, but in a different mode: she has already
picked one session (e.g., "Build OAuth"), and she wants to **see**
how it is structured. Specifically:

- The main agent and its current intent / current tool / last user msg.
- Whether the main agent has spawned sub-agents — and if so, the tree.
- For each active sub-agent: what file is it editing, what tool is it
  running, when did it last produce output.
- A live, smooth picture — when a new sub-agent spawns, she should
  see the diagram morph with a spring-y expansion, not a hard refresh.

**Scenario in scope.** Tomo opens agent-viz, picks "Build OAuth" in
the sidebar, presses ⌘3 (or clicks the "Overview" tab). The center
pane shows:

- **Top center**: a large "Agent Island" — the main agent's card.
  Inside: agent kind chip ("main · sonnet-4"), 1-line intent ("apply
  OAuth2 token refresh across token.ts + auth-middleware.ts"), the
  currently-running tool ("Edit · src/auth/token.ts:142"), last-user-
  message snippet ("you: can you also add the refresh interval
  flag?"), freshness pip ("updated 0.4s ago").
- **Below**, fanned out as children connected by curved edges: 3
  sub-agent cards, colored by state (green=active, grey=done,
  orange=stuck, red=failed). Each card: kind, current task in 1
  line, current tool/file in 1 line, files-touched count, last-
  activity time.
- A new sub-agent dispatch lands on disk → the Island morphs: a new
  child card springs in from the parent (320ms); the edge draws in
  with stroke-dashoffset (200ms); existing children re-flow.
- A sub-agent finishes → its card crossfades to grey, edge
  desaturates, no layout jump.

**Explicitly out of scope** (other pages' jobs):

- No timeline, scrub strip, playhead. (Replay.)
- No multi-session view. (Swimlane.)
- No span list, diff viewer, search overlay, bookmarks. (Replay.)
- No file-tree / files-touched panel beyond a per-card count.
  (AgentDetail's `FilesTouchedPanel`.)
- No historical replay of past topology shapes — Overview is
  always live.
- No anomaly badges (loop / token-spike) — that's v0.5 anomaly-detector.

## Proposed Behavior

### Route & navigation

- New mode in `ModeTabs.tsx`: **Overview** at **⌘3**.
  - Justification for ⌘3 (not reassigning ⌘1): Replay shipped as the
    app default at ⌘1 (per `replay-node-graph` v0.4 ship note in
    ROADMAP). Reassigning ⌘1 would break two shipped features and
    every demo GIF. ⌘3 is the next available slot, preserves muscle
    memory, and visually places Overview as "the next-tier viewer"
    rather than usurping Replay.
- Tab order: **Replay (⌘1) · Swimlane (⌘2) · Overview (⌘3)**.
- Overview is **scoped to `selectedSessionId`** from `store.ts`,
  exactly like AgentDetail. If no session is selected, the page
  shows a centered empty state ("Pick a session in the sidebar.").
- Switching sessions while on Overview re-targets the Island; morph-
  animates between topologies (don't full-unmount the main card).

### The Agent Island (hero element)

A morphing rounded-rect container that holds the main-agent card and
the child sub-agent cards. Conceptually it is *one* container that
expands its bounding shape as children appear/disappear, modeled on
Apple's Dynamic Island compact ↔ expanded morph.

States:

- **Solo** (no sub-agents) — single rounded card centered, ~360 ×
  120 px. Soft shadow, kind-tinted top edge.
- **Constellation** (1–4 sub-agents) — main on top, sub-cards in a
  single horizontal row connected by short curved edges. Container
  expands to the union of children with a continuous spring.
- **Cluster** (5–20 sub-agents) — main on top, sub-cards in a 2- or
  3-row grid. Container's bottom edge ripples down. Edges bundle
  (short tangent stubs) to avoid spaghetti.
- **Many** (>20 sub-agents) — virtualized: only currently-active +
  recently-active (last 30s) cards are rendered; a footer pill says
  "+ N completed earlier" → click to expand a paged grid. Scrolls
  inside the Island; container does not grow unbounded.

Morph rules:

- Container background: single `border-radius: 24px` rounded rect
  with `backdrop-filter: blur(20px)` and a 1px inner stroke.
  Background = a 6%-tint of the kind-color of the main agent's
  current tool.
- Layout transitions use a spring (`stiffness ≈ 220`, `damping ≈
  26`, `mass ≈ 1`) — Designer to confirm.
- Child enter: spring scale 0.85 → 1, opacity 0 → 1, ~320ms.
- Child exit: scale 1 → 0.92, opacity 1 → 0, ~200ms; then layout
  reflow.
- Edge enter: SVG `stroke-dashoffset` from path-length → 0, ~200ms.
- Topology change does **not** dismount sibling cards (use stable
  keys on `Span.spanId` of the dispatch).
- Respect `prefers-reduced-motion`: replace springs with 120ms ease,
  no scale, no stroke-dash; opacity-only crossfade.

### Per-card content

**Main-agent card** (always visible):

- Header row: kind chip ("main") · model chip ("sonnet-4") · status
  chip (`active` / `idle` / `stuck` / `done` / `failed`).
- Intent line (1, ellipsis): from most recent `user_message` if
  status=`active`; else most recent `assistant_message`; else
  "(no intent)".
- Current tool line: "<tool icon> <tool name> · <primary arg>" e.g.,
  "Edit · src/auth/token.ts:142". From the most recent unfinished
  `tool_call`; if all tool calls finished, "thinking…" or last
  finished tool with checkmark.
- Last-user-message snippet (1, ellipsis): "you: «...»".
- Freshness pip: "updated 0.4s ago", recomputed every 250ms.
- Click → existing `NodeDetailDrawer` from Replay (reuse).

**Sub-agent card** (1 per child):

- Kind chip + state chip (active/done/stuck/failed/idle) — reuse
  `session-agent-detail`'s STUCK heuristic verbatim (parent-live +
  no return + 60s gap).
- Task line: 1-line `subagent_dispatch` prompt summary.
- Current tool/file: same format as main card.
- Files-touched count: integer ("4 files") — reuse AgentDetail
  aggregator.
- Last-activity-time: relative ("12s ago"), recomputed every 250ms.
- Click → expanded "island" overlay (see below).

### Expanded island overlay (click on a card)

- Card "expands in place" with a spring (Dynamic-Island-style):
  scale 1 → 1.4, container morphs to a ~480 × 320 panel anchored at
  the original card position.
- Other cards dim 40%, edges desaturate.
- Inside: full intent, full tool args, full files-touched list
  (scrollable, click → reveal in Finder via existing AgentDetail
  action), recent 5 spans of this sub-agent (1-line each), and an
  "Open in Replay →" action that switches ModeTabs to Replay (⌘1)
  with this sub-agent's first span as the initial frame.
- Click outside or `Esc` → spring back to card.
- Only one card may be expanded at a time.

### Edges & topology

- Parent → child: cubic Bézier from main-card bottom → sub-card top.
- Stroke color encodes child state: `active` = `--c-success` (green),
  `stuck` = `--c-warn` (orange), `failed` = `--c-error` (red),
  `done` = `--c-fg-muted` (grey), `idle` = `--c-fg-faint`.
- Stroke width: 2px static; `active` adds a 1px outer glow + faint
  traveling dot animation (200ms loop, disabled by reduced-motion).
  Designer to assess whether to reuse Replay's particle code (Q-
  DESIGN-4) — with up to 20 active edges it may read as noisy.
- Edges use stable keys (`${parentSpanId}->${childSpanId}`) so re-
  layouts don't re-draw existing edges.
- No grandchild rendering in iter-1 — if a sub-agent dispatches its
  own sub-agent (rare today), it renders as a "+1 nested" pip on
  the parent card. (Q-DESIGN-3.)

### Live update story (the "mio" requirement)

Translation of mio's philosophy to our IPC:

- Mio's philosophy = **readiness-based, event-driven, zero-overhead
  notification** (per its README): "fast, low-level I/O library
  focusing on non-blocking APIs and event notification" with "as
  little overhead as possible over the OS abstractions" and "zero
  allocations at runtime." Register interest, OS pushes events.
- Our equivalent surface today (per shipped session-foundation
  IPC): `subscribe_session_updated(sessionId)` event channel.
  Implementation: file-watcher → parser → in-memory `SessionIndex`
  → Tauri event emit. **Push-based, not poll-based.** Document
  this in `03-tech.md`.
- Acceptance freshness target: from a new line landing in the
  session JSONL on disk to a visible pixel change in the Overview,
  ≤500ms p95 on a 5k-span session.
- Re-render strategy: Overview must subscribe to a **derived
  selector** (Q-DEV-2) that yields `OverviewModel = { mainAgent,
  children[] }`, not the raw span list. Selector recomputes
  incrementally on `onSessionUpdated` events with shallow equality
  to skip no-op renders. **No `setInterval` polling** — only the
  freshness-pip text uses a 250ms timer to decrement a relative-
  time string.
- If ≤500ms is not achievable without backend work, log Sev2 in
  `OPEN-QUESTIONS.md` (Q-DEV-1); ship with current cadence and
  AC15/AC16 become P1 follow-ups, not blockers.

### Performance budget

- Steady-state 60fps on a session with **20 sub-agents** and
  **5,000 spans**. Methodology in `04-qa-report.md`: Chromium
  Performance trace over a 10-second live-update window.
- Falling-edge fallback if budget missed:
  1. Virtualize sub-agent cards — render only viewport-visible.
  2. Throttle re-render of "non-active" cards to 1 Hz; "active"
     cards stay at 60fps.
  3. Disable edge particle animation when total active children > 8.
- Memory: Overview must not retain its own copy of the span list;
  derives from the same store other pages use.

### Doesn't break

- AgentDetail / Replay / Swimlane keep working as-is. Overview is
  just a third tab in `ModeTabs`.
- `selectedSessionId` is the only shared state Overview reads (RO).
- Switching tabs is instant (no IPC re-fetch — data already in store).

## Acceptance Criteria (37 ACs)

### Routing & integration
- [ ] AC1. ModeTabs renders three tabs: Replay (⌘1), Swimlane (⌘2), Overview (⌘3), with `data-testid="mode-tab-overview"`.
- [ ] AC2. Pressing ⌘3 anywhere switches to Overview; ⌘1 / ⌘2 still switch to Replay / Swimlane respectively (no regressions).
- [ ] AC3. Overview reads `selectedSessionId` from existing store; no new store slice for selection.
- [ ] AC4. With no session selected, Overview shows centered empty state with copy "Pick a session in the sidebar."
- [ ] AC5. Switching the selected session while Overview is open animates the Island between topologies (no full unmount; main card persists).
- [ ] AC6. AgentDetail, Replay, and Swimlane all continue to render and pass their existing e2e tests unchanged (regression suite green).

### Topology & content correctness
- [ ] AC7. Main-agent card always rendered when a session is selected, even with zero spans.
- [ ] AC8. Sub-agent cards correspond 1:1 with `subagent_dispatch` spans where `isSidechain=true` (or equivalent parent→child edge in the parsed model).
- [ ] AC9. State chip uses the `session-agent-detail` STUCK definition verbatim (parent-live + no return + 60s span gap).
- [ ] AC10. Per-card current-tool line shows the most recent unfinished `tool_call` span's name + primary arg, or "thinking…" if none unfinished.
- [ ] AC11. Per-card files-touched count matches AgentDetail aggregator's value for the same agent (cross-page consistency).
- [ ] AC12. Last-activity-time updates at least every 250ms while card is mounted.
- [ ] AC13. Edge color matches state per canonical kind→color in `DESIGN-SYSTEM.md`; no inline hex.
- [ ] AC14. Edge keys are stable across re-renders so already-drawn edges don't re-mount.

### Live update / freshness (mio target)
- [ ] AC15. A new `subagent_dispatch` span landing on disk produces a new sub-agent card visible in the DOM within ≤500ms p95 (20 trials on a 5k-span fixture).
- [ ] AC16. A `tool_call` span landing on disk updates the relevant card's current-tool line within ≤500ms p95.
- [ ] AC17. No `setInterval` is used for data refresh — only a single 250ms timer for relative-time text.
- [ ] AC18. Overview subscribes to a derived `OverviewModel` selector; raw span list is not a render input.
- [ ] AC19. Subscribe/unsubscribe is symmetric (no leaked listeners after 100 mount/unmount cycles in a stress test).

### Animation (Dynamic Island)
- [ ] AC20. Container background is a single `border-radius: 24px` rounded rect with backdrop-blur; no nested rounded boxes that double-stroke.
- [ ] AC21. Sub-agent enter: spring scale 0.85 → 1 + opacity 0 → 1, ~320ms.
- [ ] AC22. Sub-agent exit: scale 1 → 0.92 + opacity 1 → 0, ~200ms, then layout reflow.
- [ ] AC23. Edge enter: SVG `stroke-dashoffset` from path-length → 0 over ~200ms.
- [ ] AC24. Card click → expanded panel uses a spring with no visible "popping"; original card position is the morph origin.
- [ ] AC25. Only one card may be expanded at a time; clicking another collapses the first.
- [ ] AC26. `Esc` collapses an expanded card.
- [ ] AC27. `prefers-reduced-motion: reduce` replaces all springs with 120ms opacity-only crossfade; no scale, no stroke-dash, no traveling dot.
- [ ] AC28. Topology morph between two different sessions does not dismount the main-agent card (reuses key `"main"`).

### Performance
- [ ] AC29. Steady-state 60fps for 10s on 20-sub-agent / 5,000-span fixture (Chromium Performance trace, jank frames < 5%).
- [ ] AC30. Memory does not grow more than 5 MB after 10 minutes of live updates on a session producing 1 span/sec.
- [ ] AC31. If perf budget missed, virtualization fallback engages (render only viewport-visible cards) and a Sev2 is logged (manual log path is fine).

### Accessibility
- [ ] AC32. All cards focusable (`tabindex=0`) and Enter/Space opens expanded view.
- [ ] AC33. Each card has an `aria-label` summarizing kind, state, current tool.
- [ ] AC34. Color is not the only signal of state — state chip carries text ("Active", "Stuck", etc.).

### QA evidence (codifies the Tauri-shell rule from MEMORY.md)
- [ ] AC35. Real-Tauri-shell launch on a ≥5,000-span session produces a screenshot showing the Island in **Constellation** state with ≥3 sub-agent cards visible.
- [ ] AC36. Real-Tauri-shell screen capture (≥5s) showing one sub-agent spawn morph and one finish morph; saved to `videos/`.
- [ ] AC37. Visual-regression baseline captured for: empty state, Solo, Constellation, Cluster, expanded card overlay, reduced-motion variant.

## Non-Goals (explicit)

- ❌ A timeline, scrub strip, playhead, or play/pause control.
- ❌ Historical replay of past topology shapes — Overview is always live.
- ❌ Multi-session display.
- ❌ Anomaly detection / loop badges (v0.5 anomaly-detector).
- ❌ Diff viewer, search overlay, bookmarks (those live in Replay).
- ❌ Files-touched full panel (lives in AgentDetail).
- ❌ Re-architecting the IPC layer — we use existing
  `subscribe_session_updated`. If ≤500ms is not achievable on it,
  that becomes a follow-up Sev2, not an iter-1 blocker.
- ❌ Fixing the Swimlane perf/legibility complaint (Sev2 Q-PERF-1).

## Dependencies

- **Depends on**: `session-foundation` (parsed `Span[]` + push IPC).
- **Depends on**: `session-agent-detail` (STUCK heuristic, files-
  touched aggregator, derived agent topology). Reuse the same
  selectors; do not re-implement.
- **Reuses from `replay-node-graph`**: `NodeDetailDrawer` for the
  card-click drawer; canonical kind→color from `DESIGN-SYSTEM.md`.
- **Does not depend on** any new Tauri command. If Designer or Dev
  feels we need a new IPC event, escalate to Lead.

## Open Questions (mirror to OPEN-QUESTIONS.md)

- **Q-DEV-1** [Sev1] Verify `subscribe_session_updated` push delivers
  ≤500ms p95 freshness end-to-end. If a debounce throttles it,
  document actual cadence and decide tighten vs. accept.
- **Q-DEV-2** [Sev2] `OverviewModel` selector lives where? PM
  recommends `src/replay/selectors/overviewModel.ts` co-located
  with the agent-topology selectors AgentDetail already owns. Do
  not fork the topology derivation.
- **Q-DEV-3** [Sev2] Animation library: Framer Motion (heavy but
  spring API matches Dynamic Island most directly), React Spring,
  or hand-rolled rAF? Justify bundle-size impact in `03-tech.md`.
- **Q-DESIGN-1** [Sev1] Spring constants (stiffness/damping/mass)
  for: child enter, child exit, card → expanded, topology swap.
- **Q-DESIGN-2** [Sev2] Main-agent card visually larger than sub-
  cards (PM lean: yes ~1.2×) or uniform with hierarchy via edges
  only?
- **Q-DESIGN-3** [Sev2] Grandchild handling — "+1 nested" pip on
  parent (PM iter-1 default) vs second-tier topology?
- **Q-DESIGN-4** [Sev3] Reuse Replay's edge particle, or new visual?
  With up to 20 active edges Replay's particle may read as noisy.
- **Q-PERF-1** [Sev2 — NOT this feature] Swimlane is reported laggy
  + visually unclear. Profile and triage in a separate ticket
  (`swimlane-perf-pass`). Likely culprits: per-frame full-SVG
  redraw, no virtualization on lane count, dot density.

## Priority

**P0 / v0.4.2** — completes the per-session viewer triad:

- Replay (⌘1, time-axis DVR)
- Overview (⌘3, topology + live state) ← this feature
- Agent Detail (sidebar + cards roll-up)

Justification:

1. The user explicitly identified this as the missing piece after
   dogfooding v0.4.1.
2. None of the surveyed competitors (LangSmith, LangGraph Studio,
   Temporal UI, Inngest) ship a live agent topology view with per-
   node tool/file state and Dynamic-Island-grade animation —
   shipping it makes us visibly different.
3. Hard prerequisite for the planned README hero GIF (the Island
   morph is the most demoable single moment in the product).
4. Does not block or bump anything in Now/P1; reuses shipped data
   plane and selectors.
