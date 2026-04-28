# replay-node-graph — Competitive Analysis

**Compiled**: 2026-04-27 · **PM**: subagent dispatched by Lead

This is the deep view for v0.3's replay surface. The cross-feature landscape
lives in the Obsidian vault at
`/Users/mengxionghan/workspace/Private/docs/Projects/Agent-Viz/101- Claude-Code-Session-Replay-Landscape.md`;
this file is replay-specific.

The user's brief named two competitors directly: **claude-trace-replay** ("the
P1 north star") and **agents-observe** ("strong on live, weak on deep replay").
We compare against those two head-on, then fan out to the four general-purpose
LLM observability platforms a Claude Code user is likely to evaluate against:
Langfuse, Phoenix (Arize), Helicone, Braintrust. Plus claude-flow as the
Claude-Code-specific point of comparison the user mentioned.

---

## C1 — harrylettering/claude-trace-replay  (the named bar)

**URL**: https://github.com/harrylettering/claude-trace-replay
**Stars**: 71 (as of 2026-04-22) · **LOC**: 24.7k · **License**: MIT
**Stack**: React 18 + TS + Vite + Tailwind + Recharts + Framer Motion + Zustand
+ XYFlow/React Flow

**Data source**: jsonl directly (local file upload in browser). A `server.cjs`
exists for AI-analysis call-outs to a local Claude CLI, but **the replay flow
itself does not require the Anthropic SDK proxy** — that's a misconception in
the original brief that this analysis corrects. We do not beat them on
"jsonl-direct" because they already have it.

### What they ship

| Capability | Implementation |
|------------|----------------|
| 9 workspace tabs | Session Overview, Session Timeline, Agent Flow (animated), Conversation Flow (XYFlow tree), Token Usage (Recharts), AI Analysis, Prompt Optimizer, Session Compare, Real-Time Log |
| Animated call graph | Agent Flow view — "watch the call graph animate step by step" |
| Step / pause controls | Yes (Framer Motion + Zustand "playback hooks" directory) |
| Conversation tree | XYFlow / React Flow, parent-child via `parentUuid` |
| Token chart | Recharts per-turn line + spike detection |
| AI retrospective | `server.cjs` calls local Claude CLI |
| Session compare | A/B side-by-side via stored sessions |

### What they do well (and we should learn from)

1. **The Framer Motion + Bloom aesthetic** — their Agent Flow demos are visually
   stunning in the README. We adopt the *idea* of the playhead-glow on the
   current node but at a lower visual cost (single 2 px ring + 12 px alpha glow,
   not their multi-pass bloom which is gorgeous on demo videos and miserable on
   GPU after 5 minutes).
2. **`react-diff-viewer-continued`** — they vetted it; it works on Claude
   Code's edit payloads. We use the same lib (saves us a bake-off).
