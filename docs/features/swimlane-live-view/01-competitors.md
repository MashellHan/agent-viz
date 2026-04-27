# swimlane-live-view — Competitive Analysis

> Methodology: WebFetch on each competitor's primary docs / repo (2026-04-27).
> agents-observe is the closest analogue and is *also* covered in depth in
> `~/workspace/Private/docs/Projects/Agent-Viz/101- Claude-Code-Session-Replay-Landscape.md`
> (P2 deep-dive); this file does the swimlane-specific comparison and steals
> evidence from that prior research where relevant.

---

## Competitor matrix

| Capability \\ Competitor | **agents-observe** (P2) | **Datadog APM** | **Inngest** | **Helicone** | **Langfuse** | **Phoenix (Arize)** | **Traceloop / OpenLLMetry** | **agent-viz (us)** |
|---|---|---|---|---|---|---|---|---|
| Visual idiom | swimlane (dot-flow) | flame chart + waterfall | per-run vertical timeline | tree (path-prefix) | session-grouped trace tree | nested span tree (vague) | nested OTel span tree | **swimlane (typed dot-flow)** |
| Time axis | span-index (1 tick/event) | wall-clock | wall-clock | n/a | n/a | n/a | n/a | **wall-clock + elastic-gap toggle** |
| Multi-session simultaneous view | ✅ (multi-lane) | ❌ (single trace) | ❌ (single function run) | ❌ | ❌ | ❌ | ❌ | **✅** |
| Real-time live mode | ✅ (live edge) | 🟡 (live tail in some plans) | 🟡 | ❌ (dashboard polls) | ❌ | 🟡 | 🟡 | **✅** |
| Live ↔ Rewind toggle | ✅ (`timeline-rewind.tsx`) | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | **✅** |
| Sub-agent visualisation | 🟡 (nested in tree, not lane) | n/a (services as colour groups) | n/a | parent-child via path prefix | nested spans | nested spans | nested OTel spans | **bracketed temporary sub-lane** (decided) |
| Typed action vocabulary on dots | ❌ (PreToolUse / PostToolUse only) | n/a (service names) | step name strings | path strings | tool-name strings | tool-name strings | tool-name strings | **✅ 19 typed kinds** (incl. `mcp_tool_call`, `skill_invoke`) |
| Failure marker on dot | 🟡 (red "error" event) | ✅ (red span) | ✅ (red retry) | n/a | tool-status field | n/a | n/a | **✅ outlined dot** + reserved slot for v0.5 anomaly |
| Approval-pending state | ❌ | n/a | ❌ | ❌ | ❌ | ❌ | ❌ | **✅ pulsing right-edge** |
| Density at 30+ lanes | unaddressed | n/a | n/a | n/a | n/a | n/a | n/a | **collapse rules + density toggle** |
| Native desktop chrome | ❌ (browser tab) | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | **✅ Tauri** (independent advantage) |

---

## Per-competitor deep dive

### 1. agents-observe — https://github.com/simple10/agents-observe

The closest analogue, and the visual north star (dashboard.gif demo). What
they do well, what they miss, and what we steal.

**What works** (verified in the landscape doc + WebFetch):

- *Per-agent lane.* "Each agent gets its own lane; sub-agents nest under
  their spawning parent" — confirmed via README. Reading the activity stream
  is genuinely faster than alt-tabbing iTerm.
- *Live ↔ Rewind toggle.* `timeline-rewind.tsx` (318 LoC) implements a state
  machine where the right edge can be unstuck from now. Mei (our persona)
  uses this constantly: "what was happening 2 minutes ago when the agent went
  silent?"
- *Hook-driven low latency.* Their `observe_cli.mjs` slash skill runs as
  PreToolUse / PostToolUse hooks → WebSocket push to the UI; sub-100 ms event
  latency. That's the bar.
- *Tool dedup.* "Tool events are deduped client-side (PreToolUse +
  PostToolUse merged into a single row)." Right call — without it the lane
  is twice as noisy as it should be.

**What misses**:

