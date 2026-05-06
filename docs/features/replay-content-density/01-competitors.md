# replay-content-density — Competitive analysis

> Captured 2026-05-06. Five direct competitors evaluated on three capabilities aligned with the three issues this spec fixes: (1) parent-agent "current action" density, (2) active-worker indicator on a fixed roster, (3) click-to-conversation with empty-transcript fallback.

---

## Competitors evaluated

### 1. Claude Code (the terminal UI itself, our gravitational reference)
- **URL**: <https://code.claude.com/docs/en/whats-new>
- **Open feature request directly relevant to us**: <https://github.com/anthropics/claude-code/issues/48246> — "Show agent/subagent task progress in terminal UI (parity with third party wrappers)". The issue explicitly calls out **active subagent names, descriptions, status, elapsed time** + **current tool/command being invoked, shown persistently (not just in streaming output)** as the gap.
- **What it does well**: real-time tool-call stream is the gold standard. Each tool invocation gets one line: `Search(pattern: '--data-theme...', path: 'src/styles/tokens.css')` / `Read(src/styles/tokens.css)` / `+13 more tool uses`. Concrete, specific, never the word "subagent". Persistent footer: `Choreographing… 1m 4s · ↓ 1.3k tokens`.
- **What it does badly / misses**: scroll-only (no rewind). No structured roster of agents. No click-to-inspect — to read a sub-agent's transcript you need third-party tools. The Anthropic-side gap (issue #48246) is exactly what we already built containers for; we just haven't filled them.
- **Reference**: terminal screenshot in user's bug report; GitHub issue #48246.

### 2. Vibe Island (third-party Claude-Code wrapper, the field benchmark)
- **URL**: <https://github.com/anthropics/claude-code/issues/48246> (comparison screenshots embedded)
- **What it does well**: surfaces named tasks with status indicators, subagent breakdowns with per-agent status, current tool persistently displayed in a side panel. This is the UX bar the open Anthropic feature request is asking the official terminal to clear.
- **What it does badly / misses**: closed-source wrapper around the same JSONL we read; no structured kind taxonomy (their tool-call rows are free-text, ours are typed `AgentAction` discriminated unions); no click-to-replay; no rewind / DVR primitives; not a desktop app.

### 3. Temporal Web UI (workflow-engine reference for parent/children + active-step rendering)
- **URL**: <https://temporal.io/blog/the-dark-magic-of-workflow-exploration> + <https://docs.temporal.io/web-ui>
- **What it does well**: Pending Activities are inlined directly with their parent workflow event ("Pending Activities are directly associated with their associated Activity in the UI, not as a separate entity"). Liveness shown via dashed-line animation in purple — the active step is unmistakable from across the room. UI never shows an empty placeholder; absence-of-current-step is communicated via colour state, not text.
- **What it does badly / misses**: no notion of "tool calls" — Temporal's primitives are activities, not tool invocations. The Pending Activity panel shows args + retry counts but does NOT surface them prominently above the fold; you have to expand. No click-to-conversation (workflows have no transcript concept).
- **Lesson for us**: dashed/animated active state is more glanceable than a static dot. Apply to roster strip (B2 AC8).