3. **9-tab affordance** as a model for "what kinds of inspection does the user
   want." We collapse this differently (one canvas with view-toggle + drawer)
   but the *kinds of detail* we surface in the drawer come straight from their
   tab list (Token Usage chart inspired the drawer's token-usage chip).
4. **`parentUuid` + `isSidechain`** as the parser primitives — we already use
   these in session-foundation; they validated the approach.

### What they do badly / miss (where we beat them)

| Gap | Their version | Our version |
|-----|---------------|-------------|
| **Typed action vocabulary** | Tool calls render generically — payload + name in a card. `mcp_tool_call`, `skill_invoke`, `subagent_dispatch`, `hook_fired` all look the same shape | 19 first-class `AgentAction` kinds; per-kind drawer body; canonical color/icon/shape from `DESIGN-SYSTEM.md`. MCP gets two-pane args/result; skill gets violet diamond; sub-agent dispatches open inline brackets |
| **Sub-agent fidelity** | Conversation Flow renders parent-child via `parentUuid` as a tree, but sub-agents (Task tool) are not first-class — they're indistinguishable from any other parent-child link | `subagent_dispatch` / `subagent_return` are first-class kinds; sub-agent sub-rows render as inline brackets in timeline AND as React Flow group nodes in graph; cross-session navigation when `childSessionId` resolves to another indexed session |
| **Native macOS** | Web app — runs in a browser tab | Tauri 2 native — menubar (v0.5), keyboard shortcuts that don't fight Cmd-W / Cmd-T browser bindings, NSWindow-grade chrome, system-native scrolling |
| **Search inside session** | Timeline is described as "Searchable" but there's no overlay-style search with frame jumping. Users browse | `/` or `⌘ F` overlay, live filter, frame ticks in ruler, jump-to-match. 50 results visible. Regex + case toggles |
| **Real diff** | They use `react-diff-viewer-continued` already — this is a tie, not a beat. We honestly call this even | (parity) |
| **Same data plane as live view** | Pure replay tool. To use it for a currently-running session you'd manually re-load the jsonl | One Tauri app: swimlane (v0.2) and replay (v0.3) read from the same `SessionIndex`; opening replay from a swimlane row click is one click; live sessions auto-advance the playhead |
| **Bookmarks / annotations** | None | `B` to bookmark, glyphs in ruler, persistent per session via localStorage |
| **Performance on large sessions** | README acknowledges "large session performance needs improvement" | AC8: 1000-span at 4× without dropping frames; AC10: < 800 ms initial render |
| **Streaming / live attachment** | "Post-hoc replay only" — no streaming | Live mode with `● LIVE — auto` and `+N new` chip |
| **Distribution** | npm install + dev server, no packaged binary | DMG (Tauri build) for v1.0 |

### What we explicitly steal

- React Flow for the graph view (they validated the lib for this exact use case).
- `react-diff-viewer-continued` for `file_edit`.
- The "playhead glow on current node" Bloom aesthetic, toned down.
- The kinds-of-inspection model from their 9 tabs (collapsed into our drawer).

### What we explicitly reject

- 9 separate tabs — we collapse to one canvas + view-toggle + drawer. Tabs
  fragment the user's mental model; we keep the playhead and selection global.
- Their multi-pass Bloom — pretty but expensive.
- Their AI Analysis tab and Prompt Optimizer — those are v1.0 in our roadmap
  (session-compare).

### Reference URLs

- Repo: https://github.com/harrylettering/claude-trace-replay
- Screenshots:
  - https://github.com/harrylettering/claude-trace-replay/raw/main/docs/screenshots/session-overview.png
  - https://github.com/harrylettering/claude-trace-replay/raw/main/docs/screenshots/agent-flow-bash.png
  - https://github.com/harrylettering/claude-trace-replay/raw/main/docs/screenshots/agent-flow-assistant.png
  - https://github.com/harrylettering/claude-trace-replay/raw/main/docs/screenshots/conversation-flow.png
  - https://github.com/harrylettering/claude-trace-replay/raw/main/docs/screenshots/session-timeline.png

---

## C2 — simple10/agents-observe  (the other named competitor)

**URL**: https://github.com/simple10/agents-observe
**Stars**: 507 · **LOC**: 27.5k · **License**: MIT
**Stack**: Web dashboard, WebSocket-streamed events from Claude Code hooks
(PreToolUse / PostToolUse / SubagentStart)

### What they ship

- Live multi-agent dashboard with swimlane (`agent-lane.tsx`)
- Live ↔ Rewind one-click toggle (`timeline-rewind.tsx`)
- Hierarchical agent model — "the full agent hierarchy — which subagent was
  spawned by which parent"
- Tool event dedup (PreToolUse + PostToolUse merged)
- Browse archived sessions by human-readable name

### What they do for "deep replay" — and where they fall down

| Gap | Their version | Our version |
|-----|---------------|-------------|
| Step / pause / speed playback | **No.** Replay is event-list scrub | Full step / pause / 0.5–8× speed / scrubber, with frame-ordinal model |
| Node-graph view | **None.** Pure table/list with expandable rows | Graph view with React Flow group nodes for sub-agents |
| Per-frame inspection | Click row to expand inline | Dedicated drawer with per-kind body (richer for MCP, file_edit, sub-agent) |
| Real diff for file edits | **No** — payload as JSON | `react-diff-viewer-continued` |
| Search inside session | Filter by agent / event type, no full-text inside payloads | Full-text across 11 readable fields incl. inside `bash.stdout`, `mcp.result`, etc. |
| Native desktop | Web — Docker / Node service | Tauri 2 native |

Their strength is **live N-agent overview**, which is what the agent-viz v0.2
swimlane targets. They are the bar to beat in v0.2, **not** in v0.3 — for
single-session replay they don't really compete.

### What we steal

- Their `parentUuid` + sub-agent hierarchy approach validated session-foundation's
  schema choices. (Already incorporated.)
- Nothing replay-specific from them in v0.3.

### Reference URLs

- Repo: https://github.com/simple10/agents-observe
- Demo gif: https://raw.githubusercontent.com/simple10/agents-observe/videos/docs/assets/dashboard.gif

---

## C3 — Langfuse (SaaS, general-purpose LLM tracing)

**URL**: https://langfuse.com/docs/observability/features/sessions

### What they ship (per March-2025 redesign, current as of 2026-04)

- Tree / Timeline toggle for nested observations
- Customizable view settings (show/hide scores, comments, metrics)
- Full-text search added May 2025
- Per-span detail panel with input/output, latency, cost
- Session view groups multiple traces under one session id

### Where they fall down for our use case

| Gap | Their version | Our version |
|-----|---------------|-------------|
| Step / play / scrub | None — static trace navigation | Full playback model |
| Claude Code-specific kinds | Generic "observation" type with categories (LLM/tool/span) | 19 typed `AgentAction` kinds, with `skill_invoke`, `mcp_tool_call`, `subagent_dispatch` first-class |
| Sub-agent (Task tool) treatment | Generic nested span — would render as another tree node | First-class with brackets + group nodes |
| Local-first | Cloud SaaS (or self-hosted Docker) | Tauri local-first, zero-config, no API key |
| Diff rendering | None for file edits | Real unified diff |
| Bookmark | None | Yes |

Langfuse is **the right tool** for an OpenAI-first multi-agent stack with
arbitrary LLM providers. For Claude Code specifically, its generic data model
loses everything that makes Claude Code's session structure interesting (skills,
MCP, sub-agents).

