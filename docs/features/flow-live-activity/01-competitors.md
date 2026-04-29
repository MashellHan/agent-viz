# flow-live-activity — Competitive Analysis

> Author: PM subagent, 2026-04-28. Six competitors across two clusters:
> (A) LLM-agent observability platforms; (B) general-purpose live-tail /
> activity-monitor surfaces. The latter cluster is included because the
> Flow cockpit's design language ("live process monitor") borrows more
> from `top` / Activity Monitor / Datadog Live Tail than from any LLM
> dashboard.

---

## A. LLM-agent observability

### 1. LangSmith — Live Run / Trace view
- URL: https://docs.smith.langchain.com/observability
- URL: https://docs.smith.langchain.com/observability/concepts
- **Their take**: traces are the unit. A "run" is a tree of LLM /
  tool / chain nodes. The UI shows a tree on the left + selected
  node detail on the right. Live updates exist (runs stream in as
  they happen) but the visual model is "trace tree that grows",
  not "live agents at work".
- **Do well**: the tree faithfully renders nested chain calls;
  per-node token + latency are present; filtering across runs is
  excellent; SDK coverage is broad.
- **Do badly / miss**: no concept of a *spawned subagent as an
  ambient entity*. The tree node for a subagent is just another
  branch — you can't glance and see "3 subagents alive, 1 stuck".
  No context-window-used surface (token totals only, no
  denominator). Cloud-first (some self-host options).
- **For us**: tells us the tree-only mental model is insufficient
  for "is my agent stuck right now". We need the cockpit-tile
  abstraction.

### 2. Langfuse — Live trace dashboard
- URL: https://langfuse.com/docs/tracing
- URL: https://langfuse.com/docs/observability
- **Their take**: similar to LangSmith — traces stream in; the UI
  is list + drilldown. Adds a "Sessions" tab that groups traces by
  user/session id but still presents each trace as a finished
  artifact.
- **Do well**: open source; self-hostable; good per-token pricing
  hooks; excellent filtering.
- **Do badly / miss**: no live-cockpit surface; subagents are
  nested spans without first-class identity; no context-window
  meter. The "live" experience is "the list grows".
- **For us**: confirms the gap is industry-wide, not a LangSmith-
  specific oversight. The cockpit identity is genuinely novel for
  the LLM-agent niche.

### 3. Arize Phoenix — Live trace explorer
- URL: https://docs.arize.com/phoenix
- URL: https://docs.arize.com/phoenix/tracing/llm-traces
- **Their take**: OTLP-based. Traces are ingested via OpenTelemetry;
  the UI is a Jaeger-style timeline + span detail. A "Sessions"
  view groups traces.
- **Do well**: OTLP standardization is excellent; the timeline view
  is dense and informative; clustering on span attributes is
  unique.
- **Do badly / miss**: the live experience is essentially "tail of
  the trace list"; no agent-as-entity model; no context-window
  meter; no spawned-subagent first-class concept.
- **For us**: the OTLP angle is interesting but orthogonal — we
  still need the cockpit. Borrow nothing visual.

### 4. LangGraph Studio — Agent graph visualizer
- URL: https://langchain-ai.github.io/langgraph/cloud/how-tos/studio/
- URL: https://blog.langchain.dev/langgraph-studio-the-first-agent-ide/
- **Their take**: the closest competitor on the *agent graph*
  axis. Renders the LangGraph state graph as a true DAG with
  nodes and edges; can step through state transitions. Has a
  "thread" pane that shows live updates as the graph executes.
- **Do well**: the DAG render is the right primitive for explicit
  state machines; live state-update streaming is genuinely live;
  tight integration with LangGraph SDK.
- **Do badly / miss**: assumes you've authored a LangGraph state
  machine — useless for ad-hoc Claude Code agents that spawn
  subagents dynamically. No token / context surfaces. Desktop
  app exists but is positioned as an authoring IDE, not a live
  monitor.
- **For us**: validates that "DAG + live updates" is a known good
  pattern when the graph is *declared*. For us the graph is
  *emergent* (Claude Code spawns subagents at will), so we picked
  swimlane + Inspector drilldown instead. Worth showing to
  Designer as a visual reference.

---

## B. Live-tail / activity-monitor surfaces

### 5. Datadog APM — Live Tail
- URL: https://docs.datadoghq.com/tracing/trace_explorer/live_tail/
- URL: https://www.datadoghq.com/blog/live-tail-search/
- **Their take**: a continuously-updating stream of incoming spans
  with a `LIVE` badge, a Pause control, and a "+N new" chip when
  paused. Filterable by service / operation. Caps materialized
  spans at a fixed number to bound memory.
- **Do well**: the Pause / Resume / +N pattern is the cleanest in
  the industry — we are explicitly cloning it for AC 8 / 10. The
  span cap is proven (they bound at ~1000); we picked 500 for
  a smaller machine. The mental model "watching spans flow by" is
  the closest analogue to what we want.
- **Do badly / miss**: nothing in their domain — they nailed the
  live-tail surface. The miss for *our* user is that spans are
  the unit; agents are not. We layer the cockpit-tile abstraction
  on top of a Datadog-style tail.
- **For us**: borrow the affordance language wholesale; layer the
  agent abstraction on top.

