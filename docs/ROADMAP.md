# Agent-Viz · Roadmap

> PM owns this file. Updated when new requirements come in (`/roadmap-add`) or when priorities shift after a milestone.

---

## Vision

agent-viz is the **activity monitor + DVR for Claude Code agents** — a Tauri-native
macOS desktop app that unifies live session monitoring, historical replay, asset
catalog (Skills / MCP / sub-agents), and usage analytics in one place. Local-first.
Zero-config. Reference PRD lives in the Obsidian vault at
`/Users/mengxionghan/workspace/Private/docs/Projects/Agent-Viz/102 - Agent-Viz-PRD.md`.

The roadmap below sequences the PRD's feature catalog into shippable slices.

---

## Now (P0 — actively building)

### swimlane-live-view — RETIRED 2026-04-29 (was v0.2 hero)
- **Status**: removed in `swimlane-retire` (commit pending). After 3 iterations of
  polish the user's "still cluttered" complaint persisted. Competitive scan
  (LangSmith / Datadog APM / Temporal UI / Langfuse) confirmed nobody ships a
  multi-session aerial timeline; all converge on list + drilldown + topology.
  Jobs now covered by sidebar Active/Idle/Ended tabs (triage), ⌘3 Overview
  (live topology), ⌘1 Flow ScrubMap (forensic replay).
- **Resurrection**: `git show e8a6295`. Working artifacts preserved at
  `docs/features/swimlane-live-view/` as historical record.
- **Spec**: `docs/features/swimlane-retire/00-spec.md` (removal spec, 14 ACs)

### replay-node-graph — v0.4 core / app-default (REPOSITIONED 2026-04-27 iter-2)
- **Why**: PRD F2 + US-2. Single-session deep replay — pick one session, hit
  play, watch the agent + sub-agent + tool-call story unfold frame by frame.
  The user explicitly named this as a v0.3 ship-bar alongside swimlane,
  comparing it to claude-trace-replay and agents-observe with the
  instruction "超越他们 — 更美观,更优化,功能更多,性能更好,更稳定。"
  Without replay, the v0.2 swimlane is half a product: it tells you which
  lane needs attention but forces `cat | jq` to understand why.
