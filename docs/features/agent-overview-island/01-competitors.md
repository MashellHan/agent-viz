# Competitive Analysis — agent-overview-island (iter-1)

> Question we are answering: **does anyone already ship a live, per-
> session agent topology view with per-node current-tool/current-file
> state and Dynamic-Island-grade morph animation?** Spoiler: no.

---

## Competitors surveyed

### 1. LangSmith — observability concepts
- **URL**: https://docs.langchain.com/langsmith/observability-concepts
- **What they do**: Trace ingestion + project / trace / run / thread
  data structure. UI is trace-tree + waterfall (time-axis).
- **What's good**: Best-in-class trace ingestion across LangChain /
  non-LangChain agents; rich metadata.
- **What's missing for us**: No live topology *picture* — no parent→
  child framework diagram, no per-node "current tool" surfaced as
  a card, no morph animation. The docs page does not even mention a
  live state graph; it describes data structures only.

### 2. LangGraph Studio — graph mode
- **URL**: https://docs.langchain.com/langsmith/studio
- **What they do**: Visualize the LangGraph DAG architecture; supports
  per-node "intermediate states" and time-travel debugging.
- **What's good**: Closest to a topology view in the field. Graph
  mode "exposes nodes traversed, intermediate states, and LangSmith
  integrations." Has a "Chat mode" alternative for simpler agents.
- **What's missing for us**: Documentation makes no mention of (a)
  morph/spring animation when topology mutates, (b) per-node live
  current-tool/current-file overlays, or (c) a live freshness story.
  Time-travel debugging is post-hoc, not live. Also: LangGraph
  Studio only works for graphs *defined* in LangGraph — Claude Code
  agents do not run LangGraph, so this would not be a real
  alternative for our user even if it shipped the right UI.

### 3. Temporal Web UI
- **URL**: https://docs.temporal.io/web-ui
- **What they do**: Workflow execution viewer. History tab with
  Timeline / All / Compact / JSON sub-views. Relationships tab
  shows full parent→child workflow tree. Pending Activities section
  surfaces in-flight activity executions.
- **What's good**: True parent→child hierarchy is rendered as a
  tree; live updates. Mature product.
- **What's missing for us**: It's a tree of *workflow executions*,
  not a per-execution topology of running agents+tools. No spring
  animation; no Dynamic-Island-style morph; no per-node "current
  tool / current file" treatment because that's not Temporal's
  abstraction.

### 4. Inngest — observability metrics
- **URL**: https://www.inngest.com/docs/platform/monitor/observability-metrics
- **What they do**: Function-run inspection, status / throughput /
  backlog charts.
- **What's good**: Solid charts and per-run drill-in.
- **What's missing for us**: No live DAG graph view. No per-node
  state animation. Documentation page covers metrics charts and
  run inspection only.

### 5. Apple Dynamic Island (HIG / Live Activities)
- **URL**: https://developer.apple.com/design/human-interface-guidelines/live-activities
- **What it is**: Not a competitor product — the **animation /
  container reference**. Dynamic Island morphs continuously across
  Minimal / Compact / Expanded states using Apple's spring timing
  (UISpringTimingParameters) with mass-stiffness-damping; content
  crossfades while the container reshapes; system determines
  expanded size from the SwiftUI layout (content-aware sizing).
- **Why we cite it**: This is the choreography we are translating
  to a desktop-app context. We borrow: continuous corner-radius
  morph, spring physics with no fixed duration, opacity crossfade
  during shape change, single multi-state container (one element,
  not many).

### 6. tokio-rs/mio (philosophy citation, not a UI competitor)
- **URL**: https://github.com/tokio-rs/mio
- **What it is**: A "fast, low-level I/O library for Rust focusing
  on non-blocking APIs and event notification" with "as little
  overhead as possible over the OS abstractions" and "zero
  allocations at runtime." Wraps epoll / kqueue / IOCP under a
  unified `Poll` reactor; users register interest with a `Token`
  and the OS pushes readiness events — no busy polling.
- **Why we cite it**: This is the *freshness philosophy* the user
  asked for. Translation to our app: the IPC chain (file watcher
  → parser → SessionIndex → Tauri event) must remain push-based
  end-to-end; the React layer must subscribe to a derived
  selector and re-render only on actual deltas — no `setInterval`
  for data freshness. Target: ≤500ms p95 disk → pixel.

---

## Feature comparison table

| Capability                                        | LangSmith | LangGraph Studio | Temporal UI | Inngest | **agent-viz Overview** |
|---------------------------------------------------|:---------:|:----------------:|:-----------:|:-------:|:----------------------:|
| Per-session live topology *picture* (not list)    | ❌        | ◐ (DAG, not live morph) | ◐ (tree of workflows) | ❌      | ✅                     |
| Parent → sub-agent edges with state colors        | ❌        | ◐                | ◐           | ❌      | ✅                     |
| Per-node current-tool surfaced as card content    | ❌        | ❌               | ❌          | ❌      | ✅                     |
| Per-node current-file surfaced as card content    | ❌        | ❌               | ❌          | ❌      | ✅                     |
| Per-node files-touched count                      | ❌        | ❌               | ❌          | ❌      | ✅                     |
| Per-node "stuck" detection                        | ❌        | ❌               | ❌          | ❌      | ✅ (reused from AgentDetail) |
| Live update ≤500ms (push, not poll)               | ◐ (poll-ish) | ◐             | ✅          | ◐       | ✅ (target)            |
| Spring-physics morph on topology change           | ❌        | ❌               | ❌          | ❌      | ✅                     |
| Dynamic-Island-style expanding container          | ❌        | ❌               | ❌          | ❌      | ✅                     |
| Click-to-expand card overlay (in-place morph)     | ❌        | ❌               | ❌          | ❌      | ✅                     |
| `prefers-reduced-motion` honoured                 | ?         | ?                | ?           | ?       | ✅                     |
| Works for Claude Code (not LangGraph-only)        | ✅        | ❌               | ❌          | ❌      | ✅                     |

Legend: ✅ = present; ◐ = partial; ❌ = absent or undocumented.

---

## Differentiation (3 sentences)

We are the only viewer that turns a single Claude Code session into a
**live framework diagram** — parent → sub-agent topology with per-node
current-tool / current-file / state — and animates topology mutations
with Apple-Dynamic-Island-grade spring morphs in a desktop-native shell.
LangGraph Studio is the closest in spirit but is locked to LangGraph
graphs (not Claude Code) and shows no live morph animation; Temporal
UI shows a parent→child tree but at workflow-level, not agent-level,
and has no per-node tool/file state. Combined with mio-class push
freshness end-to-end, the Overview becomes the most demoable surface
we ship — the README hero GIF lives here.

---

## Sources

- [LangSmith observability concepts](https://docs.langchain.com/langsmith/observability-concepts)
- [LangGraph Studio docs](https://docs.langchain.com/langsmith/studio)
- [Temporal Web UI overview](https://docs.temporal.io/web-ui)
- [Inngest observability metrics](https://www.inngest.com/docs/platform/monitor/observability-metrics)
- [Apple HIG — Live Activities](https://developer.apple.com/design/human-interface-guidelines/live-activities)
- [tokio-rs/mio README](https://github.com/tokio-rs/mio)
