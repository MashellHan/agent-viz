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

### replay-detail-redesign — v0.4.3 hotfix (ADDED 2026-05-06)
- **Why**: Real-session dogfood (single prompt + 9 Task subagents) showed
  the Replay session-detail page printing the prompt twice (header big
  bold + main-agent strip body) and defaulting the subagent filter to
  the empty `active` bucket while 9 subagents existed in `stuck` — page
  rendered "No sub-agents match this filter" beside a `9 stuck` pill.
  User verbatim: he wants to see "Claude Code 后面挂着多个 subagent
  已经在跑了" — the parent + children topology, not the prompt twice.
  Three fixes: (1) drop the prompt body from `<MainAgentStrip>` (header
  keeps the title via `deriveTitle`; strip becomes a metadata + last-
  action-breadcrumb row); (2) add a default-active "All" pill to
  `<SubAgentRollup>` plus an inline auto-recovery notice when the
  active filter resolves to 0 cards while total > 0; (3) reset
  `subAgentStatusFilter` to `null` on session-switch so a stale filter
  never carries across selections. Total chrome above the first card
  drops from ~210 px to ~144 px — list becomes the hero on every
  reference viewport. Out of scope: the underlying "stuck" misclassi-
  fication in `deriveSubAgentStatus.ts` (separable; tracked as
  `replay-subagent-status-classifier-fix` in Later) and the 10× topology-
  card visualization (tracked as `replay-detail-topology-card` in Later).
- **Owner-ish hint**: UI-heavy, small surface area. Touches
  `src/replay/MainAgentStrip.tsx` (drop the intent row), `src/replay/
  SubAgentRollup.tsx` (add "All" pill + recovery notice), `src/replay/
  SubAgentCardList.tsx` (empty-state copy), `src/replay/store.ts`
  (filter reset on session switch). No new IPC. No backend touched.
- **Complexity**: S.
- **Source**: User dogfood feedback 2026-05-06 (screenshot-grounded).
- **Spec**: `docs/features/replay-detail-redesign/00-spec.md` (14 ACs;
  AC1–AC4 header/strip, AC5–AC9 filter/rollup, AC10–AC12 list-as-hero
  + keyboard, AC13–AC14 regression guards)
- **Competitors**: `docs/features/replay-detail-redesign/01-competitors.md`
  (4 deep: LangSmith trace tree, Sentry waterfall, GitHub Actions
  workflow run page, Linear sub-issues; comparison table + north-star)
- **Open questions**: `docs/features/replay-detail-redesign/OPEN-QUESTIONS.md`
  (3 Q-DESIGN + 2 Q-DEV)

### replay-page-refactor-v2 — v0.4.4 hotfix (ADDED 2026-05-06)
- **Why**: Real dogfood follow-up to `replay-detail-redesign` (still in
  reviewer phase as of writing). Two failures remain visible on screen:
  (1) the LAST action of the main agent (`BASH → bun run typecheck …`)
  is squashed into the same 48 px row as the counters and gets ellipsis-
  truncated to the right of the viewport — the single most-important
  piece of information on the page is the one being clipped; (2) the
  sub-agents area shows "No sub-agents yet" when nothing is dispatched,
  even though the harness has a fixed canonical roster of 5 roles
  (`pm / designer / dev / qa / reviewer`) registered at `.claude/agents/
  *.md` — bottom 60% of the page is dead space when it should be a
  status board. Two changes: (a) extract LAST-action into a dedicated
  64–96 px tinted `<CurrentActionBlock>` with a 3-line wrap, kind-aware
  background tint, and never mid-string-clipped; (b) introduce
  `<SubAgentRosterStrip>` that always renders all 5 role cards in
  states `idle / active / recently-finished / error`, sourced from the
  filesystem agent registry (Tauri command at startup; hardcoded
  fallback). Page mission, restated: real-time situational awareness of
  who is doing what across the agent team, glanceable in <2 s. Out of
  scope: backend changes, animated pulse, per-role drilldown panel,
  Lead card (deferred), retiring `<SubAgentCardList>` (kept for
  per-instance Task drilldown, sits below the roster strip).
- **Owner-ish hint**: UI-only. New `src/replay/CurrentActionBlock.tsx`,
  new `src/replay/SubAgentRosterStrip.tsx`, new selector
  `src/replay/selectors/deriveRoleStatus.ts`, plus a small delete in
  `MainAgentStrip.tsx` (drop the LAST breadcrumb row — its content moves
  to the new block). Possibly one new Tauri command `list_agent_roles`
  to read `.claude/agents/`; spec defers to Dev.
- **Complexity**: S.
- **Source**: User dogfood feedback 2026-05-06 (screenshot-grounded).
- **Spec**: `docs/features/replay-page-refactor-v2/00-spec.md` (18 ACs;
  AC1–AC8 CurrentActionBlock, AC9–AC15 SubAgentRosterStrip,
  AC16–AC18 coexistence + regression guards)
- **Competitors**: `docs/features/replay-page-refactor-v2/01-competitors.md`
  (5 deep: GitHub Actions parallel jobs, Vercel deploy live log,
  Temporal pending-activities, Inngest functions list, LangSmith run
  tree; comparison table + 3-sentence differentiation)
- **Open questions**: `docs/features/replay-page-refactor-v2/OPEN-QUESTIONS.md`
  (4 Q-DESIGN + 4 Q-DEV + 1 Q-LEAD)
- **Stacks on**: `replay-detail-redesign` (currently in reviewer phase).
  Assumes that ship lands first; if reviewer requests blocking changes
  to `MainAgentStrip`, this iter rebases.

### replay-two-tier-layout — v0.4.5 hotfix (ADDED 2026-05-06)
- **Why**: Real dogfood follow-up to the just-shipped
  `replay-page-refactor-v2`. The page now has all the right
  *components* (`<CurrentActionBlock>`, `<SubAgentRosterStrip>`) but
  they render as flat siblings on the page background, with the
  `<MainAgentStrip>` counters row, the `<CurrentActionBlock>`, the
  `<SubAgentRollup>`, the `<SubAgentRosterStrip>`, and the per-instance
  card list all stacked as five sibling bands separated only by
  hairlines. User verbatim with annotated screenshot (red box):
  > 这块缩进有些奇怪 一眼看不出来 是 main agent 的输出. 页面布局优化一下
  > 能快速看出来是 main agent 和 sub agent 的两层结构和信息细分
  Pure visual restructuring: introduce two new wrapper components,
  `<MainAgentTier>` (wraps strip + current-action) and `<SubAgentsTier>`
  (wraps rollup + roster + card list), each with its own rounded-panel
  chrome, distinct background tint, left-edge tier-accent stripe (3 px
  for main-agent, 2 px for sub-agents), and loud `MAIN AGENT` /
  `SUB-AGENTS` tier headers. The two tiers are separated by `--space-4`
  of page-background breathing room so the parent/children topology
  reads in <1 s without label parsing. The internal components
  (`MainAgentStrip`, `CurrentActionBlock`, `SubAgentRollup`,
  `SubAgentRosterStrip`, `SubAgentCardList`) are NOT modified beyond a
  one-line move of the in-body "MAIN AGENT" label up to the new tier
  header. No new selectors, no new IPC, no behavior changes.
- **Owner-ish hint**: UI-only, layout-only. Two new presentational
  wrappers in `src/replay/`, two new tier-wash + tier-accent token
  pairs in `DESIGN-SYSTEM.md`, two new testids
  (`main-agent-tier`, `sub-agents-tier`), one tiny edit inside
  `MainAgentStrip.tsx`.
- **Complexity**: S.
- **Source**: User dogfood feedback 2026-05-06 (screenshot-grounded,
  red-box annotated).
- **Spec**: `docs/features/replay-two-tier-layout/00-spec.md` (19 ACs;
  AC1–AC2 tier containers exist, AC3–AC8 visual grouping + tier
  separation, AC9–AC11 tier headers, AC12–AC14 cross-tier rhythm
  consistency, AC15 the 1-second glance test, AC16–AC18 regression
  guards, AC19 empty-state grace)
- **Competitors**: `docs/features/replay-two-tier-layout/01-competitors.md`
  (5 deep references for parent/children visual grouping at the layout
  level: macOS Activity Monitor process tree, Datadog APM trace
  waterfall, Temporal Workflow UI, Inngest function runs, Linear
  sub-issues; comparison table + 3-sentence differentiation)
- **Open questions**: `docs/features/replay-two-tier-layout/OPEN-QUESTIONS.md`
  (5 Q-DESIGN + 4 Q-DEV + 1 Q-LEAD; all pre-called)
- **Stacks on**: `replay-page-refactor-v2` (just shipped, commit
  `cbf4dd3`/`18b8189`). Pure additive layout fix; if v2 needs
  touch-ups, both can land together. Natural foundation for the
  future `replay-detail-topology-card` (10× topology) — having
  `<MainAgentTier>` and `<SubAgentsTier>` already factored out
  means the topology card can later replace the sub-agents tier's
  contents without re-touching the rest of the page.