- **Owner-ish hint**: UI-heavy + animation. Reuses `Span.parentId` +
  `isSidechain` tree from session-foundation; reuses `getSessionSpans` IPC;
  reuses canonical kind→color/shape table from `DESIGN-SYSTEM.md`. Designer
  must spec the new components (ReplayToolbar, NodeDetailDrawer, GraphView,
  unified diff renderer, search overlay, bookmark glyph). Dev wires React
  Flow + `react-diff-viewer-continued` (both validated by
  claude-trace-replay's production use).
- **Hard dependency**: parser sidechain-join landing tonight. Spec has a
  documented degradation path if it slips (AC11 in `00-spec.md`).
- **Complexity**: L.
- **Source**: PRD F2 (US-2). Competitive: claude-trace-replay (named bar to
  beat) + agents-observe (named secondary).
- **Spec**: `docs/features/replay-node-graph/00-spec.md`
- **Competitors**: `docs/features/replay-node-graph/01-competitors.md`
- **Open questions**: `docs/features/replay-node-graph/OPEN-QUESTIONS.md`
### replay-node-graph iter-3 — v0.4.1 visual-regression hotfix (RE-OPENED 2026-04-28)
- **Why**: Real-Tauri-shell test on a ~6,318-span session showed iter-2's
  Flow canvas painting empty rectangles (no icon, no label, no color
  differentiation), no chained Bezier edges, no traveling particles, and
  a right panel whose purpose the user could not infer in 3 seconds. User
  verbatim: "你这页面 你能交付?". QA + Reviewer signed off iter-2 on
  Playwright/jsdom fixtures that masked all five gaps. iter-3 fixes the
  rendering primitives (root cause: Canvas2D can't resolve `var()`
  colors + `drawFlowNode` never paints icon/text + only one edge ever
  computed + `<animateMotion>` remounts every frame), redesigns the
  layout (scrub-strip moves to top full-width, lane labels absorbed into
  canvas frame), and gives the right panel a labeled "Step Inspector"
  identity with kind-tinted header card + verb-rich Actions row + prev/
  next Context peek. Codifies QA discipline: real-Tauri-shell screenshot
  on a ≥5,000-span session is the primary acceptance evidence.
- **Owner-ish hint**: UI-heavy. Touches FlowCanvas, FlowNode,
  CurrentStepPanel, EdgeWithParticles, FlowView, replay.css. No new IPC.
- **Complexity**: M.
- **Source**: User dogfood feedback 2026-04-28.
- **Spec**: `docs/features/replay-node-graph/00-spec.md` (iter-3 section
  prepended; iter-2 + iter-1 preserved verbatim below)
- **Competitors**: `docs/features/replay-node-graph/01-competitors.md`
  (iter-3 refresh appended: Agent Flow patoles, Datadog APM Trace View,
  LangSmith/Langfuse cluster)
- **Open questions**: `docs/features/replay-node-graph/OPEN-QUESTIONS.md`
  (5 new Q-DEV / Q-DESIGN items appended for iter-3)


### session-agent-detail — v0.4.1 hotfix (ADDED 2026-04-28)
- **Why**: First dogfood of the shipped v0.4 Replay page surfaced 5
  concrete breakages: sidebar is one flat ever-list (needs Active/Idle/
  Ended tabs, default Active); center pane shows multiple sessions when
  the user already picked one (needs single-session scope); no per-
  session sub-agent status roll-up (active/done/failed/stuck); main
  timeline overlapping dots unreadable; sessions+sub-agents labelled
  with opaque ids instead of real titles. Without this, Replay demos
  but doesn't triage — same UX failure as the structured-log viewers
  we ship to beat.
- **Owner-ish hint**: UI-heavy. Reuses existing IPC + parser; introduces
  a new Agent Detail center-pane component, lifecycle tabs in sidebar,
  derived-title helper, files-touched aggregator, STUCK heuristic
  (parent-live + no return + 60s span gap). Adds activity mini-strip
  (40px) that replaces the over-dense main timeline; full-density
  inspection moves to ⌘1 Replay tab. Multi-session swimlane preserved
  unchanged at ⌘2.
- **Complexity**: M.
- **Source**: User dogfood feedback 2026-04-28 (5 explicit requests).
- **Spec**: `docs/features/session-agent-detail/00-spec.md`
- **Competitors**: `docs/features/session-agent-detail/01-competitors.md`
- **Open questions**: `docs/features/session-agent-detail/OPEN-QUESTIONS.md`

### perf-monitoring — v0.4.2 cross-cutting (ADDED 2026-04-28)
- **Why**: Today the app has effectively zero structured perf telemetry.
  `tracing = "0.1"` is in `Cargo.toml` but no `tracing-subscriber` is
  configured, so all `tracing::` calls write to /dev/null. The frontend
  has 3 lone `performance.now()` sites and zero aggregation. The user
  reports lag verbatim in: session switching, mode toggling (⌘1/⌘2/⌘3),
  swimlane scroll, large-corpus hydrate. `ARCHITECTURE.md` line 79
  already warns the cold-start scan headroom is thin (~2.0 s on 776
  sessions). Without instrumentation we are guessing; without a CI
  budget guard the next feature regresses cold-start and we won't know
  until a user complains. Lands three layers: (1) always-on coarse
  phase markers (`perf::emit_phase` Rust + `perf.recordPhase` TS) on
  4 cold-start phases + every mode/page switch; (2) on-demand fine-
  grain Tracy spans gated behind a `dev-profiling` Cargo feature +
  in-app `?perf=hud` overlay; (3) checked-in `perf-budgets.json` +
  Vitest harness that fails CI when p95 exceeds budget by >10%.
- **Owner-ish hint**: cross-cutting (Rust + TS + CI). Touches
  `src-tauri/src/lib.rs`, new `src-tauri/src/perf/` module, new
  `src/perf/` module, `src/App.tsx` instrumentation hooks, new
  `tests/perf/` Vitest harness, new `perf-budgets.json` at repo root,
  new `.github/workflows/perf.yml`. Minimal file overlap with the
  in-flight P0 trio (replay-node-graph iter-3 / session-agent-detail
  / swimlane-retire) — runs in parallel.
- **Complexity**: M.
- **Source**: User dogfood lag complaints (2026-04-28 brief) +
  `ARCHITECTURE.md` headroom warning + the three already-shipped P0s
  having zero perf guard.
- **Spec**: `docs/features/perf-monitoring/00-spec.md` (21 ACs across
  3 layers + cross-cutting; mandatory iter-1 baselining task at AC18)
- **Competitors**: `docs/features/perf-monitoring/01-competitors.md`
  (5 deeply analyzed: VS Code, Sentry Performance, CodSpeed,
  Lighthouse CI, Tauri+tracing-tracy; tail of 5 noted-not-deep)
- **Open questions**: `docs/features/perf-monitoring/OPEN-QUESTIONS.md`
  (5 Q-DEV + 2 Q-DESIGN)

> **Sequencing note**: All four Now items are P0 and may run in parallel.
> session-agent-detail is a v0.4.1 hotfix layered on top of the shipped
> replay-node-graph v0.4; it reuses the same data plane and design system.
> perf-monitoring is a v0.4.2 cross-cutting feature whose touched files
> (`lib.rs`, new `src/perf/` + `src-tauri/src/perf/` + `tests/perf/`,
> instrumentation hooks in `App.tsx`) overlap minimally with the other
> three; landing it concurrently means each in-flight feature inherits
> the budget guard from day one rather than baselining against a moving
> target later. They share the data plane (session-foundation IPC) and
> the design system (canonical kind→color table); no architectural
> conflict. Dev can start replay-node-graph as soon as Designer hands
> off 02-design.md, even while swimlane is still iterating.

---

## Next (P1 — queued)

(empty — Now currently holds both v0.2 and v0.3 heroes)

---

## Later (P2 — backlog, idea-stage)

- **catalog-skills-mcp** (v0.4 ⚡ killer) — PRD F4. The differentiation point.
  Frequency / success-rate views over Skills, MCP servers, built-in tools, and
  sub-agents. **Strongly enabled by** session-foundation's first-class
  `mcp_tool_call` / `skill_invoke` / `subagent_dispatch` variants, by the
  swimlane's typed dot vocabulary, and by replay-node-graph's per-kind drawer
  bodies (catalog will reuse the drawer chrome for "deep-dive on this skill").
- **anomaly-detector** (v0.5 ⚡ killer) — PRD F5. Loop / token-spike / stale /
  approval-pending detection + macOS notifications. Will re-color swimlane
  dots and replay timeline frames; the visual slot is reserved in both
  (see `swimlane-live-view` Q4 and `replay-node-graph` out-of-scope).
- **menubar-notifications** (v0.5) — PRD F7.1, F7.2. Tauri-native menubar +
  desktop notifications. Hooks the swimlane's derived live-lane count into
  a menubar number.
- **insights-usage** (v0.6) — PRD F3. Token / cost / cache / model breakdown.
  Adopts ccusage's pricing math. Will add the per-turn token chart to the
  replay timeline (deferred from v0.3 explicitly).
- **session-compare** (v1.0) — PRD F6. Side-by-side A/B + AI retrospective.
  Replay-node-graph is the primitive; compare opens two replay canvases with
  synchronized playheads.
- **codex-cursor-adapters** (post-v1.0) — `source: 'codex-cli' | 'cursor-agent'`
  adapters using the same `AgentAction` schema. The swimlane's source filter
  chip and the replay drawer's per-kind bodies already accommodate these from
  day one.

---

## Recently added

- **2026-04-28 (perf-monitoring)** — `perf-monitoring` inserted as Now/P0
  v0.4.2 cross-cutting. Three-layer design: (1) always-on coarse phase
  markers on 4 cold-start phases + mode/page switches; (2) on-demand
  Tracy spans gated behind `dev-profiling` Cargo feature + in-app
  `?perf=hud` overlay; (3) checked-in `perf-budgets.json` + Vitest
  harness that fails CI on >10% p95 regression. 21 ACs including a
  mandatory iter-1 baselining task (AC18) — refused to ship arbitrary
  budget numbers. CI guard requires `[perf-budget-bump]` in PR
  description AND `# baseline_commit_rationale: <text>` line in the
  budget JSON to allow loosening. 5 deep competitors (VS Code, Sentry,
  CodSpeed, Lighthouse CI, Tauri+tracing-tracy); tail of 5 noted.
  Differentiation: local-first (no SaaS) + Tauri-IPC-tuned regression
  guard + per-feature attribution from day one (avoids VS Code's
  "self-report or we don't measure" trap). Nothing bumped — runs
  parallel with the existing P0 trio because file overlap is minimal
  and landing concurrently lets each in-flight feature inherit the
  budget guard rather than baselining against a moving target.

- **2026-04-28** — `session-agent-detail` inserted as Now/P0 v0.4.1
  hotfix. After v0.4 Replay shipped, first real dogfood pass exposed 5
  blocking UX gaps (flat sidebar, multi-session center pane, no sub-
  agent status roll-up, unreadable timeline, opaque ids). Spec defines
  Active/Idle/Ended sidebar tabs (default Active), single-session Agent
  Detail center pane, sub-agent status cards with active/done/failed/
  stuck/idle taxonomy, precise STUCK definition (parent-live + no
  return + 60s gap), session-wide files-touched aggregation with
  reveal-in-Finder, and a 40px activity mini-strip that replaces the
  dense timeline. 47 ACs. 5 competitors analyzed (LangSmith,
  Braintrust, Phoenix, Cursor, claude-trace-replay). Differentiation:
  STUCK detection + sub-agent status roll-up + session-wide files-
  touched are unique across the field. Nothing bumped — runs parallel
  with swimlane and replay-node-graph; both shipped features are
  preserved unchanged at ⌘1 (Replay) and ⌘2 (Swimlane).
- **2026-04-28 (later)** — `replay-node-graph` **iter-3 re-opened as v0.4.1
  visual-regression hotfix**. Real-Tauri-shell test on a ~6,318-span
  session showed iter-2's Flow canvas painting empty rectangles (no
  icon, label, color), missing chained Bezier edges, particles stuck at
  start, and a right panel whose purpose users could not infer in 3
  seconds. User verbatim: "你这页面 你能交付?". Root causes traced in
  spec § 2: Canvas2D silently drops `var(--…)` fillStyles, drawFlowNode
  never paints icon/text, FlowCanvas computes only one edge, animateMotion
  remounts every frame. iter-3 § 4 redesigns the layout (scrub-strip
  full-width on top, lane labels absorbed into canvas frame, panel gets
  titled "Step Inspector" bar + kind-tinted header card + verb-rich
  Actions row + prev/next Context peek). 25 new ACs (72–96), 5 new
  Q-DEV/Q-DESIGN open questions. Codifies QA discipline: real-Tauri-
  shell screenshot on ≥5,000-span session is the primary acceptance
  evidence (Playwright/jsdom is supplementary). Nothing bumped —
  layered on shipped v0.4. Competitor refresh appended: Agent Flow
  (patoles), Datadog APM Trace View, LangSmith/Langfuse cluster.