- *Time axis is span-index, not wall-clock.* Every event = one tick of equal
  width. A 4-minute thinking gap looks the same as 40 ms of tool-spam. **For
  US-1 ("who's busy / who's stalled?") this is a deal-breaker** — silence
  becomes invisible. We reject this design choice.
- *Dots are untyped.* All "tool" events are one colour. Skill calls, MCP
  calls, and built-in `bash` look identical. The PRD's killer Catalog
  feature (v0.4) is impossible on top of this data shape.
- *Browser-tab dashboard.* Lives in a Chrome tab, dies on tab close, no
  macOS notification surface, no menubar. Our entire Tauri-native angle is
  the answer.
- *Hook-only ingestion.* No file-watcher fallback; if the user doesn't
  install the slash skill, nothing works. We file-watch by default and treat
  hooks as a v0.5 latency upgrade.

**What we steal**:

- The dot-flow per-lane idiom itself.
- The Live ↔ Rewind toggle pattern (we keep it simpler — boolean, not state
  machine).
- The PreToolUse + PostToolUse dedup rule (lifted into our parser already in
  session-foundation).

**What we reject**:

- Span-index time axis.
- Untyped tool dots.

### 2. Datadog APM — https://docs.datadoghq.com/tracing/trace_explorer/trace_view/

Industrial-grade tracing UI; canonical "flame graph + waterfall" idiom.

**What works**:

- *Flame graph with shared time axis.* "All color-coded spans from a trace on
  a timeline … scroll to zoom, click and drag to move around" + minimap. The
  shared-axis discipline is exactly what we want for cross-lane "what
  happened at the same moment" reading.
- *Waterfall shows concurrency honestly.* "Spans that execute simultaneously
  appear on separate rows overlapping on the same timeline region." Our
  bracketed sub-lane is a direct port of this idea, scoped to *temporary*
  expansion.
- *Color-coded by service.* Their default grouping (service / base service /
  host / container) is the same problem we solve with kind-typed dots: give
  the eye a stable colour key.

**What misses**:

- *Single trace at a time.* "There is no mention of viewing multiple traces
  simultaneously." For our "5 terminals, who's busy?" question this is the
  wrong shape.
- *Heavy chrome.* Designed for ops centres; not glanceable in 6 seconds.
- *No live edge concept.* You inspect a closed trace; you don't watch a
  living one stream.

**What we steal**:

- Waterfall's "parallel rows for parallel work" rule → bracketed sub-lane.
- Minimap pattern → considered as a follow-up at >50 lanes (not v0.2).

**What we reject**:

- Single-trace-at-a-time framing.

### 3. Inngest — https://www.inngest.com/docs/platform/monitor/inspecting-function-runs

Workflow / step-function runtime — closest "agent step trace" cousin outside
LLM tooling.

**What works**:

- *Vertical step-list timeline with expandable rows.* Each step expands to
  show retries, errors, timing. We use this idiom in the existing
  session-foundation `SpanRow`; not in the swimlane.
- *Run-table filtering by status / time / application.* Same shape as our
  filter bar (state / source / free-text).

**What misses**:

- *No multi-run concurrent view* — "documentation only describes inspecting a
  single function run at a time."
- *Vertical-only.* Time runs top-to-bottom; doesn't scale past one column.
  For our use case (visual parallel monitoring) this is the wrong axis.

**What we steal**:

- Filter-bar shape (status / time / application → state / source / free-text).
- Expandable-step pattern → already in our right pane.

**What we reject**:

- Vertical-time, single-run framing.

### 4. Helicone — https://docs.helicone.ai/features/sessions

LLM observability with sessions feature.

**What works**:

- *Sessions group requests via path prefix* (`/parent/child/grandchild`).
  Honest about hierarchy — every parent's children are reachable.
- *Duration distribution chart* per session path: "requests sharing a path
  are colored the same, showing you when they typically occur and how long
  they take." A useful analytic *post hoc* but not real-time.

**What misses**:

- *No swimlane / no concurrent-session view.* "No UI behaviour for viewing
  multiple simultaneous sessions is described."
- *No live mode.* Polled dashboard, not a live edge.
- *No first-class typing for skill / MCP / sub-agent.* Path strings only.

**What we steal**:

