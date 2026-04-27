# Competitors — session-foundation

> Scope of this analysis: products that ingest agent / LLM trace data, normalize it
> into an event/span model, and expose a session list (live, ended, or both).
> The competition splits into two camps: **Claude-Code-specific tools** (P-series,
> our direct field) and **general LLM/agent observability platforms** (LangSmith,
> Langfuse, Phoenix, AgentOps, Helicone, Braintrust). Both camps inform our schema.

---

## Comparison table — capabilities

Rows = capabilities the **session-foundation** feature must answer for.
Columns = competitors. Cells: ✅ done well, 🟡 partial / awkward, ❌ missing, — N/A.

| Capability                                                                                                  | agents-observe (P2) | claude-trace-replay (P1) | claude-code-log (P5) | ccusage (P8) | LangSmith       | Langfuse        | Phoenix         | AgentOps        | Helicone        | **agent-viz (target)** |
| ----------------------------------------------------------------------------------------------------------- | :-----------------: | :----------------------: | :------------------: | :----------: | :-------------: | :-------------: | :-------------: | :-------------: | :-------------: | :--------------------: |
| C1. Unified list: live + ended sessions in one view, no tab switch                                          |          ✅         |             ❌           |          ❌          |       ❌     |        🟡       |        🟡       |        🟡       |        🟡       |        🟡       |          ✅            |
| C2. Zero-config ingestion of Claude Code (no SDK wrap, no header injection)                                 |          🟡 (hooks) |             ✅ (jsonl)   |          ✅          |       ✅     |         ❌      |         ❌      |         ❌      |         ❌      |         ❌      |          ✅            |
| C3. Normalized event model that abstracts over jsonl entry shape, hook payloads, and future adapters       |          🟡         |             🟡           |          ❌          |       ❌     |        ✅       |        ✅       |        ✅       |        🟡       |        🟡       |          ✅            |
| C4. Sub-agent / Task tool parent-child preserved in the event model                                          |          ✅         |             ✅ (uuid)    |          🟡         |       ❌     |        ✅       |        ✅       |        ✅       |        🟡       |        ✅       |          ✅            |
| C5. First-class Skills + MCP server identity (not just "another tool")                                      |          ❌         |             ❌           |          ❌          |       ❌     |         ❌      |         ❌      |         ❌      |         ❌      |         ❌      |          ✅            |
| C6. Live tail without polling (push-based)                                                                  |          ✅ (WS)    |             🟡           |          ❌          |       ❌     |        🟡       |        🟡       |        🟡       |        🟡       |        ❌      |          ✅            |
| C7. Ended-session backfill (parses historical jsonl on launch)                                              |          🟡         |             ✅           |          ✅          |       ✅     |         ❌      |         ❌      |         ❌      |         ❌      |         ❌      |          ✅            |
| C8. Local-first / no cloud dependency                                                                       |          ✅         |             ✅           |          ✅          |       ✅     |         ❌      |         🟡 (OSS) |        ✅       |         ❌      |         ❌      |          ✅            |
| C9. Native desktop shell (menubar, notifications, fast cold-start)                                          |          ❌         |             ❌           |          ❌          |       ❌     |         ❌      |         ❌      |         ❌      |         ❌      |         ❌      |          ✅            |
| C10. Schema is multi-source ready (Claude Code today, Codex CLI / Cursor agent / custom adapters tomorrow) |          ❌         |             ❌           |          ❌          |       ❌     |        ✅       |        ✅       |        ✅       |        ✅       |        ✅       |          ✅            |

---

## Per-competitor notes (real fetches, not summaries of summaries)

### P2 — agents-observe (https://github.com/simple10/agents-observe)
- **What they do well**: unified live + historical sessions in one UI, push-based (WebSocket) updates, swimlane visualization of multi-agent activity, dedupes PreToolUse + PostToolUse into a single row server-side. Sub-agent lifecycle tracked.
- **Where they miss**: schema is hook-shaped, not action-shaped — every consumer has to re-derive intent from tool name strings. No first-class Skills/MCP identity. No native shell. Requires a long-running local server + WebSocket client (Docker-ish footprint).
- **What we steal**: the merge-Pre+Post-into-one-event pattern; the WebSocket-style push model.

### P1 — claude-trace-replay (https://github.com/harrylettering/claude-trace-replay)
- **What they do well**: clean parent-child via the Claude Code jsonl `uuid`/`parentUuid` fields. Domain types in `src/types/`, dedicated `flowParser.ts`. Best-in-class for **single-session deep replay**.
- **Where they miss**: built around static jsonl loading; live tail is bolted-on (`pty-claude-demo.cjs`). No cross-session list. Single-user, single-repo viewer, not an inbox.
- **What we steal**: the `uuid` / `parentUuid` keying for the span tree; entry-type taxonomy (`user`, `assistant`, `system`, tool-use blocks, tool-result blocks).

### P5 — claude-code-log (https://github.com/daaain/claude-code-log)
- **What they do well**: rock-solid jsonl → static HTML; ships per-session reports; widely used (~970 stars).
- **Where they miss**: static; no live; no cross-session. Pure read-once model.
- **Gap we fill**: live + ended in one place; persistent application, not a one-shot report.

### P8 — ccusage (https://github.com/ryoppippi/ccusage)
- **What they do well**: canonical token/cost math from jsonl; cache-token accounting; 5h/7d quota windows.
- **Scope**: usage analytics only — no session model, no replay, no event stream. Different product, but we adopt their math in v0.6.

