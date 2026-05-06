# inspector-agent-conversation — 01-competitors

> Owner: PM. Generated 2026-05-06. Five competitors across (a) resizable
> side panels, (b) terminal-style transcript scrollback, (c) main-vs-sub
> agent labeling. Sourced via WebSearch + WebFetch + first-hand product
> familiarity. URLs preserved for QA / Designer reference.

---

## C1 — VS Code (and the React community pattern it inspired)

URL refs:
- VS Code custom layout docs:
  https://code.visualstudio.com/docs/configure/custom-layout
- "Building a resizable sidebar with persisting width" pattern guide:
  https://stackademic.com/blog/building-a-resizable-sidebar-component-with-persisting-width-using-react-tailwindcss
- `react-resizable-panels` (the library most agent UIs ship with):
  https://github.com/bvaughn/react-resizable-panels

**Their take.** VS Code uses a 4-px hit area on side-bar splitters with a
transparent extension to ~8 px on hover. Width persists per-workbench in
the user's settings. Double-click on the splitter resets to a default;
keyboard resize works when the splitter has focus. The pattern is so
well-internalized that the React ecosystem packaged it as
`react-resizable-panels`, and most LLM-trace UIs (LangSmith, Braintrust,
Phoenix) use either VS Code itself (Cursor) or that lib.

**What they do well.**
- Hit area is wider than the visible stripe (forgiving grab).
- Persisted width survives across sessions.
- Reset-on-double-click is universal.
- Keyboard accessibility on the splitter.

**What they do badly / miss.**
- The splitter is invisible until hover. Discoverability is the #1
  community complaint (
  https://www.reddit.com/r/vscode/comments/1m9wwok/how_can_i_persist_the_sidebar_and_panel_layout_in/
  ). This is **the exact failure** the agent-viz user reported.
- No identity badge inside the panel — they assume the user knows what
  panel they're in.
