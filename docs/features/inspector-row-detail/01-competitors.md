# inspector-row-detail — Competitive analysis

> Captured 2026-05-07. Five direct competitors evaluated on the specific question: **how does each tool render a single tool-call / action row in a transcript view, balancing density vs. detail per row?**
>
> The lens is per-row, not per-page. We already win on the page-level layout (`replay-two-tier-layout`, `inspector-agent-conversation`); the open gap is row-level information density.

---

## Competitors evaluated

### 1. Claude Code terminal UI (the gravitational reference)
- **URL**: <https://docs.claude.com/en/docs/claude-code/overview> + visible behavior in any live session
- **Per-row treatment**: Each tool call is one line, formatted as `Verb(arg-key: arg-value, ...)`. Examples seen in user's bug-report screenshot:
  - `Search(pattern: '--data-theme...', path: 'src/styles/tokens.css')`
  - `Read(src/styles/tokens.css)`
  - `Bash(command: "bun run typecheck && bun test", description: "Type-check + tests")`
  - `Task(subagent_type: "dev", prompt: "Refactor inspector row formatter")`
- **What it does well**: zero ambiguity — every row carries the actual data field, formatted as a function call. Uses ellipsis on long values: `pattern: '--data-theme...'`. The tool name is the verb; never falls back to the bare type word. Path arguments rendered workspace-relative.
- **What it does badly / misses**: scroll-only, no hover-for-full-value, no kind tint (everything is white text on black), no duration/exit-code chip per row, no click-to-inspect. The function-call formatting is dense but reading it requires parsing the parens — vs. our two-line layout (label up top, preview below) which is more glance-friendly.
- **Lesson for us**: **never render the bare type word**. Always show the actual data field. Function-call style isn't required (we use a two-line layout); the substance — concrete arg values — is.
- **Reference**: live terminal output; bug report screenshot 2026-05-07.

### 2. LangSmith trace inspector (LLM-trace baseline)
- **URL**: <https://docs.langchain.com/langsmith/observability-quickstart>
- **Per-row treatment**: Tree of runs. Each row is `<tool/chain name> · <duration> · <token count>`. Clicking expands a side panel showing inputs + outputs as pretty-printed JSON. Truncation: row label is full chain name (no ellipsis); side-panel JSON is collapsed to first ~10 lines with "show more".
- **What it does well**: every row carries duration + token count inline (no hover needed for those two metrics). Side-panel reveals full args / output without leaving the page.
- **What it does badly / misses**: row text is just the chain name — args don't appear inline; you have to click. So at a glance, two consecutive `ChatOpenAI` rows look identical. Empty cancelled-run rows render blank ([langsmith-sdk #2172](https://github.com/langchain-ai/langsmith-sdk/discussions/2172)).
- **Lesson for us**: inline duration is good (we already plan this via `metaLine`). Don't hide args behind a click — show them inline (our advantage).

### 3. Arize Phoenix trace view
- **URL**: <https://docs.arize.com/phoenix/tracing/llm-traces-1>
- **Per-row treatment**: Span list with collapsed/expanded toggles. Collapsed row: `[span-name] [latency] [status]`. Expanded: full attributes table (key/value pairs). Tool-call spans named after the tool (`Search`, `Retriever`, `LLM`).
- **What it does well**: status badge per row (OK / ERROR / UNSET) is glanceable. Latency right-aligned, monospace.
- **What it does badly / misses**: collapsed row has no preview of the actual input — you only see the span name. Two `Retriever` rows are visually identical until expanded. Expanded view requires a click + scroll. Empty-attribute panels treated as "instrumentation gap, not a UI defect" per Phoenix's philosophy — same anti-pattern we're fixing.
- **Lesson for us**: status/duration chips are good (we already plan via `metaLine`). The "expand to see anything useful" UX is the failure mode we're explicitly avoiding.

### 4. OpenAI Playground tool-use trace
- **URL**: <https://platform.openai.com/docs/guides/function-calling>
- **Per-row treatment**: Tool calls in conversation render as collapsed JSON blocks: `function_call: get_weather({"location": "SF"})`. The function name + serialized args are inline on one line with monospace; click expands the JSON pretty-printed. Result rows render `tool_result:` + first 60 chars of the result, with click-to-expand for the full result.
- **What it does well**: inline function-call signature with truncated args is exactly the pattern our spec proposes for `mcp_tool_call` / `tool_other` (`<name> · args: <JSON.slice(0,60)>`). Concrete data on the row, not behind a click.
- **What it does badly / misses**: no kind taxonomy — everything is `function_call` regardless of whether it's BASH-like or FILE-like. No path-aware formatting; a file path is just another JSON value.
- **Lesson for us**: validate our `<name> · args: <JSON-clip>` pattern for tool-other / mcp / skill is industry-standard for the function-call case. Our advantage is the kind taxonomy that lets us pick a smarter per-kind preview (path for FILE_*, command for BASH).