### LangSmith (https://docs.langchain.com/langsmith/observability-concepts)
- **Model**: `Trace` = collection of `Run`s (max 25k per trace); each `Run` is a span. Run types include LLM, Tool, Chain, Retriever, etc. Parent-child via run nesting.
- **What they do well**: clean span-tree, multi-agent first-class, mature query layer.
- **Where they miss**: cloud-coupled; requires SDK wrapping every LLM call; no live monitor for code-running agents like Claude Code; UI doesn't distinguish in-progress from ended in a glanceable way (you go look at a trace, not at "who's working").
- **What we adopt**: the Run-as-typed-span idea; parent-child as a tree, not a flat list.

### Langfuse (https://langfuse.com/docs/observability/data-model)
- **Model**: `Session` → `Trace` → `Observation` (nested). Observation types: `generation`, `toolcall`, RAG step, etc. New model is observation-centric and immutable (write-once). Trace-level metadata propagated to every observation SDK-side.
- **What they do well**: explicit Session-above-Trace concept (we use the same hierarchy); immutable event log fits append-only file watching.
- **Where they miss**: still SDK-instrumented; "live vs completed" is not a UI primitive; Self-host OSS is solid but heavyweight (Postgres + Clickhouse).
- **What we adopt**: Session > Trace > Observation hierarchy collapsed for our case to **Session > Span > AgentAction** (we don't need Trace because each Claude Code session is one trace).

### Phoenix / OpenInference (https://arize.com/docs/phoenix/tracing/concepts-tracing)
- **Model**: span kinds = `LLM`, `CHAIN`, `TOOL`, `RETRIEVER`, `EMBEDDING`, `AGENT`, `RERANKER`. Attributes follow OpenInference semantic convention (`openinference.span.kind`, `llm.input_messages.<N>.message.role`, `input.value`, `output.value`, `retrieval.documents.<N>...`).
- **What they do well**: open standard; OpenTelemetry-compatible; vendor-neutral.
- **Where they miss**: span kinds are too generic for code-running agents — "TOOL" doesn't tell you bash vs file-edit vs MCP vs skill, which is what our users care about.
- **What we adopt**: the **discriminated-union pattern**, but with kinds tuned for code-execution agents (`bash`, `file_edit`, `mcp_tool_call`, `skill_invoke`, `subagent_dispatch`) instead of generic LLM-app kinds.

### AgentOps (https://www.agentops.ai/)
- **Model**: event-priced (LLM, tool, error, prompt-injection-attack events). "Time Travel Debugging" replay. Multi-agent supported.
- **Where they miss**: cloud SaaS; no live monitor for Claude Code without SDK wrap; opaque schema (no public data model docs).
- **What we adopt**: nothing structural — informs the competitive landscape only.

### Helicone (https://docs.helicone.ai/features/sessions)
- **Model**: requests grouped by `Helicone-Session-Id` HTTP header; hierarchy via `Helicone-Session-Path` (`/parent/child/grandchild`); type via `Helicone-Session-Name`. **Sessions unify ongoing and completed traces with no explicit terminal state** — a session is just "all requests with this ID."
- **What they do well**: dead-simple session-as-id model; path strings as parent-child shorthand.
- **Where they miss**: requires routing every LLM call through their proxy or SDK; nothing for code-running agents.
- **What we adopt**: the **"session is just an ID, no terminal state in the schema"** insight. Whether a session is `live`, `idle`, or `ended` is derived from "has the file been written to in the last N seconds" — never a stored boolean.

---

## Differentiation — three sentences

1. **Every general-purpose observability platform** (LangSmith, Langfuse, Phoenix, AgentOps, Helicone) requires SDK or proxy instrumentation; **none of them ingest Claude Code's native jsonl + hook stream zero-config**. We do.
2. **Every Claude-Code-specific tool** (P1, P5, ccusage) treats live and ended as separate worlds — replay viewers vs. dashboards vs. usage CLIs; **only agents-observe unifies them**, and even agents-observe has no native shell and no first-class Skills/MCP identity.
3. **Our AgentAction schema is the first one tuned for code-execution agents specifically** — `bash`, `file_edit`, `mcp_tool_call`, `skill_invoke`, `subagent_dispatch` are first-class variants, not strings inside a generic `tool_call` event. This is what unlocks the Catalog killer feature in v0.4 and the Loop Detector in v0.5; without it those features are string-matching hacks.

---

## References

- Claude Code hooks docs: https://code.claude.com/docs/en/hooks (fetched 2026-04-27 — full event list verbatim above)
- Real jsonl shape (verified locally): `~/.claude/projects/<slug>/<session-uuid>.jsonl`, fields `{uuid, parentUuid, sessionId, timestamp, type, message, cwd, gitBranch, isSidechain, version, ...}`
- agents-observe README / arch: https://github.com/simple10/agents-observe
- claude-trace-replay: https://github.com/harrylettering/claude-trace-replay (parser at `src/utils/`, types at `src/types/`)
- claude-code-log: https://github.com/daaain/claude-code-log
- ccusage: https://github.com/ryoppippi/ccusage
- LangSmith: https://docs.langchain.com/langsmith/observability-concepts
- Langfuse data model: https://langfuse.com/docs/observability/data-model
- Phoenix / OpenInference: https://arize.com/docs/phoenix/tracing/concepts-tracing
- AgentOps: https://www.agentops.ai/
- Helicone Sessions: https://docs.helicone.ai/features/sessions
- Prior cross-feature research: `/Users/mengxionghan/workspace/Private/docs/Projects/Agent-Viz/101- Claude-Code-Session-Replay-Landscape.md`
