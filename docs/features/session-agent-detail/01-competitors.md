# Competitors — session-agent-detail

> Scope: tools that present a "single agent run, with sub-agent status
> and files touched" view to a developer who runs many parallel agent
> sessions. We are explicitly NOT comparing to general APM
> (Datadog/Honeycomb) here — they were considered and rejected as
> off-target (different user, different unit of work).

## 1 — LangSmith / LangGraph Studio

**URLs**
- https://docs.smith.langchain.com/
- https://docs.langchain.com/langgraph-platform/langgraph-studio
- https://www.langchain.com/langsmith

**What they do**
LangChain's hosted (and IDE-embedded) trace + agent visualizer. Agent
runs render as a node graph; each node is a tool call or LLM call.
LangGraph Studio adds a desktop IDE-like view of an agent's state graph
with replay controls.

**Well**
- Mature trace tree with span timing and IO inspection.
- Sub-graph visualization for nested agents (closest analog to our
  sub-agent cards).
- Datasets/evals tightly integrated.

**Badly / misses for our user**
- SDK-instrumented only — does not observe Claude Code in the wild
  without code changes.
- No "stuck" detection; presents finished traces, not live triage.
- No status roll-up across many concurrent runs at a glance.
- Graph view is per-run, not per-fleet.

## 2 — Braintrust

**URLs**
- https://www.braintrust.dev/
- https://www.braintrust.dev/docs/guides/tracing

**What they do**
Eval + tracing platform. Agent traces render as a span tree with token
breakdown and per-span metadata.

**Well**
- Slick eval-tied trace UI; great per-span IO + cost.
- Multi-step agent runs render with parent/child clearly.

**Badly / misses for our user**
- SDK-required; cloud-hosted; no zero-config observation of local
  Claude Code sessions.
- No live status surface (Active/Idle/Ended); built around offline trace
  inspection.
- No notion of "this sub-agent has gone quiet for 2 minutes."
- No files-touched aggregation as a first-class view.

## 3 — Arize Phoenix

**URLs**
- https://phoenix.arize.com/
- https://docs.arize.com/phoenix

**What they do**
OSS LLM observability. OpenTelemetry-based trace ingest, span tree, eval
overlays, local docker deployment option.

**Well**
- Local-first option (matches our positioning).
- Strong span tree + per-call inspection.
- OTel-native — broad ecosystem fit.

**Badly / misses for our user**
- Requires OTel instrumentation; Claude Code is not instrumented.
- Trace-centric, not session-fleet-centric.
- No sub-agent status roll-up; no STUCK heuristic.
- No files-touched view.

## 4 — Cursor (Background Agents / Composer)

**URLs**
- https://cursor.com/
- https://forum.cursor.com/ (community feature requests cited below)

**What they do**
IDE-embedded coding agent. Background Agents run async; a sidebar lists
recent sessions with auto-generated titles.