### Reference URLs

- Sessions docs: https://langfuse.com/docs/observability/features/sessions
- New trace view changelog (Mar 2025): https://langfuse.com/changelog/2025-03-19-new-trace-view
- Original timeline view (Jun 2024): https://langfuse.com/changelog/2024-06-12-timeline-view

---

## C4 — Phoenix (Arize, OSS LLM tracing)

**URL**: https://arize.com/docs/phoenix/tracing/llm-traces

### What they ship

- Waterfall trace view with hierarchical nested spans (LLM, tool, retrieval kinds)
- Per-span detail panel with input/output JSON, attributes, evals
- Project + Session organization
- Annotations, metrics, evaluation overlays

### Where they fall down for our use case

| Gap | Their version | Our version |
|-----|---------------|-------------|
| Step / play / scrub | None | Full playback |
| Claude Code-aware | OpenInference / OpenTelemetry generic schema | Claude Code-native parser, jsonl direct |
| Visual node graph | None — only waterfall | Yes (graph toggle) |
| Diff for tool calls that edit files | Renders payload JSON | Real unified diff |
| Local-first desktop | Self-hosted server / cloud | Tauri |

Phoenix is a great LLM-eval and tracing tool aimed at apps using OpenInference
SDKs. It does not understand Claude Code's session format at all.

### Reference URLs

- Tracing concepts: https://arize.com/docs/phoenix/tracing/concepts-tracing/what-are-traces
- Tracing overview: https://arize.com/docs/phoenix/tracing/llm-traces

---

## C5 — Helicone (session replay via header-defined paths)

**URL**: https://docs.helicone.ai/features/sessions

### What they ship

- Parent-child session tree built from `Helicone-Session-Path` header (`/parent/child/grandchild`)
- Duration distribution chart per path
- LLM-call-level inspection

### Where they fall down

| Gap | Their version | Our version |
|-----|---------------|-------------|
| Step / play / scrub | None | Yes |
| File edit / bash / MCP fidelity | Generic LLM call payload | Per-kind drawer body |
| Source | Requires routing LLM calls through Helicone proxy | Reads jsonl from disk, no proxy |
| Sub-agent first-class | Path-string convention only | First-class kind + bracket UI |

