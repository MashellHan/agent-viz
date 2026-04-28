# Competitors — flow-layout-redesign

> Scope of this competitive pass: how mature agent / trace observability tools
> lay out a **canvas + inspector** page. Specifically: where does the detail
> panel live, what is the canvas optimized for, how does selection survive
> mode/tab changes, and what do they do about visual hierarchy.
>
> We are not re-litigating "which graph engine"; that was settled in
> `replay-node-graph/01-competitors.md`. This pass is purely about page
> layout, panel purpose, and visual primitives.

---

## 1. Datadog APM — Trace View

- **URL**: https://docs.datadoghq.com/tracing/trace_explorer/trace_view/
- **What it is**: the production-grade reference for trace inspection. A flame
  graph + waterfall canvas on top, a sticky height-adjustable inspector panel
  on the bottom, with eight named tabs (Span Info / Infrastructure / Logs /
  Processes / Network / Security / Profiles / Span Links).
- **Layout pattern**: **bottom-pinned inspector**. The canvas owns vertical
  space; the inspector is a horizontal strip the user can drag taller. One
  selected span at a time. Selection survives switching between Flame Graph,
  Span List, Waterfall, and Map modes — same span stays highlighted, the
  inspector re-renders for the new mode but the data binding is stable.
- **Right panel purpose**: explicitly tabbed and labeled. The user is never in
  doubt what each tab shows because tab labels are nouns (Logs, Network) not
  verbs (View, Inspect).
- **What we should steal**:
  - Single inspector identity that survives mode switches.
  - Tabbed body where each tab is a noun describing its content.
  - Visible "Span 5 of 142 · click another to inspect" affordance — the
    inspector tells you what it is bound to.
- **What we should avoid**:
  - Bottom-pinned only works at desktop browser widths with infinite vertical
    real estate. Our Tauri shell is laptop-first; right-pinned is the better
    default for us.
  - Eight tabs is too many for our 19-kind taxonomy — we'd be hiding 60% of
    fields behind tabs the user never opens. Kind-aware single-body
    rendering wins.

## 2. Braintrust — Logs / Traces

- **URL**: https://www.braintrust.dev/docs/observe/view-logs
- **What it is**: LLM-app observability. Trace list on the left, trace detail
  pane on the right that opens when you click a row.
- **Layout pattern**: **right-side detail drawer**. Five view modes (Trace /
  Timeline / Thread / Signals / Views) toggleable in the canvas. Span tagging
  via `T` keyboard shortcut. Three format modes for inspector body: Pretty /
  JSON / YAML / Tree.
- **Right panel purpose**: clearly the "selected span detail" — header shows
  the span name + duration, body shows input/output/metadata in the chosen
  format. Persists across view-mode switches.
- **What we should steal**:
  - Right-side drawer (not bottom) — matches our window proportions.
  - Format toggle in the inspector header (Pretty / JSON / Raw) — pairs
    nicely with our 19-kind body renderers; advanced users can drop to JSON
    when the kind-aware view hides a field they want.
  - Keyboard shortcut to act on the selected span (T to tag in Braintrust;
    we already have Space/←/→ for play/step — natural to add P to pin, B to
    bookmark, J to jump).
- **What we should avoid**:
  - Five view modes (Trace / Timeline / Thread / Signals / Views) is two too
    many. We commit to three: Replay (⌘1) / Swimlane (⌘2) / Overview (⌘3).
    Adding a fourth without earning it dilutes the mental model.
  - Generic Pretty/JSON/YAML rendering misses the chance to compose
    domain-specific bodies (a tool_use with stdout+stderr, a thinking with
    chain-of-thought collapse, a file-edit with side-by-side diff).

## 3. LangSmith — Run Tree + Side Detail

- **URL**: https://docs.smith.langchain.com/observability/concepts
- **What it is**: LangChain's hosted trace explorer. Tree of runs on the
  left, full-bleed detail on the right, no canvas — pure list+detail.
- **Layout pattern**: **two-pane list+detail**, no graph canvas. Node tree
  (parent → child) on the left, run detail on the right. Detail is heavily
  tabbed (Inputs / Outputs / Metadata / Feedback / Tags).