- **2026-04-27 (iter-2)** — `replay-node-graph` **rewritten as v0.4 core**
  (was v0.3 hero). User feedback: existing Timeline+Graph reads as a
  structured log viewer, not a *replay*. New default mode = animated
  Agent Flow with 4 fixed lanes (USER INPUT / MAIN AGENT / REASONING /
  TOOLING), glowing rounded-rect nodes, concentric pulse on active,
  curved edges with traveling light dot, camera auto-pan, right panel
  reusing iter-1's typed-action 19-kind bodies. **App default tab now
  Replay (was Swimlane); ⌘1 / ⌘2 toggle.** Sub-agents render as
  indented sub-lane bands inside MAIN AGENT (#1 visible differentiator
  vs claude-trace-replay's flat Agent Flow). Iter-1 spec retained
  verbatim in `00-spec.md` for reference; iter-2 supersedes layout +
  default-mode decisions but reuses iter-1 components (drawer bodies,
  diff renderer, search, bookmarks, live mode, frame model). 7 iter-2
  ship-bar gates added (ACs 42–71). 5 open questions for Designer/Dev.
  Nothing bumped — Swimlane stays Now/P0; both v0.2 and v0.4 heroes
  coexist; v0.3 framing dissolves (replay was the v0.3 hero, now is
  the v0.4 core).
- **2026-04-27 (later today)** — `replay-node-graph` **promoted from Next/P1
  to Now/P0** as the v0.3 hero ship. Specced with three artifacts
  (`00-spec.md`, `01-competitors.md`, `OPEN-QUESTIONS.md`). Defends the
  visual-model decision (Option C′ — single canvas with view-toggle between
  Timeline default and Graph), the frame model (ordinal not timestamp), the
  selection-vs-playhead split, and the live-vs-archive boundary. Nothing
  bumped from Now — both v0.2 and v0.3 heroes coexist (sequencing note above).
- **2026-04-27** — `swimlane-live-view` promoted to Now/P0 (was Next/P1) as
  the v0.2 hero ship. session-foundation moved to Recently shipped. No items
  bumped from Now (session-foundation completed and freed the slot).
- **2026-04-27** — `session-foundation` inserted as Now/P0; queued
  `swimlane-live-view` (P1) and `replay-node-graph` (P1); seeded `Later` from
  PRD §2.2–2.7 to make sequencing legible. Nothing bumped (roadmap was empty).

---

## Recently shipped

- **2026-04-27** — `session-foundation` (v0.2 foundation). Rust file watcher,
  19-variant typed `AgentAction` parser (0.00% unknown rate on 777-session
  real corpus), in-memory `SessionIndex`, Tauri IPC surface
  (`list_sessions` / `get_session_spans` / `subscribe_*`), TS schema mirror,
  minimal two-pane UI to validate the data plane end-to-end. Iter-2 fixed a
  Sev1 white-screen on lucide-react icon rename + null-unsafe `summarize`.
  53→74 tests, real-shell launch verified. See
  `docs/features/session-foundation/03-tech.md`.

---

## Notes for PM

- When inserting a new item, always include:
  - **Why** (1-line problem statement)
  - **Owner-ish hint** (UI-heavy / backend / cross-cutting)
  - **Estimated complexity** (S / M / L)
  - **Source** (user idea / competitor gap / tech debt / bug)
- When bumping items, leave a 1-line note explaining the swap.
- Keep the PRD (`Projects/Agent-Viz/102 - Agent-Viz-PRD.md`) as the source of
  intent; this roadmap sequences it.