### inspector-agent-conversation — v0.4.6 hotfix (ADDED 2026-05-06)
- **Why**: Real dogfood follow-up to the just-shipped `replay-two-tier-layout`.
  Right-column Inspector on the Replay page has three concrete failures that
  collectively neutralize the panel: (1) drag handle is a 4-px invisible strip
  with default width 480 px — users sweep past it and conclude "调整无效", and
  the 12-px monospace conversation rows wrap 3-4× at that width; (2) clicking
  a main-agent or sub-agent on the Replay page does not reliably swap the
  Inspector to that agent's full conversation transcript, even though
  `<AgentConversationBody>` already exists and already auto-scrolls; (3) the
  panel's chrome reads a generic "Inspector" + breadcrumb, with no above-the-
  fold MAIN/SUB identity badge, so users can't tell which agent they're
  inspecting after deep nesting. User verbatim: "右侧边栏宽度不能调节… 点击
  Replay 页面的主 agent 或者 sub agent 之后,可以展示出来对应 agent 的对话
  历史内容,可以上下滑动 就像看 terminal 一样… 要标注一下是主 agent 还是
  sub agent". Spec lands three changes: (a) widen the drag-handle hit area
  4 px → 8 px, raise the visible stripe to 60 % accent on hover, default
  width 480 → 560, max 900 → 1100, add keyboard resize + double-click reset;
  (b) audit and wire every agent-clickable surface on Replay
  (`<MainAgentStrip>`, `<SubAgentCard>`, `<SubAgentRosterStrip>`) to call
  `setSelection({kind:'agent', sessionId, agentId})`, with selection
  surviving the auto-follow tick; (c) replace the Inspector header with a
  dedicated agent-conversation header carrying a MAIN AGENT (blue) /
  SUB AGENT (purple) badge + agent label + turn-count chip, and route both
  Flow and Replay modes through `<AgentConversationBody>` when an agent is
  selected (Flow's legacy `liveBodyFor` synopsis is bypassed only for agent
  selections; non-agent paths untouched). Auto-scroll-to-bottom is preserved
  (`scroll-behavior: auto`, no animation, jumps direct), with a pinned-only
  refinement + "↓ N new" pill if user has scrolled up — Designer call vs.
  strict-always-jump per Q-DESIGN-1. Out of scope: synced playhead ↔
  conversation, transcript Cmd+F, role/kind filters, pop-out window, inline
  diff inside scrollback, per-session width persistence, touch handle, and
  the multi-instance roster picker (deferred to
  `inspector-conversation-superpowers`).
- **Owner-ish hint**: UI-only, small surface area. Touches
  `src/inspector/Inspector.tsx` (header conditional + agent body branch
  unification + handle width + double-click reset), `src/inspector/
  inspector.css` (handle hit area + default/min/max tokens + body chrome),
  `src/inspector/AgentConversationBody.tsx` (empty-copy nit, header-row
  removal — header moves up), `src/replay/store.ts` (raise default 480 →
  560 + max 900 → 1100), `src/replay/MainAgentStrip.tsx` +
  `src/replay/SubAgentRosterStrip.tsx` (selection wiring parity audit),
  new selector `src/replay/selectors/deriveRoleToActiveDispatch.ts` for
  the roster-strip click. No backend changes, no new IPC, no new commands.
- **Complexity**: S.
- **Source**: User dogfood feedback 2026-05-06.
- **Spec**: `docs/features/inspector-agent-conversation/00-spec.md` (26 ACs;
  AC1–AC8 resize, AC9–AC14 selection wiring, AC15–AC22 conversation view,
  AC23–AC24 span-view preservation, AC25–AC26 cross-cutting incl. real-
  Tauri-shell hero on ≥1 main + ≥3 sub-agents)
- **Competitors**: `docs/features/inspector-agent-conversation/01-competitors.md`
  (5 deep: VS Code + react-resizable-panels for the resize baseline,
  LangSmith trace inspector, Arize Phoenix trace + sessions view, Cursor
  IDE subagent chat, Braintrust multi-agent logs; comparison table across
  12 capabilities + 3-sentence differentiation pitch)
- **Open questions**: in-spec § Open Questions
  (3 Q-DESIGN: auto-scroll vs. pinned-pill, badge prominence, handle
  visual style; 3 Q-DEV: roster-strip lookup selector, header
  composition strategy, focus management on selection switch)
- **Stacks on**: `replay-two-tier-layout` (just specced, 2026-05-06). The
  conversation component already exists from `flow-layout-redesign`; this
  iter is wiring + chrome + a 4-px-to-8-px handle change. Pure additive
  on the right-column surface; no overlap with the v0.4.4 / v0.4.5 left/
  main-column work.

### replay-content-density — v0.4.7 hotfix (ADDED 2026-05-06, REGRESSION on v0.4.6)
- **Why**: Real dogfood follow-up to the just-shipped `replay-page-refactor-v2`
  + `inspector-agent-conversation`. Three concrete content-density failures
  on the page that just got its layout right: (1) `<CurrentActionBlock>`
  for the parent agent renders the literal string `subagent` because
  `deriveLastAction` excludes sidechain spans and `summarize()` for
  `subagent_dispatch` falls back to the empty `agentType` — meanwhile the
  terminal shows the dispatched sub-agent's actual `Search(pattern: …)` /
  `Read(src/styles/tokens.css)` / `+13 more tool uses`; (2) the new
  `<SubAgentRosterStrip>` shows all 5 role cards as `—` even when an
  agent is actively working, because `deriveRoleStatus` only matches
  case-insensitive exact `agentType` and the canonical roster
  (`pm/designer/dev/qa/reviewer`) doesn't catch `general-purpose` Task
  dispatches; (3) clicking ANY of 10 stuck sub-agent cards leaves the
  Inspector body empty — a regression on `inspector-agent-conversation`
  (commit `cbf4dd3`/`18b8189`, shipped <1h before this report) caused by
  three layered bugs: compact-variant `SubAgentCard` has no body click
  handler, `<AgentConversationBody>` doesn't lazy-fetch the child session
  JSONL when not in the parent's frame cache, and the empty-state copy
  `"No turns yet — waiting for first message."` is misleading for
  terminated sub-agents. Spec lands three coordinated fixes: (a) B1 —
  CurrentActionBlock learns to drill into the most-active dispatched
  sub-agent's latest tool call when the parent is waiting on a dispatch,
  with a `<dispatch-stub> →` breadcrumb prefix; (b) B2 — active role cards
  get an unmistakable accent ring + pulse + body row showing the real
  current action, plus a synthetic `OTHER` aggregator card for
  non-canonical agentTypes; (c) B3 — compact-variant card-body click,
  lazy-load child session via existing `getSessionSpans` IPC, and three
  honest empty-state copy variants (loading / no-child-session-recorded /
  zero-turns) each with a mirrored status badge so the user knows in <1 s
  why the transcript is empty. Page mission re-grounded: glanceable <2 s
  monitoring of who is doing what across the agent team WITHOUT
  alt-tabbing back to the terminal.
- **Owner-ish hint**: UI-only, surgical. Touches `src/replay/
  CurrentActionBlock.tsx` (drill-into-child branch),
  `src/replay/selectors/deriveLastAction.ts` (or a new sibling selector
  `deriveCurrentAction.ts` that knows about sidechains),
  `src/replay/selectors/deriveRoleStatus.ts` (synthetic OTHER fallback),
  `src/replay/SubAgentRosterStrip.tsx` (active accent ring + body row
  always populated when active), `src/replay/SubAgentCard.tsx`
  (compact-variant card-body onClick), `src/inspector/
  AgentConversationBody.tsx` (lazy-fetch + 3-way empty-state copy +
  mirrored status badge). No backend changes, no new IPC, no new Tauri
  commands. Possibly one new selector for the parent→active-child
  resolution.
- **Complexity**: M (surface area is small but the lazy-fetch + 3 empty
  states + drill-into-child semantics need to land coordinated).
- **Source**: User dogfood feedback 2026-05-06 (screenshot-grounded, 3
  concrete issues, partial regression on a feature shipped <1h earlier).
- **Spec**: `docs/features/replay-content-density/00-spec.md` (24 ACs;
  AC1–AC6 B1 CurrentActionBlock drill-in, AC7–AC12 B2 roster density,
  AC13–AC20 B3 inspector populated incl. real-Tauri-shell hero on the
  10-stuck-cards bug repro, AC21–AC24 cross-cutting + regression guards)
- **Competitors**: `docs/features/replay-content-density/01-competitors.md`
  (6 deep references: Claude Code terminal + open Anthropic feature
  request #48246 as the gravitational reference; Vibe Island as the
  third-party benchmark cited in the issue; Temporal Web UI for
  active-step pulse rendering; LangSmith for trace-inspector baseline +
  cancelled-run empty-state gap; Arize Phoenix for empty-attribute panel
  behaviour; Cursor IDE Composer for single-agent reference)