- **Right panel purpose**: the entire product. The list is just navigation;
  the right pane is where you live.
- **What we should steal**:
  - Tree-aware breadcrumbs in the inspector header (e.g., `session > main >
    Task tool > thinking`) so the user always knows where the selected node
    sits in the agent hierarchy. We have `parentId` + `isSidechain` already.
  - Run-level metadata in the panel footer (model, tokens, cost) without
    requiring a tab switch — these are universal and cheap.
- **What we should avoid**:
  - Their lack of a canvas is the gap we exploit — flow visualization is
    why users come to agent-viz. Our inspector must be a *peer* to the
    canvas, not a replacement.
  - Tab proliferation (Inputs / Outputs / Metadata / Feedback / Tags / etc.)
    — fights against quick scanning. Scroll-stack with collapsible sections
    is faster for 90% of inspections.

## 4. LangGraph Studio — Graph Canvas + Node Inspect

- **URL**: https://github.com/langchain-ai/langgraph-studio
- **What it is**: an Electron desktop app for inspecting LangGraph agent
  graphs. Force-directed graph canvas with click-to-inspect node details.
- **Layout pattern**: **canvas + side drawer**. Graph occupies most of the
  window, drawer slides in from the right with node details. Drawer is
  closeable to reclaim canvas space.
- **Right panel purpose**: node inspector. Shows state, inputs, outputs, the
  function body source. Closeable.
- **What we should steal**:
  - Drawer is **closeable** — power users who know the graph want max
    canvas. A collapse arrow on the inspector divider is table stakes.
  - Source-code-grade rendering of node internals (syntax highlighting,
    monospace) — when we render a Bash tool_use, the command should look
    like a terminal, not prose.