Helicone is built around the LLM-call-as-the-unit; agent-viz is built around
the session-as-the-unit with typed actions. Different abstractions; we win on
the Claude Code shape.

### Reference URL

- Sessions: https://docs.helicone.ai/features/sessions

---

## C6 — Braintrust span timeline

**URL**: https://www.braintrust.dev/docs/guides/traces

### What they ship

- Trace + nested span model (eval / task / llm / function / tool / score)
- Span detail with inputs / outputs / metadata / metrics / scores
- Auto-instrumentation for OpenAI / Anthropic / LangChain / Vercel AI SDK
- Eval-and-score-oriented (their primary use case is evals, not session replay)

### Where they fall down

- Same as Phoenix / Langfuse — generic schema, no Claude Code session shape, no
  playback, no node graph DAG, requires SDK instrumentation to capture spans
  (we read jsonl directly).

### Reference URL

- Traces: https://www.braintrust.dev/docs/guides/traces

---

## C7 — claude-flow

**URL**: https://github.com/ruvnet/claude-flow

Per WebFetch: the page describes session management hooks and session commands
but does not document any replay or trace visualization features. claude-flow
is an **orchestration / workflow** layer for Claude Code, not a viz tool. It
does not compete with replay-node-graph; it would be a *consumer* of agent-viz
if anything.

---

## Comparison table — capabilities × competitors

Rows = capability. Columns = competitors and us. Legend: ✅ shipped well, 🟡
partial, ❌ missing, — N/A.

| Capability | trace-replay | agents-observe | Langfuse | Phoenix | Helicone | Braintrust | claude-flow | **agent-viz v0.3** |
|---|:--:|:--:|:--:|:--:|:--:|:--:|:--:|:--:|
| Reads Claude Code jsonl directly | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ (different purpose) | ✅ |
| Step / pause | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | — | ✅ |
| Speed control 0.5–8× | 🟡 (some speed) | ❌ | ❌ | ❌ | ❌ | ❌ | — | ✅ |
| Time-ruler scrubber | 🟡 | 🟡 (rewind) | ❌ | ❌ | ❌ | ❌ | — | ✅ |
| Vertical waterfall timeline | ✅ | 🟡 | ✅ | ✅ | 🟡 | 🟡 | — | ✅ |
| Node-graph DAG view | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | — | ✅ (toggle) |
| 19 typed AgentAction kinds | ❌ (generic) | 🟡 | ❌ | ❌ | ❌ | ❌ | — | ✅ |
| Sub-agent first-class (bracket / group node) | 🟡 (parentUuid only) | ✅ | ❌ | ❌ | 🟡 (path) | ❌ | — | ✅ |
| Cross-session sub-agent navigation | ❌ | ❌ | 🟡 | ❌ | 🟡 | ❌ | — | ✅ |
| Real unified diff for file_edit | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | — | ✅ |
| MCP tool call detail (args/result two-pane) | 🟡 (generic JSON) | 🟡 | ❌ | ❌ | ❌ | ❌ | — | ✅ |
| Skill invoke first-class | ❌ | 🟡 | ❌ | ❌ | ❌ | ❌ | — | ✅ |
| Search inside session (overlay + jump) | 🟡 (browse) | 🟡 (filter only) | ✅ | ✅ | ❌ | 🟡 | — | ✅ |
| Bookmarks / annotations | ❌ | ❌ | ✅ (annotations) | ✅ | ❌ | ✅ (scores) | — | ✅ |
| Live mode (auto-advance playhead) | ❌ | ✅ | 🟡 (real-time traces) | ✅ | 🟡 | 🟡 | — | ✅ |
| Native desktop | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | — | ✅ |
| Local-first (no proxy / cloud) | ✅ | ✅ (self-host) | ❌ (or self-host) | ✅ (self-host) | ❌ | ❌ | ✅ | ✅ |
| Token chart per turn | ✅ | 🟡 | ✅ | ✅ | ✅ | ✅ | — | ❌ (deferred to v0.6 insights) |
| AI retrospective | ✅ | ❌ | 🟡 | ✅ (evals) | ❌ | ✅ | — | ❌ (deferred to v1.0) |
| Session A/B compare | ✅ | ❌ | ✅ | ✅ | ❌ | ✅ | — | ❌ (deferred to v1.0) |