- Path-based parent-child *idea* (we already encode this via `Span.parentId`
  in session-foundation; not new here).

**What we reject**:

- Tree-only navigation; tabular dashboard framing.

### 5. Langfuse — https://langfuse.com/docs/observability/features/sessions

LLM observability; session = group of traces by `sessionId`.

**What works**:

- Session grouping. The data shape (sessions contain traces contain spans)
  is identical to our (sessions contain spans contain sub-spans).

**What misses**:

- Docs do not describe the visual session UI in detail; from the screenshots
  it's a tabular trace-list per session, not a swimlane.
- No multi-session concurrent live view.

**What we steal**: nothing visual — but we already inherit Langfuse's
"immutable observation" lesson in session-foundation (preserve `raw` on every
Span). Cross-referenced for completeness.

### 6. Phoenix (Arize) — https://arize.com/docs/phoenix/tracing

OSS LLM tracing.

**What works**: real-time ingestion, spans nest hierarchically.

**What misses**: docs do not describe the visualisation idiom precisely
("click on any request and see the complete execution flow"). No multi-trace
concurrent view documented. Span-tree / waterfall for one trace at a time.

**Verdict**: not a swimlane competitor; informational only.

### 7. Traceloop / OpenLLMetry — https://www.traceloop.com/docs/openllmetry/introduction

OpenTelemetry-flavoured LLM observability; UI at app.traceloop.com.

**What works**: nested spans visualised in a hierarchical/timeline view per
their screenshot.

**What misses**: no description of concurrent-agent visualisation; assumed
single-trace OTel waterfall by inheritance.

**Verdict**: not a swimlane competitor.

---

## Differentiation — three sentences

**1.** Nobody else combines a wall-clock dot-flow swimlane *and* a typed
19-variant `AgentAction` dot vocabulary — agents-observe has the swimlane but
its dots are untyped (PreToolUse/PostToolUse only); Datadog has typed spans
but no live multi-trace swimlane.

**2.** Our **wall-clock-by-default + elastic-gap toggle** is the honest
answer to the "is this session stalled right now?" question; agents-observe's
span-index axis renders silence invisible, which is the exact bug the user
opens our app to detect.

**3.** **Bracketed temporary sub-lane** (vs. agents-observe's collapse-into-tree
or Datadog's permanent-row) is a novel sub-agent visualisation idiom — high
fidelity while the sub-agent is alive, low cost when it's done — and is
unblocked by session-foundation's first-class `subagent_dispatch` /
`subagent_return` typing.

---

## Risk: are we just rebuilding agents-observe?

**No, and the spec proves it via three load-bearing differences**:

1. **Typed dot vocabulary** (impossible without our `AgentAction` schema).
2. **Wall-clock honest time axis** with elastic-gap toggle (they pick
   span-index; we explicitly reject it).
3. **Tauri-native shell** with menubar / desktop notification surface ready
   for v0.5 (orthogonal but real — it's why a user would install this instead
   of bookmarking a localhost URL).

If by mid-v0.3 it still looks like a clone, we have a problem. The Catalog
killer (v0.4) is what cashes in the typed-dot bet; the swimlane is the v0.2
proof that the bet is collectable.

---

## Reference URLs (for the spec footnotes)

- agents-observe README + dashboard.gif: https://github.com/simple10/agents-observe
- agents-observe demo gif (visual north star): https://raw.githubusercontent.com/simple10/agents-observe/videos/docs/assets/dashboard.gif
- Datadog APM trace view: https://docs.datadoghq.com/tracing/trace_explorer/trace_view/
- Inngest function runs: https://www.inngest.com/docs/platform/monitor/inspecting-function-runs
- Helicone Sessions: https://docs.helicone.ai/features/sessions
- Langfuse Sessions: https://langfuse.com/docs/observability/features/sessions
- Phoenix tracing: https://arize.com/docs/phoenix/tracing
- Traceloop / OpenLLMetry: https://www.traceloop.com/docs/openllmetry/introduction
- Prior comprehensive landscape: `~/workspace/Private/docs/Projects/Agent-Viz/101- Claude-Code-Session-Replay-Landscape.md`