- **What we should avoid**:
  - Drawer-as-overlay (LangGraph's drawer floats above the canvas) breaks
    spatial expectations. Our right pane is a fixed column; that's correct
    for laptop-first.
  - No keyboard navigation between nodes in the canvas — they only support
    click. We get arrow-key navigation for free via our frame ordinals.

## 5. Agent Flow (VS Code extension by patoles)

- **URL**: https://marketplace.visualstudio.com/items?itemName=patoles.agent-flow
- **What it is**: a VS Code extension that renders Claude Code session JSONL
  as an animated flow chart inside the editor.
- **Layout pattern**: **single-canvas with click-to-inspect**, but the
  inspect target opens as a **VS Code peek window** (a transient overlay,
  not a sticky panel).
- **Right panel purpose**: there is no persistent right panel — every detail
  view is a peek that closes on outside-click.
- **What we should steal**:
  - Animated edges/particles is genuinely the right primitive for "agent
    flow" — we already do this; this just confirms the choice is correct.
  - Extension-native authoring (lives where the user codes) is the model
    we *don't* compete on; we compete on cross-session aggregation and
    macOS-native chrome.
- **What we should avoid**:
  - Transient peek windows lose context. The user clicks span A, reads,
    closes; clicks span B, reads, closes; can never compare A and B
    side-by-side. Our sticky right pane is strictly better for
    investigation workflows.
  - No mode switch (no swimlane equivalent, no overview) — they are a
    one-trick view. Our three-mode shell needs the inspector to *be the
    constant* across modes.

---

## 6. Comparison table

| Capability                                    | Datadog APM | Braintrust | LangSmith | LangGraph Studio | Agent Flow | **agent-viz (target)** |
| --------------------------------------------- | ----------- | ---------- | --------- | ---------------- | ---------- | ---------------------- |
| Single inspector identity (1 panel, not 2)    | ✅          | ✅         | ✅        | ✅               | ❌ (peek)  | ✅ (currently 2; fix) |
| Inspector survives mode/view switch           | ✅          | ✅         | n/a (no modes) | n/a         | n/a        | ✅                    |
| Inspector closeable to reclaim canvas         | ✅ (drag)   | ✅         | ❌        | ✅               | n/a        | ✅                    |
| Kind-aware body renderers (>10 kinds)         | ❌ (generic)| ❌         | ❌        | partial          | ❌         | ✅ (19 kinds)        |
| Format toggle (Pretty / JSON / Raw)           | ❌          | ✅         | ❌        | ❌               | ❌         | ✅ (steal)           |
| Keyboard nav between selections               | partial     | ✅ (T tag) | ❌        | ❌               | ❌         | ✅ (← → already)     |
| Tree-aware header breadcrumbs                 | ✅          | partial    | ✅        | ❌               | ❌         | ✅ (steal)           |
| Lane / band visual separation in canvas       | ✅ (waterfall) | ❌      | n/a       | ❌ (force-graph) | ✅         | ✅ (fix luminance)   |
| Animated edges with particles                 | ❌          | ❌         | ❌        | ❌               | ✅         | ✅                    |
| Real-Tauri-shell QA evidence on local sessions| ❌ (web SaaS) | ❌      | ❌        | partial (electron)| ❌        | ✅                    |
| Local-first (no cloud, your JSONL)            | ❌          | ❌         | ❌        | ✅               | ✅         | ✅                    |
| Mode-stable selection across ⌘1/⌘2/⌘3         | partial     | n/a        | n/a       | n/a              | n/a        | ✅ (target — new)    |

---

## 7. Our differentiation

Three things only agent-viz does after this redesign:

1. **One inspector, mode-stable, kind-aware.** Datadog and Braintrust have a
   single inspector, but it's a generic key/value renderer. LangGraph and
   Agent Flow do node inspection but it's transient. We are the only tool
   where the *same selected span* hydrates richly in three different views
   (Flow / Swimlane / Overview) without losing identity. The right pane
   becomes the constant the user steers from.

2. **Local + 19-kind taxonomy.** Local-first like LangGraph and Agent Flow,
   but with a parser-validated 19-kind variant set (USER, ASSISTANT,
   THINKING, TOOL, SKILL, MCP, SUBAGENT, FILE_EDIT, …) that drives bespoke
   body renderers. Cloud tools can't justify per-kind UX investment because
   their schema is generic OpenTelemetry; we can because our domain is one
   product (Claude Code).

3. **Tauri-native chrome on macOS.** None of the above feel native on
   macOS. LangGraph Studio is Electron (slow, non-native scrollbars).
   Datadog/Braintrust/LangSmith are browser. Our window-vibrancy + native
   menubar + ⌘-key shortcuts give the inspector the same polish as Things
   3 or Linear. This is *visible at first glance*, which is exactly what
   the dogfood feedback ("不知道干嘛用的") was complaining about.

If we don't ship #1 — mode-stable single inspector — we are competing in
the same drawer-pattern shoebox as everyone else and the layout complaint
will recur. #1 is the load-bearing differentiator for this feature.

---

## 8. Risks flagged from competitive review

- **R1**: Braintrust ships five view modes; we are committing to three.
  If users start asking for Thread / Signals views post-ship, we have a
  framework that can grow — but only if the inspector is mode-stable.
  Building mode-stable now is the cheap version; retrofitting later is
  the expensive version. (This is the spec's main bet.)
- **R2**: Closeable inspector (LangGraph pattern) is good for power users
  but adds a state to remember. Spec calls for it; needs a clear
  collapsed-state visual so users don't think the panel broke.
- **R3**: Datadog's bottom-panel works because of infinite browser
  height. Our laptop-first form factor mandates right-side. Designer
  must validate at 1280×800 (MacBook Air baseline) that canvas stays
  usable with inspector open at 360–420px wide.

---

## References

- Datadog Trace View — https://docs.datadoghq.com/tracing/trace_explorer/trace_view/
- Braintrust Logs — https://www.braintrust.dev/docs/observe/view-logs
- LangSmith Observability — https://docs.smith.langchain.com/observability/concepts
- LangGraph Studio — https://github.com/langchain-ai/langgraph-studio
- Agent Flow (VS Code) — https://marketplace.visualstudio.com/items?itemName=patoles.agent-flow
- Prior agent-viz competitive pass (depth-first on graph engines) —
  `docs/features/replay-node-graph/01-competitors.md`