---

## Differentiation — three sentences

1. **agent-viz v0.3 replay is the only single-session deep replay that turns
   Claude Code's typed-event vocabulary into the visual surface** — 19 first-class
   `AgentAction` kinds with per-kind drawer bodies (proper diff for `file_edit`,
   two-pane args/result for `mcp_tool_call`, bracket-tree expansion for
   `subagent_dispatch`), instead of the generic "tool-call card" that every
   competitor (including the named bar, claude-trace-replay) falls back to.
2. **Sub-agent fidelity** is our deepest moat: the inline bracket in timeline
   view + React Flow group nodes in graph view + cross-session navigation when
   `childSessionId` resolves to another indexed session — this is the Task-tool
   topology that no other tool renders end-to-end.
3. **Same data plane as the live swimlane** means a swimlane row double-click
   opens replay in one click, with no re-parse, no re-load, no proxy — which is
   the integration claude-trace-replay (replay-only) and agents-observe
   (live-only) structurally cannot ship.

We **do not** beat claude-trace-replay on jsonl-direct ingestion (they have
that), on diff library (we use the same one), or on raw Bloom prettiness
(theirs is gorgeous). We beat them where the typing matters.

---

## What this analysis changes in the spec

- **Removed** the "we beat them on jsonl-direct" line from the original brief —
  fact-checked against their actual implementation.
- **Added** the explicit "differentiator: typed-action vocabulary in the drawer"
  to the spec's Problem section.