**Well**
- Auto-generates real titles from the prompt (the exact behavior our
  user requested in pain-point #5).
- Sidebar lifecycle filter exists in spirit (recent vs older).

**Badly / misses for our user**
- Does NOT visualize sub-agents — even Cursor users have open community
  requests for this (forum threads 131301, 157526, 148879, 143731 ask
  for status visibility, history, and sub-agent grouping).
- Single-IDE scope; can't observe a Claude Code session running in a
  separate terminal.
- No "stuck" detection.
- No files-touched roll-up across an agent's run.

## 5 — claude-trace-replay (named bar from prior iter)

**URLs**
- https://github.com/badlogic/lemmy/tree/main/apps/claude-trace
- (replay viewer in same repo)

**What they do**
OSS trace viewer for Claude Code's `~/.claude/projects/*.jsonl`.
Renders an agent's run as a flat span list with replay controls.

**Well**
- Same data source as us; no SDK required.
- Solid replay/playback affordance.

**Badly / misses for our user**
- Single-session viewer — no fleet sidebar with status filters.
- Sub-agents render as flat spans, not as status-bucketed cards.
- No STUCK detection.
- No files-touched aggregation.
- No tabs by lifecycle (Active/Idle/Ended).

## Comparison table

Rows = capability. Columns = product. ✅ has it; ⚠ partial; ❌ missing.

| Capability                                    | LangSmith | Braintrust | Phoenix | Cursor | claude-trace-replay | **us (this iter)** |
|-----------------------------------------------|:--------:|:----------:|:-------:|:------:|:-------------------:|:------------------:|
| Zero-config observation of Claude Code        |    ❌    |     ❌     |    ❌   |   ❌   |          ✅          |         ✅         |
| Local-first / no cloud required               |    ❌    |     ❌     |    ✅   |   ⚠   |          ✅          |         ✅         |
| Lifecycle tabs (Active/Idle/Ended)            |    ❌    |     ❌     |    ❌   |   ⚠   |          ❌          |         ✅         |
| Real session titles from first prompt         |    ⚠    |     ⚠     |    ❌   |   ✅   |          ⚠          |         ✅         |
| Single-session scoped detail view             |    ✅    |     ✅     |    ✅   |   ✅   |          ✅          |         ✅         |
| Sub-agent grouping (parent→children)          |    ✅    |     ⚠     |    ⚠   |   ❌   |          ❌          |         ✅         |
| Sub-agent status roll-up bar                  |    ❌    |     ❌     |    ❌   |   ❌   |          ❌          |         ✅         |
| **STUCK detection (live)**                    |    ❌    |     ❌     |    ❌   |   ❌   |          ❌          |         ✅         |
| Per-sub-agent files-touched                   |    ❌    |     ❌     |    ❌   |   ❌   |          ❌          |         ✅         |
| Session-wide files-touched aggregation        |    ❌    |     ❌     |    ❌   |   ❌   |          ❌          |         ✅         |
| Reveal file in Finder from agent view         |    ❌    |     ❌     |    ❌   |   ⚠   |          ❌          |         ✅         |
| Multi-session fleet view                      |    ⚠    |     ⚠     |    ⚠   |   ⚠   |          ❌          |         ✅ (⌘2)    |
| Replay scrubber per session                   |    ⚠    |     ❌     |    ❌   |   ⚠   |          ✅          |         ✅ (⌘1)    |
| macOS-native shell (no browser tab)           |    ❌    |     ❌     |    ❌   |   ✅   |          ❌          |         ✅         |

## Differentiation

Three things only we ship in this iter:

1. **Live STUCK detection** for sub-agents (parent-live + no return + 60s
   gap). Validated as a real unfixed pain in upstream — see Claude Code
   GitHub issues #37521 and #28482 where users report sub-agents going
   silent with no signal. None of the 5 competitors above surface this.

2. **Sub-agent status roll-up** (`[N active · N done · N stuck · N
   failed]`) on a per-session card. LangSmith has the parent/child
   relationship but presents it as a tree, not a status bucket; the
   bucket framing is the triage primitive Tina actually needs.

3. **Session-wide files-touched aggregation** with reveal-in-Finder. A
   universal gap across the field — even Cursor, which has the deepest
   IDE integration, does not aggregate across an agent's run for fast
   "what did this thing change?" lookup.

Plus #4: real titles for sessions AND sub-agents derived from the first
user prompt. Cursor does this for sessions; nobody does it for
sub-agents. Cross-product validation that this is a real ask: open
Cursor forum threads 131301, 157526, 148879, 143731 all request some
form of "label / group / find my agent runs."

## Risk

The only meaningful copy risk is LangSmith adding STUCK detection and
sub-agent status buckets. Unlikely short-term — their wedge is
SDK-instrumented eval-driven dev, not local-CLI observation. If they
ship it, our moat is still local-first + zero-config + Claude-Code-
native parsing.