- Touch-device resize jumps to the edge (
  https://github.com/bvaughn/react-resizable-panels/issues/662 ); we
  ignore touch.

**For us.** Adopt the wider-hit-area + double-click-reset + keyboard
pattern. Beat them on discoverability with a slightly more visible
hairline (60% accent on hover, not 40%) and a "drag to resize" tooltip
on first hover after install (deferred — `OPEN-QUESTIONS` Q-DESIGN-3).

---

## C2 — LangSmith (LangChain trace viewer)

URL refs:
- Trace management docs: https://docs.langchain.com/langsmith/manage-trace
- Public example trace (LangChain blog):
  https://blog.langchain.com/langsmith/

**Their take.** LangSmith renders agent runs as a left-tree of nested
spans with a right-pane "Inspector" showing the selected span's input,
output, and metadata in a scrollable card. For sub-agent runs (LangGraph
nodes), the right pane shows a JSON view with parent/child relationship
encoded in the breadcrumb tree. The right pane is resizable via the
standard hit-area splitter; width does not persist across navigation.

**What they do well.**
- Spans-as-tree is genuinely nice for navigation.
- Right-pane content is generously padded; long outputs are readable.
- Cmd+click to open span in new tab — power-user move.

**What they do badly / miss.**
- **No "this is the main agent vs. a sub-agent" header label** in the
  inspector. The hierarchy is encoded only in tree position, not in
  the inspector chrome itself. New users routinely lose track of which
  agent they're inspecting after deep nesting.
- Right pane shows JSON/markdown of one span at a time — there is no
  "show me the entire conversation for this agent as a scrollable
  transcript". You scroll the tree; you do not scroll the agent's
  history. This is the gap our spec attacks.
- Width does not persist.

**For us.** The agent-viz Inspector should differ on two fronts:
prominent MAIN/SUB badge in the chrome (LangSmith doesn't), and
transcript-as-scrollback (LangSmith only does single-span JSON).

---

## C3 — Arize Phoenix (open-source trace UI)

URL refs:
- Tracing concepts: https://arize.com/docs/phoenix/tracing/concepts-tracing/what-are-traces
- Sessions trace view (multi-turn): https://x.com/ArizePhoenix/status/2049162428043477322
- Phoenix repo: https://github.com/Arize-ai/phoenix

**Their take.** Phoenix has a 2-pane trace viewer: span tree on the left,
detail card on the right. Recently added a "Sessions" view for multi-turn
agents that renders the full conversation as a chat-like vertical scroll
(user bubbles right, assistant left). Span kinds (`AGENT`, `LLM`,
`TOOL`, `RETRIEVER`, `EMBEDDING`, `GUARDRAIL`) are color-coded with icons.

**What they do well.**
- The Sessions view is the closest in industry to what our user is asking
  for — full transcript, scrollable, identity-annotated by span kind.
- Color + icon for every span kind is consistent with our `KIND_META`
  approach.
- Auto-scroll to latest in live sessions.

**What they do badly / miss.**
- Sessions view and Span detail view are **separate pages**, not the
  same panel. You can't pick a sub-agent from a tree and see its
  transcript inline; you context-switch to a different URL.
- Right detail panel is fixed-width (no resize handle).
- "Agent" is a span kind but the UI doesn't have a dedicated chrome
  banner for "you are looking at the MAIN agent's conversation" vs. a
  child agent.

**For us.** Take the Sessions view's transcript pattern, fold it into
the same Inspector panel where span details live, and add the MAIN/SUB
banner Phoenix lacks.

---

## C4 — Cursor IDE (closest analog: "main agent + subagent" surface)

URL refs:
- Cursor 2.4 subagents launch ("Ship Bigger Before It Breaks"):
  https://www.youtube.com/watch?v=wymC6XG9bms
- Cursor subagent invocation behavior thread:
  https://forum.cursor.com/t/agent-ignores-explicit-subagent-invocation-and-fulfills-request-directly-instead-of-using-task-tool/159801
- Chat panel sizing thread:
  https://forum.cursor.com/t/chat-panel-text-size-issue/153594

**Their take.** Cursor 2.4 ships subagents that explore the codebase in
parallel before the main agent codes. The chat panel inherits VS Code's
right-side panel resize (works fine); panel text size is configured
separately under Cursor Settings → Agents → Text Size. Subagent calls
appear inline in the main agent's chat with a small chip ("Searching with
subagent…") rather than as a switchable sub-conversation panel.

**What they do well.**
- Inherits VS Code resize affordances (better than ours today).
- Subagent activity is visible inline, no context switch needed for
  light status.

**What they do badly / miss.**
- **No way to view a subagent's full conversation as a separate
  transcript.** The chip in main chat is all you get; deep inspection
  requires scrolling the parent agent's logs and grepping by hand.
  The forum thread above shows users repeatedly confused about whether
  a request was handled by the main agent or a subagent.
- No persistent "this is subagent X" header — the chip vanishes once
  the subagent returns.
- Text-size setting buried under Settings → Agents → Text Size is
  the main complaint surface.

**For us.** Our entire pitch — "click a subagent, see its full
conversation in a clearly labeled panel, terminal-style scroll" — is
exactly the gap Cursor users are publicly asking for. This is our
strongest differentiation point against the most-used product in the
adjacency.

---

## C5 — Braintrust (LLM eval / playground / trace)

URL refs:
- Tracing quickstart: https://www.braintrust.dev/docs/tracing-quickstart
- Iterate in playgrounds: https://www.braintrust.dev/docs/evaluate/playgrounds
- CrewAI multi-agent integration:
  https://docs.crewai.com/en/observability/braintrust

**Their take.** Braintrust's Logs page renders auto-instrumented AI calls
as a span tree. Multi-agent runs (CrewAI) are represented as parent/child
spans via OpenTelemetry's `BraintrustSpanProcessor`; the parent/child
relationship is displayed in the tree but not in any header chrome of the
detail pane. Detail pane is resizable; width is not persisted across
sessions.

**What they do well.**
- OpenTelemetry parent/child spans give them a clean data model for
  main-vs-sub.
- Playground "diff mode" for comparing two trace runs — adjacent to a
  10× version of our feature (deferred to `session-compare` per
  ROADMAP).

**What they do badly / miss.**
- Same as LangSmith: no chrome-level "main agent" / "sub-agent"
  identity in the right pane. You infer it from the tree position.
- No transcript-as-scrollback for an agent. One span at a time in the
  detail pane.
- Subagent labeling requires custom OTEL attributes set by the
  framework. CrewAI sets them; raw OpenAI Agent SDK users get
  generic `LLM Span 1`, `LLM Span 2` — exactly the
  "标注一下是主 agent 还是 sub agent" failure our user is reporting.

**For us.** Braintrust shows the failure mode of inferring identity from
tree position alone. We avoid it by making the chrome itself say MAIN /
SUB.

---

## Comparison Table

Capabilities × competitors. Y = ships it, P = partial, N = doesn't.
Last column is the agent-viz target after this iter ships.

| Capability                                             | VS Code | LangSmith | Phoenix | Cursor | Braintrust | **agent-viz (target)** |
|--------------------------------------------------------|:-------:|:---------:|:-------:|:------:|:----------:|:----------------------:|
| Resizable side panel with drag handle                  |   Y     |    Y      |   N     |   Y    |    Y       | **Y (8 px hit area)**  |
| Width persists across sessions                         |   Y     |    N      |   N     |   Y    |    N       | **Y (localStorage)**   |
| Discoverable handle affordance (visible at rest)       |   N     |    N      |   N     |   N    |    N       | **P (brighter hover)** |
| Keyboard-resize the panel                              |   Y     |    N      |   N     |   Y    |    N       | **Y (←/→/Home/End)**   |
| Double-click to reset width                            |   Y     |    N      |   N     |   Y    |    N       | **Y**                  |
| Click-an-agent-see-its-transcript (single panel)       |   N     |    P      |   P     |   N    |    P       | **Y**                  |
| Terminal-style scrollback (mono, jump-to-latest)       |   N     |    N      |   P     |   N    |    N       | **Y**                  |
| Auto-scroll to latest on append, no animation          |   N     |    N      |   Y     |   Y    |    N       | **Y**                  |
| MAIN-vs-SUB identity in panel chrome (not just tree)   |   N     |    N      |   N     |   N    |    N       | **Y (badge in header)**|
| Sub-agent role/type shown in label                     |   N     |    P      |   P     |   N    |    P       | **Y (`subagent · designer`)** |
| Empty-agent state copy                                 |   P     |    P      |   P     |   N    |    N       | **Y**                  |
| Span-detail view preserved when not on agent           |   —     |    Y      |   Y     |   —    |    Y       | **Y**                  |

---

## Differentiation (3-sentence pitch)

agent-viz is the only one of the five that combines a **resizable single
panel** that flips identity-aware between **(a) span detail** when you
click a Flow node and **(b) full-transcript scrollback** when you click
an agent — and the only one whose chrome actually labels MAIN vs. SUB
above the fold rather than burying it in a tree position. Where Phoenix
has the transcript view but on a separate page, and Cursor has the
right resize affordance but loses subagent identity entirely, our
Inspector unifies both jobs in one column without forcing a context
switch. The resize handle, default width, and persistence finally meet
VS Code's bar — which is a baseline expectation that none of the
LLM-trace tools (LangSmith / Phoenix / Braintrust) currently clear.

---

## Risks / contrary evidence

- **Risk: "scrollback in a 560 px wide panel is still too narrow for
  long assistant turns"**. Mitigation: the resize handle + raised max
  (1100 px) + persisted width let the user dial in their preferred
  size once. Hero screenshot at 720 px is the validation target.
- **Risk: collapsing live-mode `liveBodyFor` for agent selections may
  surprise Flow-mode users.** Mitigation: explicit out-of-scope item
  #6 — flag for Designer + add a follow-up if the dogfood pass on
  Flow surfaces complaints.
- **Risk: pinned-only auto-scroll (AC19) deviates from user's literal
  "直接展示到最新的内容".** Mitigation: Open Question Q-DESIGN-1 puts
  the call in Designer's hands; both behaviors are one-line code
  flips.
