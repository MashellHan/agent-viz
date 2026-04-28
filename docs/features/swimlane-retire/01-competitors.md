# swimlane-retire — competitive analysis

> The question this analysis answers: **Does anyone ship a multi-session aerial timeline view?**
> If the answer is "no," that confirms swimlane was inventing a primitive nobody validated, and removal is correct.

---

## Direct competitors surveyed

| Product | Multi-session "aerial timeline" view? | What they do instead | URL |
|---|---|---|---|
| **LangSmith (LangChain)** | **No.** | **Trace List** (paginated table) + **Insights Agent** (clustering) + per-trace drill-down. Their "monitoring dashboard" is timeseries charts (latency, cost, error rate), not a swimlane. | [docs.langchain.com/langsmith/observability](https://docs.langchain.com/langsmith/observability), [docs.langchain.com/langsmith/dashboards](https://docs.langchain.com/langsmith/dashboards) |
| **Datadog APM** | **No.** | **Service Map** (topology — nodes + edges, not timeline) for the aerial view. Multi-trace analysis = **Trace Explorer** with timeseries / top-list / table. Per-trace = waterfall, flame graph, span list, or map. | [docs.datadoghq.com/tracing/services/services_map/](https://docs.datadoghq.com/tracing/services/services_map/), [docs.datadoghq.com/tracing/trace_explorer/trace_view/](https://docs.datadoghq.com/tracing/trace_explorer/trace_view/) |
| **Temporal UI** | **No.** | **Recent Workflows** = paginated list filtered by Search Attributes + Saved Views. No Gantt-style cross-workflow timeline. Per-workflow = History view + Pending Activities. Community has explicitly noted the absence of multi-workflow timelines and the workaround is to build it via `ListWorkflow` API. | [docs.temporal.io/web-ui](https://docs.temporal.io/web-ui), [community.temporal.io](https://community.temporal.io/t/temporal-ui-workflows-advanced-search/5044) |
| **Langfuse** | **No.** | **Traces list** (filterable, full-text search) + **Sessions** feature (groups multiple traces by `sessionId` for replay of one conversation, NOT a multi-session aerial view). | [langfuse.com/docs/observability/features/sessions](https://langfuse.com/docs/observability/features/sessions) |
| **agents-observe** (community Claude Code dashboard) | **Partial.** | Per-session dot-flow swimlane in a browser tab. Closest analogue to our retired swimlane. Untyped dot vocabulary (PreToolUse/PostToolUse hooks, all one color). No cross-session aggregation surface beyond a session list sidebar. | (referenced in `docs/features/swimlane-live-view/01-competitors.md`; same project as `Stargx/claude-code-dashboard`) |

---

## Feature comparison table

| Capability | LangSmith | Datadog APM | Temporal UI | Langfuse | agents-observe | agent-viz **today** | agent-viz **after retire** |
|---|---|---|---|---|---|---|---|
| Multi-entity list (sortable, filterable) | ✅ Trace List | ✅ Trace Explorer | ✅ Recent Workflows | ✅ Traces list | ✅ Session sidebar | ✅ Sidebar Active/Idle/Ended | ✅ unchanged |
| Per-entity deep view (waterfall / flame / replay) | ✅ Trace view | ✅ 4 view modes | ✅ History view | ✅ Trace detail | ✅ Per-session swimlane | ✅ ⌘1 Flow + ScrubMap | ✅ unchanged |
| Topology / "what calls what" | partial (Insights Agent) | ✅ Service Map | partial (Relationships tab) | ❌ | ❌ | ✅ ⌘3 Overview / Agent Island | ✅ unchanged |
| **Multi-entity aerial timeline (Gantt across sessions)** | ❌ | ❌ | ❌ (community-confirmed) | ❌ | ❌ | ✅ ⌘2 Swimlane | ❌ removed |
| Live per-entity status pill | ✅ (latency/error in dashboards) | ✅ (service health) | ✅ (status filter) | ✅ | ✅ (color dot) | ✅ Active count + Overview cards | ✅ unchanged |
| Cross-session aggregate metrics | ✅ dashboards | ✅ APM Metrics | partial (count only) | ✅ Metrics API | ❌ | partial (footer count) | partial (unchanged) |

---

## What this table proves

Five mature observability products converge on the **same shape**: List of entities + per-entity drill-down + (sometimes) a topology view. **Not one of them ships a multi-session aerial timeline.**

The single product that does (agents-observe) is widely regarded as a structured-log viewer, not a triage surface — it's the comparison agent-viz was originally built to beat, not match.

The convergence isn't accidental. The aerial timeline assumes the user wants to compare timing *across* sessions, but in real usage:

- **Within-session timing** is what matters for debugging — covered by per-trace waterfall (Datadog), Flow ScrubMap (us).
- **Across-session triage** is "who needs me?" — covered by a sortable list with status pills (everyone) or topology cards (us, Overview).
- **Across-session aggregate behavior** is a dashboard / metrics question — covered by timeseries charts (LangSmith dashboards, Datadog APM Metrics, Langfuse Metrics API).

The aerial timeline tries to do all three at once and ends up doing none well — exactly the user's "still cluttered" complaint.

---

## Our differentiation **after** retirement

- **Sidebar Active/Idle/Ended tabs with derived titles** — beats LangSmith's flat Trace List (no lifecycle bucketing, opaque trace IDs) and beats Temporal's Recent Workflows (only ExecutionStatus filter, no derived titles from first user message).
- **⌘1 Flow + ScrubMap with kind-typed dots and STEP INSPECTOR** — beats Datadog's flame graph (no kind taxonomy, no inspector) and beats Langfuse's trace detail (text waterfall, no animation).
- **⌘3 Overview / Agent Island** — beats everyone. Nobody ships a live per-session topology with morphing spring transitions on `subagent_dispatch`. This is our *visible* differentiator.

What we lose by removing swimlane: nothing the market validates. We lose a primitive that no leader ships and that our user has explicitly said feels cluttered three iterations in.

---

## Risk: "what if a user asks for it back?"

Three mitigations:

1. **It's in git history** at `e8a6295` (iter-3) — `git checkout e8a6295 -- src/swimlane/` resurrects.
2. **No competitor has it.** A future request signals (a) genuinely novel need, in which case we re-spec from learnings, OR (b) a workflow already covered by sidebar Active + Overview that the user hasn't discovered. Either way, the right response is conversation, not pre-emptive code.
3. **The data plane stays.** Rust sidechain-join logic from swimlane iter-3 is preserved (Overview and AgentDetail depend on it). If we ever rebuild a multi-session view, the parser is ready.

---

## Sources

- [LangSmith Observability docs](https://docs.langchain.com/langsmith/observability)
- [LangSmith Dashboards docs](https://docs.langchain.com/langsmith/dashboards)
- [Datadog Service Map docs](https://docs.datadoghq.com/tracing/services/services_map/)
- [Datadog Trace View docs](https://docs.datadoghq.com/tracing/trace_explorer/trace_view/)
- [Temporal Web UI docs](https://docs.temporal.io/web-ui)
- [Temporal community forum — workflow advanced search](https://community.temporal.io/t/temporal-ui-workflows-advanced-search/5044)
- [Langfuse Sessions docs](https://langfuse.com/docs/observability/features/sessions)