### 4. LangSmith trace inspector (LLM-trace baseline)
- **URL**: <https://www.langchain.com/langsmith/observability> + <https://docs.langchain.com/langsmith/observability-quickstart>
- **What it does well**: tree of runs with each node labelled by the chain/tool name; clicking a run reliably opens its inputs/outputs in the right panel. Covers the click-to-inspect bar.
- **What it does badly / misses**: the parent run's "current step" is not surfaced as a dedicated panel — you read it off the tree's pulsing leaf, which requires training. Empty transcripts (cancelled runs, see [langsmith-sdk discussion #2172](https://github.com/langchain-ai/langsmith-sdk/discussions/2172)) render as blank panels with no fallback copy explaining the empty state — exactly the regression we're fixing in B3 AC16/17/18. No roster-strip concept; LangSmith assumes a heterogeneous set of chains, not a fixed agent team.

### 5. Arize Phoenix (OSS LLM-trace inspector, closest in spirit to our offline-first stance)
- **URL**: <https://arize.com/docs/phoenix/tracing/concepts-tracing/what-are-traces> + <https://medium.com/@ap3617180/debugging-agent-loops-bridging-the-observability-gap-with-arize-phoenix-de78cb093496>
- **What it does well**: Agent Graph view shows the parent → children topology when spans carry `graph.node.id` + `graph.node.parent_id`. Span detail panel populates rich attribute tables when present.
- **What it does badly / misses**: span detail panel is **empty when required attributes are missing** — Phoenix treats this as expected behaviour ("instrumentation gap, not a UI defect"). They do not provide a fallback copy explaining what went wrong, exactly the regression we're fixing in B3. No "current action" parent-agent card. No fixed roster — Phoenix assumes arbitrary spans, not a known agent team.

### 6. Cursor IDE Composer panel (mentioned for completeness, dev-tool reference)
- **URL**: <https://yogeshwar9354.medium.com/inside-cursor-2-0-and-composer-the-agent-first-ide-has-arrived-0862ac6abb3a>
- **What it does well**: persistent right-side panel showing the agent's current diff and tool stream; clicking an item in the activity log scrolls to the relevant code change.
- **What it does badly / misses**: single-agent assumption — no roster of parallel sub-agents. The active indicator is a spinner near the input, not a roster card. No empty-transcript fallback (Cursor crashes silently when a Composer run errors mid-stream — known community complaint).

---

## Capability comparison table

| Capability | Claude Code terminal | Vibe Island | Temporal UI | LangSmith | Phoenix | Cursor | **agent-viz (this spec)** |
|---|---|---|---|---|---|---|---|
| Parent-agent current action persistently shown above the fold | ✅ (stream-only) | ✅ | ⚠️ (color-only) | ❌ | ❌ | ✅ | ✅ |
| Current-action drills into active sub-agent's tool calls (not just "subagent dispatched") | ❌ (terminal interleaves) | ⚠️ (separate panel) | ❌ | ❌ | ❌ | ❌ | ✅ (B1) |
| Fixed-roster status board (PM / DESIGNER / DEV / QA / REVIEWER) | ❌ | ⚠️ (subagent list, no fixed roles) | ❌ | ❌ | ❌ | ❌ | ✅ (B2) |
| Active-role card visually unmistakable across the room (ring + pulse + body) | n/a | ⚠️ | ✅ (dashed pulse) | ⚠️ | ❌ | ⚠️ | ✅ (B2 AC8) |
| Graceful fallback when role doesn't match canonical roster (`OTHER` aggregator) | n/a | ❌ | n/a | n/a | n/a | n/a | ✅ (B2 AC9) |
| Click any sub-agent card → full conversation transcript in same panel | ❌ | ⚠️ | ❌ | ✅ | ⚠️ | ⚠️ | ✅ (B3) |
| Click works for ALL statuses (active/done/stuck/failed) AND all card variants | n/a | ⚠️ | n/a | ✅ | ⚠️ | ⚠️ | ✅ (B3 AC13/14) |
| Lazy-load child session JSONL when not in parent's frame cache | n/a | ❌ | n/a | ✅ (server-side) | ❌ | ❌ | ✅ (B3 AC15) |
| Honest empty-transcript copy distinguishing loading / no-child-session / zero-turns | n/a | ❌ | n/a | ❌ | ❌ | ❌ | ✅ (B3 AC16/17/18) |
| Status badge mirrored beside empty-transcript copy ("STUCK" / "DONE" / "FAILED") | n/a | ❌ | n/a | ❌ | ❌ | ❌ | ✅ (B3 AC19) |

Legend: ✅ delivers cleanly; ⚠️ partial / requires interpretation; ❌ absent.

---

## Differentiation

Three sentences, real:

1. **Only agent-viz combines a parent-agent live-action panel that drills into the dispatched sub-agent's actual tool calls (not just "I dispatched something"), a fixed-roster status board for the user's harness team, and a click-to-conversation inspector that gracefully handles every empty-transcript shape — in one column.** Vibe Island has the live action but no roster; Temporal has the active state but no transcript; LangSmith has the transcript but no roster and no fallback copy. Nobody has all three coordinated, and nobody else has the typed-action substrate to render `BASH → bun run typecheck` with a kind tint and exit code on a single line.
2. **We are the only tool that distinguishes "loading", "no child session was ever recorded", and "child session loaded with zero turns" in the empty-transcript area.** Phoenix and Cursor go silently blank; LangSmith's cancelled-run empty state is a known unaddressed gap (see [langsmith-sdk #2172](https://github.com/langchain-ai/langsmith-sdk/discussions/2172)); the existing `<AgentConversationBody>` copy `"No turns yet — waiting for first message."` is misleading for terminated sub-agents and gets fixed.
3. **The fixed-roster fallback (synthetic `OTHER` card) is unique.** Every competitor either assumes a known set of workers (Temporal) and crashes when they don't match, or assumes arbitrary heterogeneous spans (Phoenix, LangSmith) and shows a flat list. agent-viz aggregates non-roster sub-agents into a single tracked card, so the strip is always informative even on `general-purpose` Task dispatches. This is a small thing that closes a large class of "the strip is empty" complaints.

If we ship B1+B2+B3 as specced, we move from "we have the layout" (true today) to "we have the only tool a Claude-Code dogfooder can use as a glanceable monitor without alt-tabbing back to the terminal" — which is the same JTBD the open Anthropic feature request ([#48246](https://github.com/anthropics/claude-code/issues/48246)) is asking the official terminal to ship. We get there first because the JSONL data plane is already typed.

## Sources

- [Claude Code What's New](https://code.claude.com/docs/en/whats-new)
- [GitHub: Show agent/subagent task progress in terminal UI](https://github.com/anthropics/claude-code/issues/48246)
- [GitHub: PreToolUse hooks inside sub-agents cannot surface output](https://github.com/anthropics/claude-code/issues/55094)
- [Reddit: How to view sub-agent call full conversation thread](https://www.reddit.com/r/ClaudeAI/comments/1rhxk73/how_to_view_subagent_call_full_conversation_thread/)
- [Temporal — Dark Magic of Workflow Exploration](https://temporal.io/blog/the-dark-magic-of-workflow-exploration)
- [Temporal Web UI Docs](https://docs.temporal.io/web-ui)
- [Temporal — Let's Visualize a Workflow](https://temporal.io/blog/lets-visualize-a-workflow)
- [LangSmith Observability Quickstart](https://docs.langchain.com/langsmith/observability-quickstart)
- [langsmith-sdk #2172: Tracing while generating response](https://github.com/langchain-ai/langsmith-sdk/discussions/2172)
- [Arize Phoenix — What are Traces](https://arize.com/docs/phoenix/tracing/concepts-tracing/what-are-traces)
- [Debugging Agent Loops with Arize Phoenix](https://medium.com/@ap3617180/debugging-agent-loops-bridging-the-observability-gap-with-arize-phoenix-de78cb093496)
- [Inside Cursor 2.0 and Composer](https://yogeshwar9354.medium.com/inside-cursor-2-0-and-composer-the-agent-first-ide-has-arrived-0862ac6abb3a)