- **Confirmed** `react-diff-viewer-continued` as the diff library (validated by
  trace-replay's production use).
- **Toned down** the Bloom glow spec to a single 2 px ring + 12 px alpha
  (vs trace-replay's multi-pass), justified by performance acceptance criteria.

---

## Iter-3 competitor refresh (2026-04-28)

Re-fetched the three named references with a focus on (a) how they render node interiors and (b) what their right-side panel shows. Iter-1's deep landscape (C1–C7) still stands; this is a targeted top-up.

### R1 — claude-trace-replay / Agent Flow (the original visual reference)

- **URL**: https://github.com/patoles/agent-flow (the iter-1 doc named harrylettering/claude-trace-replay; on re-search the active named "Agent Flow" project users compare us against is patoles/agent-flow, a VS Code extension with the same visual language)
- **Show HN**: https://news.ycombinator.com/item?id=47528814
- **Reddit thread**: https://www.reddit.com/r/ClaudeAI/comments/1s286nb/agent_flow_a_beautiful_way_to_visualize_what/
- **Node interior**: their README screenshot caption is just "Agent Flow visualization" — the README does not describe the interior. From the public screenshot (HN/Reddit thread): rounded rect with **agent name** + **tool icon** + **status dot**, kind-tinted background, connector lines between consecutive nodes. They render labels and icons inside nodes — we currently do not. **Their floor is our ceiling for iter-3.**
- **Right panel**: per Show HN comments, "click into any agent or tool call to inspect it" — a side panel with the tool name, args, and result. Generic two-pane layout. They do **not** label the panel as having a name; users discover its purpose by clicking. **This is exactly the discoverability hole the user complained about. Iter-3 § 3 explicitly fixes this with a titled bar.**
- **What they do well**: clean visual idiom, smooth interactions, popular VS Code home (low setup friction), multi-session view.
- **What they do badly / miss**: VSCode-only (no native macOS shell), no labeled panel purpose, no typed-action depth (generic tool-call rendering), live-mode story unclear from public artifacts.

### R2 — Datadog APM Trace View (industry-standard inspector layout)

- **URL**: https://docs.datadoghq.com/tracing/trace_explorer/trace_view/
- **Service map URL**: https://docs.datadoghq.com/tracing/services/services_map/
- **Node interior** (flame graph spans): each span = a colored bar with the **service + operation + resource name** rendered inline at left-justify, latency at right. Color = service. Spans without text are unreadable; Datadog never ships a flame-graph with empty bars. **Validates our iter-3 § 4 decision: text + icon must live inside the node.**
- **Detail panel**: docs explicitly enumerate **8 tabs** in the panel (Span Info / Infrastructure / Logs / Processes / Network / Security / Profiles / Span Links) — the panel is *unmistakably* an inspector because it has a tabbed header with named purposes. We adopt the *spirit* (a labeled, action-rich inspector) but not the surface (we don't need 8 tabs; one well-titled inspector is enough at our scope).
- **Layout note**: Datadog's panel is a **height-adjustable bottom panel**, not a right-side. We considered this for iter-3 but rejected: bottom panels eat the canvas's vertical real estate, and our canvas is already vertically scarce (4 lanes × 64px row height). Right-side is the better fit for a 4-lane vertical-flow layout. We keep the right-side placement and borrow the *label-the-purpose* discipline.
- **What they do well**: every visible UI zone has a name; tabs make affordances obvious; flame-graph color discipline.
- **What they do badly / miss**: deeply specialized for HTTP traces; LLM/agent semantics absent.

### R3 — Langfuse / W&B Weave / LangSmith (LLM observability cluster)

- **URLs**: https://langfuse.com/blog/2024-07-ai-agent-observability-with-langfuse · https://www.langchain.com/articles/agent-observability · https://wandb.ai/onlineinference/genai-research/reports/A-guide-to-LLM-debugging-tracing-and-monitoring--VmlldzoxMzk1MjAyOQ
- **Node interior**: all three render trace nodes as text rows in a tree (LangSmith "execution tree" view) — they do **not** ship an animated topology canvas. The visualization is sufficient for debugging but not for the "watch a session" elevator pitch our users want. We inherit nothing visually from them.
- **Right panel**: LangSmith's right-side detail panel shows raw input/output JSON + cost + latency + a "Polly" AI assistant pane. The panel is **labeled** at top ("Run details") and tabbed (Input / Output / Metadata / Feedback). Same lesson as Datadog: name the panel.
- **What they do well**: typed metadata, cost/latency surfacing, AI explainer (Polly).
- **What they do badly / miss**: no animated topology — text-only, which is exactly the iter-1 critique the user leveled at us. They are not a hero-canvas competitor.

### Iter-3 takeaways

| Capability | Agent Flow (patoles) | Datadog APM | Langfuse/LangSmith | agent-viz iter-2 (today) | agent-viz iter-3 (target) |
|---|---|---|---|---|---|
| Node interior shows icon + label + summary | ✅ | ✅ | ✅ (text rows) | ❌ (empty rects) | ✅ |
| Per-kind color visible | ✅ | ✅ | n/a | ❌ (CSS-var bug) | ✅ |
| Bezier edges between consecutive nodes | ✅ | flame-graph implies via stacking | n/a | ❌ (single edge) | ✅ |
| Right panel has a labeled title/purpose | ⚠️ (no title) | ✅ (8 tabs) | ✅ ("Run details") | ❌ | ✅ |
| Right panel has verb actions | ⚠️ (limited) | ✅ (jump to logs etc.) | ✅ | ❌ | ✅ |
| Live mode | unclear | ✅ | ⚠️ | ✅ | ✅ |
| Native desktop | ❌ (VSCode only) | ❌ (web) | ❌ (web) | ✅ Tauri | ✅ Tauri |
| Typed-action depth (19 kinds) | ❌ | ❌ (HTTP-centric) | ⚠️ (generic) | ✅ (NodeBody iter-1) | ✅ |

**Differentiation statement (iter-3)**: agent-viz is the only Claude-Code-native, real-desktop replay surface that combines (a) an animated topology canvas with proper iconified labeled colored nodes, (b) typed-action depth across all 19 AgentAction kinds, and (c) a *labeled, action-rich* Step Inspector panel that beats Agent Flow's untitled detail pane on discoverability. iter-2 forfeited (a) accidentally; iter-3 reclaims it and uses the panel-discoverability gap to leapfrog the field.