### 5. Cursor IDE Composer chat / Continue.dev
- **URL**: <https://cursor.com/docs/agent> + <https://continue.dev/docs>
- **Per-row treatment**: Tool calls in the agent chat render as collapsed cards titled by the tool name + a one-line subtitle showing the most-salient arg (file path for `read_file` / `edit_file`, command for `terminal`). Click expands to full diff or output. Cursor's `Read(file_path)` and `Edit(file_path)` rows show the basename + path stem in mono.
- **What it does well**: per-kind preview rules — Cursor's `read_file` row shows the path prominently; `terminal` row shows the command; `codebase_search` row shows the query. Exactly the per-kind formatter strategy our spec proposes. Truncation with hover is also Cursor's pattern.
- **What it does badly / misses**: parent/sub-agent transcript is one stream — no separate "click sub-agent → see its transcript" view; the recent (2.6.x → 3.x) regression on parent-row clickability noted in `main-agent-panel-clickable` competitive analysis. Tool args beyond the headline aren't surfaced — you have to click.
- **Lesson for us**: validates the kind-aware preview rules in our table. Confirms the truncate-with-hover pattern. Confirms not to overload one row with multiple args (headline arg only).

### 6. Braintrust multi-agent logs (noted, not deep)
- **URL**: <https://www.braintrust.dev/docs/guides/logs>
- **Per-row treatment**: Tool-call rows similar to Phoenix — name + duration + status; details require expand. No per-kind formatting; everything looks like a generic span.
- **Why noted not deep**: Braintrust converges on the same pattern as Phoenix and LangSmith (collapsed-by-default, click to see anything). Doesn't move the needle vs. the three already analyzed.

---

## Capability comparison

Rows = capabilities; columns = competitors + agent-viz today + agent-viz proposed.

| Capability | Claude Code term. | LangSmith | Phoenix | OpenAI Playground | Cursor | agent-viz (today) | agent-viz (proposed) |
|---|---|---|---|---|---|---|---|
| Inline arg/path preview per row (no click) | ✅ | ❌ | ❌ | ✅ | ✅ | ⚠️ partial | ✅ |
| Per-kind preview rules (path for FILE, cmd for BASH, etc.) | ✅ | ❌ | ❌ | ❌ | ✅ | ⚠️ partial | ✅ |
| Never falls back to bare type word | ✅ | n/a | n/a | ✅ | ✅ | ❌ (`tool` / `subagent`) | ✅ |
| Truncation with hover-for-full | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ | ✅ |
| Kind icon + kind label per row | ❌ | ⚠️ icon only | ✅ | ❌ | ⚠️ icon only | ✅ | ✅ (unchanged) |
| Inline duration / exit code chip | ❌ | ✅ | ✅ | ❌ | ❌ | ❌ (data exists, unrendered) | ✅ |
| Mono for paths/commands, sans for prose | ⚠️ all mono | ⚠️ all sans | ⚠️ all sans | ⚠️ all mono | ✅ | ❌ | ✅ |
| Click-to-expand-full-payload | ❌ | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ (deferred to `inspector-row-drilldown`) |
| Auto-scroll + pinned-only state | ✅ | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ (unchanged) |

---

## Differentiation

Three sentences:

1. We are the only tool combining a **kind-typed `AgentAction` discriminated union** (so we can pick a smart per-kind preview rule, not a generic `name + args` template) with a **terminal-style two-line row** (label up top, concrete preview below) — Cursor has the per-kind smarts but a single-line card; OpenAI Playground has the inline preview but no kind taxonomy.
2. Our **truncation + hover-for-full** policy clears the bar that LangSmith / Phoenix / Braintrust all miss (they require an explicit click + side panel just to see what arg the row was called with) — and does it without the engineering cost of a click-expand UI in iter-1.
3. We **never render the bare type word** — fixing the bug that Phoenix's "instrumentation gap, not a UI defect" stance still ships with today, and matching the Claude Code terminal's "always show the actual data" baseline.

The risk: if the per-kind formatter mis-guesses what the salient field is for a given kind (e.g. for `tool_other` we pick `command` as the headline when the user actually cares about `description`), the user will perceive the preview as wrong. Mitigation: ship a Vitest table test with one case per kind sourced from real corpus JSONL fixtures so the rules are pinned to actual data shapes, not speculation.