### 6. macOS Activity Monitor — process tile dashboard
- URL: https://support.apple.com/guide/activity-monitor/welcome/mac
- URL: https://developer.apple.com/documentation/coreservices/launch_services
  (for the underlying process-state model)
- **Their take**: a list of processes, each with CPU %, memory,
  disk, network — updated every 1–5 s. Process is the entity;
  resource is the dimension. Clicking a row opens a detail
  inspector.
- **Do well**: the entity-per-row + per-row gauges + click-for-
  detail pattern is exactly what we want for tiles. The 1–5 s
  refresh cadence proves users tolerate (and prefer) sub-second
  updates that don't jank.
- **Do badly / miss**: not a competitor in any product sense —
  borrowed for the design language only. The miss is that
  Activity Monitor is row-dense and visually flat; we have far
  fewer entities (1 main + N subagents) so we can afford the
  card metaphor.
- **For us**: the conceptual ancestor of the cockpit. The
  per-tile token/context bars are the agent-domain analogue of
  CPU/memory bars.

### 7. (Bonus) Claude Code's own `/status`
- URL: https://docs.claude.com/en/docs/claude-code/usage
  (status surface description)
- **Their take**: a one-shot CLI command that prints the current
  session's model, token usage, and context window state. Not
  live, not visual, not multi-agent.
- **Do well**: the data is right there — we know we have access
  to model / token / context. Validates that the data substrate
  exists.
- **Do badly / miss**: one-shot, terminal-only, single-agent-only,
  no spawned-subagent breakdown. Exactly the gap we're filling
  with a live, visual, multi-tile surface.
- **For us**: existence proof for the data; non-competitive on
  the surface.

---

## Feature comparison table

Rows = capabilities. Columns = LangSmith (LS), Langfuse (LF), Phoenix
(PX), LangGraph Studio (LGS), Datadog Live Tail (DD), Activity
Monitor (AM), Claude Code `/status` (CC), agent-viz Flow (US).

| Capability                                          | LS  | LF  | PX  | LGS | DD  | AM  | CC  | US  |
| --------------------------------------------------- | --- | --- | --- | --- | --- | --- | --- | --- |
| Live tail of incoming events                        | ◐   | ◐   | ◐   | ●   | ●   | ●   | ✗   | ●   |
| Pause / Resume / +N-new affordance                  | ✗   | ✗   | ✗   | ◐   | ●   | ✗   | ✗   | ●   |
| Materialized-span cap (memory bound)                | ✗   | ✗   | ✗   | ✗   | ●   | n/a | n/a | ●   |
| Cold render reads ≤ 256 KB on 50 MB log             | ✗   | ✗   | ✗   | ✗   | n/a | n/a | n/a | ●   |
| Spawned subagent as first-class entity              | ✗   | ✗   | ✗   | ◐   | ✗   | ✗   | ✗   | ●   |
| Per-agent live token meter                          | ◐   | ◐   | ◐   | ✗   | ✗   | ✗   | ●   | ●   |
| Per-agent model name + context-window % bar         | ✗   | ✗   | ✗   | ✗   | ✗   | ✗   | ●   | ●   |
| Per-agent currently-running tool call highlight     | ✗   | ✗   | ✗   | ◐   | ✗   | ✗   | ✗   | ●   |
| Files-touched live ticker grouped by path           | ✗   | ✗   | ✗   | ✗   | ✗   | ✗   | ✗   | ●   |
| Click entity → unified inspector drilldown          | ●   | ●   | ●   | ●   | ●   | ●   | ✗   | ●   |
| Local-first / no SaaS dependency                    | ✗   | ◐   | ◐   | ✗   | ✗   | ●   | ●   | ●   |
| Tauri-native macOS desktop surface                  | ✗   | ✗   | ✗   | ◐   | ✗   | ●   | ✗   | ●   |
| Empty / quiet-window / session-ended copy explicit  | ✗   | ✗   | ✗   | ✗   | ◐   | n/a | ✗   | ●   |
| Perf-budget enforced via CI on the live surface     | ✗   | ✗   | ✗   | ✗   | ✗   | n/a | ✗   | ●   |

Legend: ● full / ◐ partial / ✗ absent / n/a not applicable.

---

## Differentiation (3 sentences)

1. **Cockpit-tile abstraction over an emergent agent graph.** Every
   competitor either treats spawned subagents as anonymous nested
   spans (LangSmith / Langfuse / Phoenix / Datadog) or assumes you
   *declared* the graph upfront (LangGraph Studio). agent-viz is the
   only surface that renders dynamically-spawned Claude Code subagents
   as live entities with their own context-window meter, model
   identity, and current-tool-call highlight.
2. **Files-touched live ticker.** No competitor surfaces "what files
   is your agent touching right now, grouped by path" — a question
   any developer dogfooding an agent asks within ten seconds. We
   have it because we own the parser and the kind taxonomy.
3. **Live cockpit with hard load-budget guarantees.** We commit to
   ≤ 256 KB read on cold render of a 50 MB session and ≤ 500
   materialized spans — guarantees enforced by perf-budgets.json
   and Vitest. Competitors either don't bound it (LangSmith,
   Langfuse, Phoenix, LangGraph Studio) or do but in cloud (Datadog).
   Local-first + bounded + live is the unique stack.