- **Stacks on**: `replay-page-refactor-v2` (shipped, commit `18b8189`/
  `cbf4dd3`) + `inspector-agent-conversation` (shipped, partial
  regression). All three issues live on the v0.4.6 surface.
- **Regression note**: Issue 3 (inspector empty on stuck-card click) is a
  regression on `inspector-agent-conversation` AC11/AC12. Treat with
  Sev-2 hotfix urgency. The other two issues are missed depth in
  `replay-page-refactor-v2` rather than regressions per se — both
  components shipped with the wrong empty-state strategy.



  components shipped with the wrong empty-state strategy.

### window-default-fullscreen — v0.4.8 layout polish (ADDED 2026-05-06)
- **Why**: Real dogfood. App opens at hardcoded 1600×1000 every cold
  launch (`tauri.conf.json:16-17`) — on a 27" 2560×1440 display the user
  has to manually green-button it every time. Even after maximizing,
  proportions are wrong: left sidebar is hardcoded 317 px in
  `src/App.css:17` (user's screenshot wants ~225); right inspector
  defaults to a flat 560 px regardless of viewport (user's screenshot
  shows ~850 / 2000 = ~42%); the just-shipped `inspector-agent-conversation`
  spent its iter-4 raising the cap from 900→1100→1600 because the
  *default* was wrong. Spec lands three coordinated fixes: (1)
  `tauri.conf.json` adds `"maximized": true` so the window opens
  filling the available screen with traffic-light controls visible
  (NOT immersive fullscreen); (2) sidebar drops 317→225 px to match
  the screenshot, inspector default becomes
  `clamp(560, 0.42 × viewport, 1100)` computed once at first paint
  from `window.screen.availWidth` (no persistence change — pre-existing
  `agent-viz.inspector.width` localStorage wins for users who already
  resized); (3) min-widths spec'd at every layer — sidebar 200, middle
  480, inspector 320 (already in `inspector.css`), OS window
  1100×700 in `tauri.conf.json` (down from 1200×800 because the new
  layout sums to 1041, leaving comfortable margin). Resize behavior
  follows macOS Mail/Notes/Finder: side columns hold their pixel
  widths, middle absorbs delta. Sidebar resize handle deferred to
  iter-2 (user mentioned "左侧边栏有一个最小窗口宽度" — could mean
  "sidebar must be resizable with min" or "sidebar must not collapse
  below readable floor"; iter-1 satisfies the latter, defers the former).
- **Owner-ish hint**: cross-cutting but tiny surface. Touches
  `src-tauri/tauri.conf.json` (3 keys: `maximized`, `minWidth`,
  `minHeight`), `src/App.css:17` (one grid-template-columns line:
  `317px → 225px`, `1fr → minmax(480px, 1fr)`), `src/replay/store.ts`
  (one function: `loadInspectorWidth()` learns to compute the
  proportional default when localStorage is empty). No new IPC, no new
  localStorage keys, no settings UI, no migration. Total ~30 lines of
  diff. File overlap with the existing P0 set is zero
  (replay-content-density touches `<CurrentActionBlock>` /
  `<SubAgentRosterStrip>` / `<SubAgentCard>` /
  `<AgentConversationBody>`; perf-monitoring touches `lib.rs` + new
  `src/perf/`; replay-node-graph iter-3 touches FlowCanvas / Step
  Inspector — none of these touch `App.css:17`, `tauri.conf.json`, or
  `loadInspectorWidth`).
- **Complexity**: S.
- **Source**: User dogfood feedback 2026-05-06 (screenshot-grounded —
  user pasted desired layout image, said "比例按照这个图片里面的来").
- **Spec**: `docs/features/window-default-fullscreen/00-spec.md`
  (22 ACs; AC1–AC4 maximize-on-launch incl. real-Tauri-shell
  evidence, AC5–AC9 proportional defaults validated at 4 display
  sizes from MacBook 14" to Studio Display 5K, AC10–AC13 min-widths
  at OS + each column, AC14–AC17 resize behavior incl. visual-
  regression baseline at 3 widths, AC18–AC19 real-shell hero
  screenshots + launch video per `feedback_real_app_launch_qa`,
  AC20–AC22 regression guards on `inspector-agent-conversation` +
  no-new-IPC + no-new-localStorage)
- **Competitors**: `docs/features/window-default-fullscreen/01-competitors.md`
  (7 deep references: Apple Mail.app three-column persistence
  regression, VS Code custom layout + open issues #89721 / #158603,
  Cursor IDE three open right-sidebar regression threads as the
  cautionary tale, Linear desktop pane behavior, Slack v4.48.92
  resize regression + simplified-layout mode as workspace-preset
  north-star, Apple HIG `NavigationSplitView` min/ideal/max triplet
  as the floor not the spec, Tauri 2 native window-config primitive)
- **Open questions**: `docs/features/window-default-fullscreen/OPEN-QUESTIONS.md`
  (2 Q-DESIGN: sidebar exact px 225 vs 240, inspector formula 42% vs
  40%; 3 Q-DEV: when to compute `loadInspectorWidth` w/r/t paint,
  localStorage migration policy, window-min lowering breakage check;
  1 Q-LEAD: should iter-2 add sidebar resize handle; 1 Q-FUTURE:
  workspace presets as 10× version)
- **Stacks on**: `inspector-agent-conversation` (just shipped, commit
  `cbf4dd3`/`18b8189`). The pre-existing
  `agent-viz.inspector.width` localStorage key + 8-px resize handle
  + min/max clamp are all preserved. iter-1 only changes the
  *default value* and the *grid template* — every existing resize
  behavior is unchanged.

### main-agent-panel-clickable — v0.4.9 hotfix (ADDED 2026-05-06)
- **Why**: Two coordinated dogfood failures on the just-shipped Replay
  surface (`replay-two-tier-layout` + `replay-content-density` +
  `inspector-agent-conversation` all landed 2026-05-06). **B1**: the
  `<MainAgentTier>` rounded panel looks fully clickable (rounded card,
  3 px blue accent stripe, "MAIN AGENT" header, kind-tinted
  `<CurrentActionBlock>` body) but only the inner 36-px-tall
  `<MainAgentStrip>` `<section>` carries `role="button"` — clicks on
  the much larger CurrentActionBlock body or panel padding do nothing,
  so the just-shipped agent-conversation Inspector branch never fires
  for the main agent on first try. The asymmetry with `<SubAgentCard>`
  (which is fully clickable per `replay-content-density` B3) teaches
  the user the wrong mental model. User verbatim: "Replay 页面
  MAIN AGENT 整个 panel 都应可点击（不只是当前那个 current-action 行）—
  点击后右侧 Inspector 展示该 main agent 的对话历史详情, 与点击
  sub agent 的行为一致。" **B2**: SUB-AGENTS bucket chips default to
  `All` and surface a noisy `Stuck` chip alongside `Failed`, even though
  `stuck` is currently misclassified for many parent-live sessions
  (see Later `replay-subagent-status-classifier-fix`). User wants
  status-aware **tabs** in order `Active (default) | All | Done | Failed`,
  with Stuck merged into Failed for now. User verbatim: "subagents
  页面修改展示逻辑按 Tab 展示不同状态的 subagent, 默认是展示 active,
  然后还有 All, Done, Failed". Two fixes consolidated into one ship to
  amortize Designer/Dev/QA overhead — they share zero file overlap but
  same dogfood session, same regression-risk surface, same design pass.
- **Owner-ish hint**: UI-heavy, surgical. B1 lifts the click handler
  from `<MainAgentStrip>` up to `<MainAgentTier>` (wrapper-as-target,
  not duplicated handlers — Q-DEV-2 captures the Cursor cautionary
  tale on this exact mistake). B2 replaces the chip row in
  `<SubAgentRollup>` with a WAI-ARIA tablist (4 tabs, count badges,
  arrow-key nav), flips the store default
  `subAgentStatusFilter: null → 'active'`, changes session-switch
  reset behavior to land on `'active'`, and updates
  `<SubAgentCardList>` filter to map `failed` → `(failed ‖ stuck)`.
  Touched files: `MainAgentTier.tsx`, `MainAgentStrip.tsx` (handler
  removal), `SubAgentRollup.tsx` (chips → tabs), `SubAgentCardList.tsx`
  (filter merge), `store.ts` (default + reset), `replay.css` (tab
  chrome + panel hover/selected ring). Roster strip
  (`<SubAgentRosterStrip>`) is the canonical 5-role status board and
  is **not** filtered by tabs (D4 in spec; AC24). Drops the
  `<RollupRecoveryNotice>` from `replay-detail-redesign` (now obsolete
  with default = Active and Stuck merged into Failed). Zero file
  overlap with the perf-monitoring instrumentation or the in-flight
  replay-detail-redesign work; sits cleanly on top of the Replay
  surface as it stands at SHA `cbf4dd3`/`18b8189`/commit pending for
  window-default-fullscreen.
- **Complexity**: S.
- **Source**: User dogfood feedback 2026-05-06 (two coordinated
  reports against the just-shipped Replay surface).
- **Spec**: `docs/features/main-agent-panel-clickable/00-spec.md`
  (29 ACs split B1 / B2 / cross-cutting; 4 Decisions D1–D4 reasoned
  inline; 7 pre-called Open Questions for Designer/Dev)
- **Competitors**: `docs/features/main-agent-panel-clickable/01-competitors.md`
  (5 deep references: Linear sub-issues + status tabs as the modern
  reference, GitHub PRs Open/Closed default+inline-count-badge as
  the canonical pattern, Vercel deployments status-dropdown as the
  anti-pattern, Cursor IDE chat history parent-row clickability
  regression in 2.6.x→3.x as the cautionary tale, Datadog APM
  service page as the closest parent+span analog with full-panel
  click target. WAI-ARIA tabs APG cited as implementation reference.)

### subagent-status-and-roster-fix — v0.4.10 hotfix (ADDED 2026-05-07)
- **Why**: Real dogfood on 2026-05-07 (screenshot-grounded) shows two
  visible bugs on the Replay page's just-shipped SUB-AGENTS tier
  (`replay-two-tier-layout` + `replay-content-density`, shipped
  2026-05-06): (1) **all sub-agents show status "stuck"** — none ever
  flip to `done` (filter pills read e.g. `0 done · 21 stuck`), card text
  reads `NO ACTIVITY 23h` because the silence-heuristic kicks in for every
  cleanly-completed dispatch; (2) **registered roster cards
  (PM/DESIGNER/DEV/QA/REVIEWER) are all empty** — every dispatched sub-agent
  collapses into a single `OTHER ×9+` bucket labeled `SUBAGENT → subagent`.
  Together these neutralize the SUB-AGENTS tier: the canonical 5-role
  status board renders as 5 dashes plus an OTHER pile, and the per-instance
  filter chips are unusable because every record is misclassified `stuck`.
  Subsumes the Later item `replay-subagent-status-classifier-fix` (Bug 1
  is the same root cause; this entry takes the layered-fix approach
  rather than only patching the heuristic).
- **Root causes** (verified in this session, capture verbatim):
  - **Bug 1**: `src-tauri/src/parser.rs:405-422` correctly emits
    `subagent_dispatch` for `Agent`/`Task` tool calls but **never parses
    `tool_result` entries into `subagent_return` actions**. Status
    derivation in `src/replay/selectors/deriveSubAgentStatus.ts:28-35`
    looks for `sp.action.kind === 'subagent_return'` to decide done/failed;
    finding none, it falls back to `(now − lastTs > 60s) → 'stuck'`
    (line 40). The `subagent_return` shape is already defined in
    `docs/features/session-foundation/00-spec.md` — Rust just never
    implemented it.
  - **Bug 2**: NOT a field-extraction bug — `parser.rs:411-416` reads
    `subagent_type` correctly and real JSONL contains literal
    `pm`/`dev`/`qa`/`designer`/`reviewer`. The actual cause:
    `parser.rs:410` hardcodes `child_session_id: None` (comment admits
    "Cross-link is a v0.3 Replay feature"). Child sessions live on disk
    at `<parent-sid>/subagents/agent-*.jsonl` with companion
    `agent-*.meta.json` containing `agentType` — but the dispatch ↔ child
    join is never made. Result: sub-agent records have empty `agentType`,
    fall back to literal `"subagent"` (`SubAgentRosterStrip.tsx:73`), and
    the bucketer (`deriveRoleStatus.ts:114-126`) routes every dispatch
    to OTHER.
- **Empirical verification** (already done — capture as evidence):
  - **Bug 1 fix viability**: across 4 real sessions (135 total
    dispatches), 134 dispatches had matching `tool_result` entries
    joinable on `tool_use_id`. **99.3% join rate**. Only 1 unmatched =
    the dispatch currently still running. `is_error: true` cleanly flags
    failed/cancelled cases.
  - **Bug 2 fix viability**: every `<sid>/subagents/agent-*.meta.json`
    in 4 checked sessions contains `agentType` matching the parent's
    `subagent_type` 1:1 (26/26, 64/64, 16/16, 30/30 = **100% across
    136 dispatches**). Two reliable join keys: (a)
    `parent.input.description == meta.description` (100% hit rate),
    (b) parent prompt prefix == child first-user-message prefix
    (100% hit rate).
- **Stability / future-proofing risk surface**:
  | Data dependency | Source | Stability |
  |---|---|---|
  | `tool_use_id ↔ tool_result.tool_use_id` | Anthropic API public contract | 🟢 extremely stable |
  | `tool_result.is_error` | Anthropic API public contract | 🟢 extremely stable |
  | `Agent.input.subagent_type` | CC public tool schema | 🟢 stable |
  | `<sid>/subagents/agent-*.meta.json.agentType` | CC internal disk layout, undocumented | 🟡 medium — already migrated once (sidechain → subagents/) |
  | `parent.description == meta.description` join | Coincidental — harness writes same string twice | 🟠 weak |
- **Recommended layered fix** (Designer/Dev to confirm in spec):
  1. **Bug 1**: implement `tool_result → subagent_return` in `parser.rs`
     (zero risk, all-public contracts).
  2. **Bug 2 primary**: add a hook-driven join table at
     `.claude/agent-viz-state/dispatches.jsonl` written from the
     `SubagentStop` hook with `{tool_use_id, child_agent_id, agentType,
     status}` — schema we control.
  3. **Bug 2 fallback**: read `agent-*.meta.json` + `description`
     reverse-lookup as compatibility layer for historical sessions
     (degrade gracefully if either is missing).
  4. **Bug 2 polish**: make canonical role list dynamic via existing
     `list_agent_roles` Tauri command (already reads `.claude/agents/*.md`)
     — drop the hardcoded 5-role assumption in `roleRoster.ts:9-15`.
  5. **Defensive**: every layer must degrade gracefully — missing meta
     → fall through to next strategy → worst case `OTHER` bucket, never
     crash.
- **Owner-ish hint**: cross-cutting (Rust parser + TS selectors + harness
  hook + small UI). Touches `src-tauri/src/parser.rs` (new
  `tool_result → subagent_return` branch + optional join-table reader),
  `src/replay/selectors/deriveSubAgentStatus.ts` (consume real
  `subagent_return` events; demote 60-s heuristic to last-resort tiebreaker),
  `src/replay/selectors/deriveRoleStatus.ts` (consume joined `agentType`;
  retire OTHER fallback for joined dispatches), `src/replay/
  SubAgentRosterStrip.tsx` (lose hardcoded fallback to literal
  `"subagent"`), `src/replay/roleRoster.ts` (consume `list_agent_roles`
  output), new `.claude/hooks/persist-dispatch.sh` writing
  `.claude/agent-viz-state/dispatches.jsonl`, settings.json wiring for
  the hook. No new IPC needed if join-table read piggybacks the parser
  pass; possibly one new Tauri command if the join table needs to be
  surfaced to the frontend separately.
- **Complexity**: M (small surface area but five layered fixes need to
  land coordinated, and the harness hook + JSONL schema need a one-time
  decision). Bug 1 alone is S and could ship as a standalone iter-1 if
  Lead wants two-stage delivery.
- **Source**: User dogfood feedback 2026-05-07 (screenshot-grounded; two
  concrete bugs on the just-shipped Replay SUB-AGENTS tier). Root-cause
  analysis + empirical verification + stability matrix all completed
  in-session before triage.
- **Spec**: TBD — `docs/features/subagent-status-and-roster-fix/00-spec.md`
  (PM to write on `/feature` dispatch).
- **Stacks on**: `replay-content-density` + `replay-two-tier-layout` +
  `main-agent-panel-clickable` (all on the Replay surface, all shipped or
  in-flight as of 2026-05-06). The `tool_result → subagent_return` work
  also unblocks better classification in `flow-live-activity` (already
  shipped) and any future feature that needs sub-agent completion
  signals on the parent timeline.
- **Subsumes**: Later `replay-subagent-status-classifier-fix` — same root
  cause (Bug 1), broader fix scope.


### inspector-row-detail — v0.4.11 hotfix (ADDED 2026-05-07)
- **Why**: User dogfood (verbatim, screenshot-grounded). Right-column
  Inspector's `<AgentConversationBody>` renders each tool / sub-agent /
  file row as `[KIND_LABEL] [timestamp]\n<bare type word>` — e.g.
  `TOOL_OTHER 4:30:12 PM\ntool` and `SUBAGENT_DISPATCH 4:26:57 PM\nsubagent`.
  Root cause: `ConvoRow` (`AgentConversationBody.tsx:452-461`) calls the
  Flow-graph-tuned `summarizeSpan()` from `FlowNodeDom.tsx:38-77`, whose
  per-kind branches fall back to literal kind words when the data field is
  empty (`a.toolName || 'tool'`, `a.agentType || 'subagent'`). Same bug
  shape `replay-content-density` already fixed for the left main-agent
  band via `deriveLastAction.ts → summarize()`; the Inspector was never
  given the symmetric treatment. Closes the loop on
  `inspector-agent-conversation` (v0.4.6) — that ship gave us the resizable
  identity-tagged auto-scrolling panel; this ship gives the panel actual
  content per row.
- **Fix**: new pure selector at `src/inspector/selectors/formatRowPreview.ts`
  (kept separate from `summarizeSpan` because Flow nodes are 96 px wide
  with different constraints), per-kind preview table in spec
  (BASH command first line, FILE_* workspace-relative path with
  left-ellipsis, SUBAGENT_DISPATCH `agentType: prompt-clip` with
  prompt-fallback when agentType empty, TOOL_OTHER `toolName · args-clip`
  with first-input-key fallback when toolName empty, MCP/SKILL/HOOK args
  via `safeStringify`, etc.). Hard cap 120 chars, single line, ellipsis,
  full preview via `title` attribute hover. Mono for path/command kinds,
  sans for prose. Reuses existing `metaLine` (`FlowNodeDom.tsx:80-95`)
  for the optional duration / exit-code third line.
- **Owner-ish hint**: UI-only, surgical. Touches
  `src/inspector/AgentConversationBody.tsx` (one line in `ConvoRow`:
  swap `summarizeSpan(span)` for the new formatter; add `title` attr;
  optionally render `metaLine` as a 3rd line), new
  `src/inspector/selectors/formatRowPreview.ts`, new
  `tests/inspectorRowPreview.test.ts` (Vitest table, one case per kind).
  Preserves USER / ASSISTANT / THINKING branch unchanged (already shows
  full text). Preserves all empty-state variants from
  `replay-content-density` B3 (`loading` / `no-child` / `zero-turns` /
  `main-empty`) including the `dispatch-preview` row inside `no-child`
  (which now also gets the new formatter so even that fallback row never
  shows literal `subagent`).
- **Complexity**: S.
- **Source**: User dogfood feedback 2026-05-07 (verbatim Chinese with
  explicit reference to the `replay-content-density` left-column fix as
  the symmetry bar).
- **Spec**: `docs/features/inspector-row-detail/00-spec.md` (17 ACs;
  AC1–AC9 per-kind correctness, AC10–AC13 layout + truncation,
  AC14–AC17 regression guards including real-Tauri-shell evidence on
  ≥6 distinct kinds in the transcript)
- **Competitors**: `docs/features/inspector-row-detail/01-competitors.md`
  (5 deep + 1 noted-not-deep: Claude Code terminal as the gravitational
  reference, LangSmith trace inspector, Arize Phoenix span list, OpenAI
  Playground tool-use trace, Cursor IDE Composer chat / Continue.dev,
  Braintrust noted; 9-row capability comparison table; 3-sentence
  differentiation)
- **Open questions**: 4 Q-DESIGN (mono vs sans consistency, tool_other
  fallback strategy, truncation visual indicator, metaLine always-render
  vs toggle) + 3 Q-DEV (selector module location, safeStringify defense,
  cwd-prefix-stripping data flow) — captured in spec § Open Questions.
- **Stacks on**: `inspector-agent-conversation` (shipped 2026-05-06,
  commit `cbf4dd3`/`18b8189`) + `replay-content-density` (shipped
  2026-05-07). Pure additive on the Inspector row renderer; zero file
  overlap with the in-flight `subagent-status-and-roster-fix`
  (Rust parser + `deriveSubAgentStatus.ts` + `deriveRoleStatus.ts` —
  no Inspector touch).


> **Sequencing note**: All ten Now items are P0 and may run in parallel.
> session-agent-detail is a v0.4.1 hotfix layered on top of the shipped
> replay-node-graph v0.4; it reuses the same data plane and design system.
> perf-monitoring is a v0.4.2 cross-cutting feature whose touched files
> (`lib.rs`, new `src/perf/` + `src-tauri/src/perf/` + `tests/perf/`,
> instrumentation hooks in `App.tsx`) overlap minimally with the other
> three; landing it concurrently means each in-flight feature inherits
> the budget guard from day one rather than baselining against a moving
> target later. replay-detail-redesign is a v0.4.3 surgical UX hotfix on
> the shipped session-agent-detail surface; touches 4 files in
> `src/replay/`, no overlap with replay-node-graph iter-3's FlowCanvas
> work or perf-monitoring's instrumentation. They share the data plane
> (session-foundation IPC) and the design system (canonical kind→color
> table); no architectural conflict. Dev can start replay-node-graph as
> soon as Designer hands off 02-design.md, even while swimlane is still
> iterating.

### main-agent-strip-counters-split — v0.4.12 hotfix (ADDED 2026-05-07)
- **STATUS**: IN-PROGRESS (PM 2026-05-07) — spec at `docs/features/main-agent-strip-counters-split/00-spec.md`, competitors at `01-competitors.md`. 19 ACs (data semantics + acompact handling + files split + live-update perf + sub-agent classification + tests + real-Tauri-shell evidence). Differentiation: only tool that surfaces MAIN-vs-SUB cost split inside a session-replay UI (pew has math, no UI; ccusage has UI, no parent-vs-sub split — see `ccusage#313`). 4 Q-DESIGN + 4 Q-DEV logged.
- **Why**: Today's brainstorm + screenshot-on-real-session (90203e2c) revealed
  the MainAgentStrip counter row (`N spans · N files · Nm tok · started Xd ago`)
  is doing aggregate-only math that hides where cost / activity actually lives.
  Three concrete defects observed:
  1. **No main vs sub-agent split.** On the current 25 h session UI shows
     `2724 spans · 144m tok` total. Empirically: MAIN 30.8 M tok / SUB 81.3 M
     tok / acompact-snapshots 31.4 M tok. A single QA sub-agent invocation
     burned ~$215 alone — invisible in the rolled-up number. User cannot tell
     "is the parent or a sub-agent the cost sink?" without an external
     analyzer.
  2. **`tok` formula double-counts.** Currently sums `input + output +
     cacheRead + cacheCreate` flat. Anthropic pricing weights are
     1× / 5× / 0.1× / 1.25× respectively; cacheRead alone is ~50% of the
     4-field sum on this session. pew (`packages/cli/src/parsers/claude.ts:30`,
     `packages/web/src/lib/pricing.ts:211`) does it right —
     `inputTokens = input + cache_creation`, `cachedInputTokens = cache_read`,
     cost = `(input − cached)·price + output·outPrice + cached·cachedPrice`.
     We should mirror this and ALSO surface a `$X.XX` cost so users see what
     actually matters.
  3. **`started Xd ago` is wall-clock, not active time.** Session opened 25 h
     ago but only ~1.35 h was actual execution (17 idle gaps summing 24 h).
     UI claims "1d ago" which suggests slow agent — actually a long-paused
     session. Need both wall-clock AND active-duration, or at minimum label
     it honestly.
  4. **acompact files inflate spans.** `<sid>/subagents/agent-acompact-*.jsonl`
     are context-compaction snapshots (no meta.json, last-ts < first-ts) —
     not real sub-agent runs. Currently they get unioned into the parent's
     bucket, adding ~22% to the token count and an unknown fraction of spans.
     Spec must decide: exclude entirely, or surface as a separate "compact"
     row.
- **Acceptance criteria (draft — PM to expand)**:
  - AC1: MainAgentStrip shows three distinct counter rows: MAIN, SUB, TOTAL
    (or equivalent compact representation pending Designer call).
  - AC2: Each row shows `spans · files · tokens · cost`. Cost in `$X.XX` using
    pew-style weighted formula (model-aware pricing table; ship Opus/Sonnet/
    Haiku 4.x at minimum, fall back to "—" for unknown models).
  - AC3: Sub-agent row optionally drillable to a per-role breakdown
    (PM $X / DESIGNER $Y / DEV $Z / QA $W / REVIEWER $V) — defer to iter-2 if
    Designer scopes too large.
  - AC4: `started` label shows BOTH wall-clock ("1d ago") AND active duration
    ("active 1h 21m"). Active = sum of inter-span gaps < 5 min (threshold TBD
    by Designer).
  - AC5: acompact-*.jsonl files excluded from token/span counts by default;
    surfaced as a small "+ N compacts" footer if non-zero.
  - AC6: Files counter splits MAIN files vs SUB files (sub-agents touched
    different file set in real sessions).
  - AC7: Strip stays ≤80 px tall (was 36 px) — three stacked rows OR one
    dense row with tier prefixes; Designer's call.
  - AC8: All numbers update in real-time as new spans stream in (no full
    re-aggregate every tick — incremental selectors).
  - AC9: Cost calculation has unit tests against pew's known fixtures (port
    pew's pricing table tests).
- **Owner-ish hint**: Pure selector + presentational refactor. No new IPC,
  no Rust changes, no schema migration. Selector = `deriveMainAgentCounters.ts`
  (currently 49 LOC, will grow to ~150). Component = `MainAgentStrip.tsx`
  (currently 113 LOC). New: `pricing.ts` (port pew's table) + `formatCost.ts`.
  Tests update + add ~80 LOC.
- **Stability vs Claude Code**: pricing table is API-versioned, not session-
  format-versioned. Active-duration heuristic threshold should live in a
  single named constant for easy retune.
- **Complexity**: M. Real cost is the design call (one row vs three vs
  drill-down) plus the per-role breakdown decision.
- **Source**: User brainstorm 2026-05-07 + cross-reference with pew project
  (`/Users/mengxionghan/workspace/pew`) which has battle-tested cost math.
- **Competitors to study**: pew (token + cost normalization), claude-trace-
  replay (per-agent timeline), Anthropic Console (canonical pricing),
  ccusage / claude-cost (local cost trackers).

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
- **replay-detail-topology-card** (v0.5) — the 10× version of replay-detail-
  redesign. Replace the `<MainAgentStrip> + <SubAgentRollup> + <SubAgentCardList>`
  vertical stack with a true parent → children topology card mirroring the
  Overview Island pattern (`src/replay/overview/IslandMainCard.tsx` + friends).
  Live status pulses on each child node, last-action breadcrumb on the parent,
  inline drilldown without leaving the page. The current redesign (v0.4.3)
  is the parity bridge; this is the leapfrog. Strongly enabled by overview's
  existing cluster-layout primitives.
- **replay-subagent-status-classifier-fix** (v0.5) — **SUBSUMED 2026-05-07
  by Now/P0 `subagent-status-and-roster-fix`**. Original framing: rebucket
  "stuck" subagents whose completion event lives on the child JSONL.
  The new entry covers the same root cause via the layered fix
  (`tool_result → subagent_return` in parser.rs) plus the roster join.
- **workspace-presets** (v0.5+) — the 10× version of
  `window-default-fullscreen`. Named layout presets the user can swap
  with one keystroke: Triage (wide sidebar 320 + narrow inspector 480),
  Replay (current 225 / flex / 850), Inspect (narrow sidebar 200 +
  hidden middle + max inspector). Inspired by Slack's simplified-layout
  toggle and Linear's per-view "Set as default". Each preset persists
  its own column widths. Iter-1 ships static defaults; this is the
  user-controlled layered version.
- **window-state-restore** (v0.5+) — remember last window position +
  size + monitor. macOS-native via `tauri-plugin-window-state`.
  Out of scope for `window-default-fullscreen` iter-1 (which only
  spec's default-on-first-launch); follow-up if users complain about
  the maximized-on-every-launch behavior on multi-monitor setups.

---

## Recently added
- **2026-05-07 (main-agent-strip-counters-split)** — v0.4.12 hotfix
  spec landed. The MainAgentStrip counter row (`N spans · N files ·
  Nm tok · started Xd ago`) is wrong on all four dimensions on real
  sessions: (1) no MAIN-vs-SUB split (one QA dispatch ≈$215 invisible
  in `144m tok` total), (2) flat token sum overstates spend ~3×
  because cacheRead is ~50% of the four-field sum and is priced at
  ~10% of input, (3) `started 1d ago` is wall-clock not active time
  (25h session = ~1.35h actual exec), (4) acompact-snapshot files
  inflate counts ~22%. Spec ports pew's weighted token math
  (`packages/cli/src/parsers/claude.ts:30`) + cost formula
  (`packages/web/src/lib/pricing.ts:211`) verbatim, ships pricing
  for Opus 4.x / Sonnet 4.x / Haiku 4.x with source-default
  fallback (`—` for unknown models, never `$0`), adds an
  active-duration heuristic with `ACTIVE_GAP_THRESHOLD_MS = 5min`
  exposed as a single named constant for retune, and excludes
  `agent-acompact-*.jsonl` snapshots from primary counters
  (surfaced as a small `+ N compact snapshots` footer when
  non-zero). 19 ACs total — including AC18/AC19 requiring
  real-Tauri-shell screenshots per project memory ("QA must verify
  the real shipped artifact"). Pure selector + presentational
  refactor — no IPC / Rust / schema changes. Stacks on
  `replay-page-refactor-v2` (commit `cbf4dd3`); the redesigned strip
  is the only file blast radius for the visible component plus a new
  `pricing.ts` module. Out-of-scope (iter-2 candidates): per-role
  drill inside SUB tier, retroactive cost recomputation for old
  sessions, per-turn cost chart (reserved for `insights-usage`
  v0.6). Open questions: 4 Q-DESIGN (one row vs three; per-role
  drill in iter-1 vs iter-2; cost prominence; acompact footer
  treatment) + 4 Q-DEV (pricing module location for
  `insights-usage` reuse; selector split; whether new IPC needed for
  incremental aggregation; acompact detection rule
  authoritativeness vs `session_index.rs`).
- **2026-05-07 (inspector-row-detail)** — v0.4.11 hotfix on the
  right-column Inspector's `<AgentConversationBody>` shipped through
  `inspector-agent-conversation` (v0.4.6) + given empty-state polish
  by `replay-content-density` (v0.4.7). User dogfood (verbatim,
  screenshot-grounded): every tool / sub-agent / file row renders as
  `[KIND] [timestamp]\n<bare type word>` — `TOOL_OTHER 4:30:12 PM\ntool`,
  `SUBAGENT_DISPATCH 4:26:57 PM\nsubagent`. Root cause: `ConvoRow`
  (`AgentConversationBody.tsx:452-461`) calls the Flow-graph-tuned
  `summarizeSpan()` from `FlowNodeDom.tsx:38-77`, whose per-kind
  branches fall back to literal kind words when the data field is
  empty (`a.toolName || 'tool'`, `a.agentType || 'subagent'`). Same
  bug shape `replay-content-density` already fixed for the left
  main-agent band via `deriveLastAction.ts → summarize()` (with
  prompt-stub fallback for empty `agentType`); the Inspector was never
  given the symmetric treatment. Spec lands a new pure selector at
  `src/inspector/selectors/formatRowPreview.ts` with per-kind preview
  rules sourced from real corpus fixtures: BASH command first line,
  FILE_* workspace-relative path with left-ellipsis, SUBAGENT_DISPATCH
  `agentType: prompt-clip` with prompt-fallback when agentType empty,
  TOOL_OTHER `toolName · args-clip` with first-input-key fallback when
  toolName empty, MCP/SKILL/HOOK args via defensive `safeStringify`.
  Hard cap 120 chars, single line, ellipsis, full preview via `title`
  attribute hover (zero-cost native tooltip). Mono for path/command
  kinds, sans for prose. Reuses existing `metaLine` for the optional
  duration / exit-code third line. 17 ACs (AC1–AC9 per-kind correctness
  with 9+ Vitest cases, AC10–AC13 layout + truncation, AC14–AC17
  regression guards including real-Tauri-shell evidence on ≥6 distinct
  kinds in a transcript). 5 deep competitors (Claude Code terminal as
  the gravitational reference, LangSmith trace inspector, Arize Phoenix
  span list, OpenAI Playground tool-use trace, Cursor IDE Composer +
  Continue.dev) + 1 noted (Braintrust). 9-row capability comparison
  table. Differentiation: only one combining a kind-typed `AgentAction`
  discriminated union (so we pick a smart per-kind preview rule, not a
  generic `name + args` template) with a terminal-style two-line row
  + truncation-with-hover policy that LangSmith / Phoenix / Braintrust
  all miss. Effort S; touches 1 existing file (`AgentConversationBody.tsx`,
  one-line swap in `ConvoRow` + `title` attr + optional 3rd-line
  metaLine), adds 1 new selector + 1 new test. USER / ASSISTANT /
  THINKING rendering unchanged (already correct). Auto-scroll, pinned
  pill, lazy-fetch, all 4 empty-state variants preserved. Out-of-scope
  click-to-expand-full-payload deferred to future
  `inspector-row-drilldown` spec. Zero file overlap with the in-flight
  `subagent-status-and-roster-fix` (Rust parser + sub-agent selectors).
  Stacks cleanly on the v0.4.6 + v0.4.7 Inspector surface.
- **2026-05-07 (subagent-status-and-roster-fix)** — v0.4.10 hotfix on the
  Replay SUB-AGENTS tier shipped 2026-05-06 (`replay-two-tier-layout` +
  `replay-content-density`). Two screenshot-grounded bugs from real
  dogfood: (1) all sub-agents show status `stuck` (filter pills
  `0 done · 21 stuck`, card text `NO ACTIVITY 23h`) because the parser
  never emits `subagent_return` and the silence-heuristic in
  `deriveSubAgentStatus.ts:40` fires for every clean completion;
  (2) registered roster cards (PM/DESIGNER/DEV/QA/REVIEWER) all empty —
  every dispatch collapses into `OTHER ×9+` because `parser.rs:410`
  hardcodes `child_session_id: None` so the dispatch ↔ child-session
  `agentType` join is never made. Root causes traced (parser.rs:405-422,
  deriveSubAgentStatus.ts:28-40, deriveRoleStatus.ts:114-126),
  empirical fix viability verified across 4 real sessions
  (Bug 1: 134/135 = 99.3% `tool_result` join on `tool_use_id`; Bug 2:
  136/136 = 100% `agentType` match on `meta.json` and on
  `description` reverse-lookup). Layered fix recommended: (1) Rust
  emits `subagent_return` from `tool_result` (public contract, zero
  risk); (2) primary roster join via a new `SubagentStop`-hook-written
  `.claude/agent-viz-state/dispatches.jsonl` (schema we control);
  (3) fallback via `agent-*.meta.json` + `description` lookup
  (compatibility for historical sessions); (4) dynamic role list from
  existing `list_agent_roles` Tauri command (drop hardcoded 5-role
  assumption); (5) every layer degrades gracefully — never crash.
  Effort M (small surface but 5 coordinated layers); Bug 1 alone is S
  if Lead wants two-stage delivery. Subsumes Later
  `replay-subagent-status-classifier-fix` (same root cause, broader
  scope). Owner-ish cross-cutting: Rust parser + TS selectors + harness
  hook + small UI; touches `src-tauri/src/parser.rs`,
  `src/replay/selectors/deriveSubAgentStatus.ts`,
  `src/replay/selectors/deriveRoleStatus.ts`,
  `src/replay/SubAgentRosterStrip.tsx`, `src/replay/roleRoster.ts`,
  new `.claude/hooks/persist-dispatch.sh`. Stability matrix logged in
  the Now entry — green for the Anthropic-API joins, yellow for the
  internal-disk-layout dependency (already migrated once before),
  orange for the description-string coincidental join (used as
  fallback only).
- **2026-05-06 (main-agent-panel-clickable)** — v0.4.9 hotfix.
  Two coordinated dogfood failures on the just-shipped Replay surface
  consolidated into one ship. **B1**: `<MainAgentTier>` rounded panel
  looks fully clickable but only the inner 36-px `<MainAgentStrip>`
  carries `role=button` — clicks on the kind-tinted CurrentActionBlock
  body or panel padding do nothing, so `inspector-agent-conversation`
  never fires for the main agent on first try. Asymmetric vs.
  `<SubAgentCard>` (fully clickable per replay-content-density B3).
  Fix: lift handler to wrapper, add hover ring + 2 px selected ring,
  Enter/Space activation, stopPropagation on inner controls. **B2**:
  bucket chips default to `All` and surface a noisy `Stuck` chip even
  though stuck is currently misclassified (Later
  `replay-subagent-status-classifier-fix`). User wants status-aware
  **tabs** `Active (default) | All | Done | Failed` with Stuck merged
  into Failed for now. Fix: WAI-ARIA tablist with arrow-key nav, live
  count badges, default flips `null → 'active'`, session-switch reset
  lands on `'active'`, `<SubAgentCardList>` filter maps `failed` →
  `(failed ‖ stuck)`. Roster strip (canonical 5-role board) is
  intentionally NOT filtered by tabs. Drops `<RollupRecoveryNotice>`
  from replay-detail-redesign (obsolete with new defaults). 29 ACs
  (12 B1 + 14 B2 + 3 cross-cutting); 4 Decisions reasoned inline
  (D1 Stuck→Failed merge, D2 tabs not chips, D3 2 px ring + 3 px
  stripe, D4 roster independent); 7 pre-called Open Questions for
  Designer/Dev. 5 deep competitors: Linear sub-issues + status tabs,
  GitHub PRs Open/Closed inline count badges, Vercel deployments
  dropdown anti-pattern, Cursor 2.6.x→3.x parent-row clickability
  regression as cautionary tale, Datadog APM service page as parent+
  span analog. Differentiation: live-derived count badges (vs GitHub's
  stale-until-refetch), symmetric parent/child click contract (vs
  Cursor's regression), Stuck-merge restraint (vs Vercel's status-chip
  sprawl). Effort S; touches 6 files (MainAgentTier, MainAgentStrip,
  SubAgentRollup, SubAgentCardList, store.ts, replay.css). Zero
  overlap with perf-monitoring or replay-detail-redesign in-flight.
  Stacks cleanly on Replay surface at SHA `cbf4dd3`/`18b8189`/
  window-default-fullscreen pending. Note `replay-subagent-status-
  classifier-fix` already in Later — the Stuck-merge into Failed is
  reversible when that classifier ships (D1 reasoning).
- **2026-05-06 (window-default-fullscreen)** — v0.4.8 layout polish.
  Cold launch opens at hardcoded 1600×1000 — every user green-buttons it
  every launch. Even after maximizing, sidebar is hardcoded 317 px (user
  screenshot wants 225) and inspector defaults to a flat 560 regardless of
  viewport (screenshot shows ~850 / 2000 = 42 %). Spec: `maximized: true`
  in `tauri.conf.json`, sidebar 317→225, inspector default =
  `clamp(560, 0.42 × viewport, 1100)` computed at first paint from
  `window.screen.availWidth`, min-widths spec'd at every layer (sidebar
  200 / middle 480 / inspector 320 / window 1100 × 700). Side fixed,
  middle flex on OS resize (Mail/Notes/Finder convention). Sidebar
  resize handle deferred to iter-2. 22 ACs incl. real-Tauri-shell hero
  on 4 display sizes. 7 deep competitors: Apple Mail (persistence
  regression), VS Code (#89721 / #158603), Cursor (3 open right-sidebar
  regression threads — cautionary tale), Linear, Slack v4.48.92
  regression + simplified-layout-mode as workspace-preset north-star,
  Apple HIG NavigationSplitView, Tauri 2 native config. Differentiation:
  shipping the macOS-native baseline that VS Code, Cursor, Mail, Slack,
  Linear all partially fail at — open maximized, screenshot proportions
  reproduced on every display from 1440 → 5120 wide, no jumpy resnap.
  Proportional inspector default at first launch is unique across all
  6 competitors (they all open at fixed last-used regardless of current
  display, so docking a laptop to a 5K monitor leaves a 480-px inspector
  on a 5120-px screen). Nothing bumped — runs in parallel; touched
  files (`tauri.conf.json`, `App.css:17`, `store.ts.loadInspectorWidth`)
  do not overlap with replay-content-density / perf-monitoring /
  replay-node-graph iter-3. Effort S (~30 lines of diff). 10× version
  logged as Later `workspace-presets` (Triage / Replay / Inspect
  layouts à la Slack simplified-layout + Linear per-view default).
- **2026-05-06 (inspector-agent-conversation)** — Surgical UX hotfix
- **2026-05-06 (replay-content-density)** — Surgical hotfix on the
  just-shipped `replay-page-refactor-v2` + `inspector-agent-conversation`
  surfaces. Three concrete content-density failures from immediate user
  dogfood (screenshot-grounded): (1) `<CurrentActionBlock>` for the parent
  agent renders the literal string `subagent` because `deriveLastAction`
  excludes sidechain spans and `summarize()` for `subagent_dispatch` falls
  back to the empty `agentType`, while the terminal shows the dispatched
  sub-agent's actual `Search(pattern: …)` / `Read(...)` / `+13 more tool
  uses` stream; (2) the new `<SubAgentRosterStrip>` shows all 5 role cards
  as `—` because `deriveRoleStatus` only does case-insensitive exact match
  on `agentType` against the canonical `pm/designer/dev/qa/reviewer`
  roster, missing `general-purpose` Task dispatches entirely; (3) clicking
  ANY of 10 stuck sub-agent cards leaves the Inspector body empty —
  partial regression on `inspector-agent-conversation` (commit `cbf4dd3`/
  `18b8189`, shipped <1h before this report) due to three layered bugs:
  compact-variant `SubAgentCard` has no body click handler,
  `<AgentConversationBody>` doesn't lazy-fetch the child session JSONL
  when not in the parent's frame cache, and the empty-state copy is
  misleading for terminated sub-agents. Spec lands three coordinated
  fixes — B1 CurrentActionBlock drill-into-active-child, B2 active role
  card density + synthetic OTHER aggregator, B3 compact-variant click
  wiring + lazy-fetch + 3-way honest empty-state copy with mirrored
  status badge. 24 ACs (B1 6 / B2 6 / B3 8 / cross-cutting 4) including
  a real-Tauri-shell repro of the 10-stuck-cards bug. 6 deep competitors:
  Claude Code terminal itself + open Anthropic feature request
  [#48246](https://github.com/anthropics/claude-code/issues/48246) as the
  gravitational reference (the request is exactly what we're shipping;
  we get there first because our JSONL data plane is already typed);
  Vibe Island as the third-party benchmark cited in that issue; Temporal
  Web UI for the dashed-pulse active-step rendering; LangSmith for the
  trace-inspector baseline + the unaddressed cancelled-run empty-state
  gap ([langsmith-sdk #2172](https://github.com/langchain-ai/langsmith-sdk/discussions/2172));
  Arize Phoenix for empty-attribute panel behaviour ("instrumentation
  gap, not a UI defect" — exactly the wrong stance for our user);
  Cursor IDE Composer for the single-agent reference. Differentiation:
  only one of the six combining a parent live-action panel that drills
  into the dispatched sub-agent's actual tool calls + a fixed-roster
  status board + a click-to-conversation inspector with three honest
  empty-state copies — in one column. Closes the loop on three of the
  last four shipped features (`replay-detail-redesign`,
  `replay-page-refactor-v2`, `replay-two-tier-layout`,
  `inspector-agent-conversation`) which currently render as decorative
  chrome around empty content. Nothing bumped — runs in parallel with
  the existing P0 set; touched files (`CurrentActionBlock.tsx`,
  `deriveLastAction.ts`, `deriveRoleStatus.ts`,
  `SubAgentRosterStrip.tsx`, `SubAgentCard.tsx`,
  `AgentConversationBody.tsx`) are all UI-only and don't overlap with
  perf-monitoring or replay-node-graph iter-3. Effort M (small surface
  area but B1 drill-into-child + B3 lazy-fetch + 3 empty states need to
  land coordinated). Top risk: B1 Q-DEV-3 — the drill-into-child logic
  needs the child session's spans available to a selector running on
  the parent's render, which may need either a wider IPC payload or a
  cross-session selector pass; spec leans toward selector-only (no IPC
  change) but flags for Dev confirmation.

  on the right-column Inspector after the just-specced
  `replay-two-tier-layout`. Three concrete failures from user dogfood:
  (1) drag-handle is a 4-px invisible strip with default 480 px width
  — users sweep past it and conclude "调整无效"; (2) clicking a main-
  agent or sub-agent on Replay does not reliably swap the Inspector to
  that agent's full conversation, even though `<AgentConversationBody>`
  already exists and already auto-scrolls; (3) panel chrome reads a
  generic "Inspector" with no above-the-fold MAIN vs. SUB identity.
  Spec lands: 8-px hit area + 60% accent hover + 560 default + 1100
  max + keyboard resize + double-click reset; selection wiring audit
  across `<MainAgentStrip>`, `<SubAgentCard>`, `<SubAgentRosterStrip>`
  with selection surviving auto-follow ticks; dedicated
  agent-conversation header carrying MAIN AGENT (blue) / SUB AGENT
  (purple) badge + agent label + turn-count chip; route both Flow and
  Replay through `<AgentConversationBody>` on agent-selection
  (`scroll-behavior: auto`, no animation, jumps direct), with pinned-
  only refinement + "↓ N new" pill if user has scrolled up (Designer
  call vs. strict-always-jump per Q-DESIGN-1). 26 ACs. 5 deep
  competitors (VS Code + react-resizable-panels for the resize
  baseline, LangSmith trace inspector, Arize Phoenix Sessions view,
  Cursor IDE subagent chat, Braintrust multi-agent logs).
  Differentiation: only one of the five combining a resizable single
  panel that flips identity-aware between span detail (Flow click)
  and full-transcript scrollback (agent click); only one whose chrome
  actually labels MAIN vs. SUB above the fold rather than burying it
  in tree position. Where Phoenix has the transcript view but on a
  separate page, and Cursor has the right resize affordance but loses
  subagent identity entirely, this Inspector unifies both jobs in one
  column. Resize handle + default width + persistence finally meet
  VS Code's bar — the baseline expectation that none of the LLM-trace
  tools (LangSmith / Phoenix / Braintrust) currently clear. Nothing
  bumped — runs in parallel with the existing P0 set; touched files
  (`Inspector.tsx`, `inspector.css`, `AgentConversationBody.tsx`,
  `store.ts`, `MainAgentStrip.tsx`, `SubAgentRosterStrip.tsx`, plus
  one new selector) don't overlap with the v0.4.4 / v0.4.5 left-
  column work, replay-node-graph iter-3, or perf-monitoring. Effort
  is S — the conversation component already exists; this is wiring
  + chrome + a 4-px-to-8-px handle change. Estimated CC ~30 min;
  human ~3-4 hours. Top risk: pinned-only-with-pill auto-scroll
  (AC19) deviates from user's literal "直接展示到最新的内容" — flag
  for Designer in Q-DESIGN-1 (one-line code flip either way).


- **2026-05-06 (replay-two-tier-layout)** — Stacked iteration on top of
  the just-shipped `replay-page-refactor-v2`. User-reported screenshot
  with red box annotation: the new `<CurrentActionBlock>` looks
  visually orphaned from the `MAIN AGENT` counters row above it
  because every section on the page is rendered as a flat sibling
  band on the same neutral background, separated only by hairlines.
  The page IS a two-tier hierarchy (main-agent parent + sub-agent
  children) but reads as a flat 5-row stack. Spec lands two new
  presentational wrappers — `<MainAgentTier>` grouping strip +
  current-action, `<SubAgentsTier>` grouping rollup + roster +
  card list — each with rounded-panel chrome, distinct background
  tint, left-edge tier-accent stripe, and loud tier header. The
  two tiers are separated by `--space-4` of page background so the
  parent/children topology reads in <1 s. 19 ACs including a
  manual "1-second glance" test (AC15) where a fresh teammate
  must point at the inter-tier boundary without reading any
  labels. 5 deep competitors (Activity Monitor process tree,
  Datadog APM trace waterfall, Temporal Workflow UI, Inngest
  function runs, Linear sub-issues). Differentiation: only one
  combining explicit tier-container chrome (Temporal/Datadog) +
  left-edge tier-accent (Activity Monitor) + a live-action
  callout inside the parent tier (no competitor) + a fixed-roster
  status board inside the children tier (no competitor — Inngest
  is closest but flat). Nothing bumped — runs in parallel with
  the existing P0 set; pure additive layout, ≤4 hours of Dev. No
  new selectors, IPC, or store changes. Natural scaffolding for
  the future `replay-detail-topology-card` (10× version).

- **2026-05-06 (replay-page-refactor-v2)** — Stacked iteration on top of
  `replay-detail-redesign` (still in reviewer phase). Two screenshot-
  grounded failures from the user's live dogfood: (1) the main agent's
  current LAST action gets ellipsis-clipped on the same row as the
  counters — the single most important text on the page is the one being
  truncated; (2) the sub-agents area is dead space when no Task subagent
  is dispatched, even though the harness has a fixed roster of 5
  registered roles. Spec lands two visual additions: a dedicated
  `<CurrentActionBlock>` (64–96 px, kind-tinted, 3-line wrap, never
  mid-string-clipped) replacing the inline LAST breadcrumb, and a new
  `<SubAgentRosterStrip>` that always renders all 5 role cards
  (`pm / designer / dev / qa / reviewer`) sourced from `.claude/agents/
  *.md`, with states `idle / active / recently-finished / error` and a
  `×N` badge for multi-active. Page mission restated: real-time
  situational awareness of who is doing what across the agent team,
  glanceable in <2 s. 18 ACs. 5 deep competitors (GitHub Actions parallel
  jobs, Vercel deploy live log, Temporal pending-activities, Inngest
  functions list, LangSmith run tree). Differentiation: only one of the
  five sources the worker roster from the user's own filesystem (the
  registry IS the harness config); combines Vercel's tinted live-log
  panel + Inngest's always-visible registered-function list in a single
  page no competitor offers; explicitly fixes the "live action gets
  ellipsis-clipped" failure shared by LangSmith, Inngest, and our own
  prior iter. Nothing bumped — runs in parallel with the existing P0
  set; touches `MainAgentStrip.tsx` (1-line delete), adds two new
  components and one selector, plus possibly one new Tauri command for
  the agent registry read. Stacks cleanly on `replay-detail-redesign`;
  if its reviewer blocks, this holds.

- **2026-05-06 (replay-detail-redesign)** — `replay-detail-redesign` inserted
  as Now/P0 v0.4.3 surgical UX hotfix. Real-session dogfood (single prompt +
  9 Task subagents) showed the Replay detail page printing the prompt twice
  (header + main-agent strip) and defaulting the subagent filter to the empty
  `active` bucket while 9 subagents existed in `stuck` — list rendered "No
  sub-agents match this filter" beside a `9 stuck` pill. Spec lands three
  fixes: drop prompt body from `<MainAgentStrip>`, add a default-active "All"
  pill plus auto-recovery notice when the active filter empties out, and
  reset `subAgentStatusFilter` on session-switch. 14 ACs. 4 deep competitors
  (LangSmith trace tree, Sentry waterfall, GitHub Actions workflow run page,
  Linear sub-issues). Differentiation: (a) intent-on-top + metadata-below
  (no agent tool renders user prompt cleanly today — LangSmith uses class
  names, GitHub uses commit SHA), (b) auto-recovery filter (Sentry / GitHub /
  Linear all leave users staring at empty filtered lists), (c) last-action
  breadcrumb on the parent (bridges to the topology-card 10× follow-up).
  Two follow-ups added to Later: `replay-detail-topology-card` (v0.5 10×)
  and `replay-subagent-status-classifier-fix` (v0.5 separable bug). Nothing
  bumped — runs parallel with the existing P0 quartet; touched files
  (`MainAgentStrip.tsx`, `SubAgentRollup.tsx`, `SubAgentCardList.tsx`,
  `store.ts`) don't overlap with replay-node-graph iter-3 (FlowCanvas /
  Step Inspector) or perf-monitoring (instrumentation hooks).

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
