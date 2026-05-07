# inspector-row-detail — 00-spec

> Owner: PM. Generated 2026-05-07. Source: user dogfood feedback (verbatim,
> Chinese) on the right-column Inspector's `<AgentConversationBody>`. Surgical
> content-density hotfix on the conversation transcript rows. UI-only.
> No backend, no new IPC, no schema change.

---

## Problem

The right-side Inspector's conversation transcript (`<AgentConversationBody>` →
`ConvoRow` in `src/inspector/AgentConversationBody.tsx`) renders every
non-USER / non-ASSISTANT / non-THINKING row as **two visually loud lines** that
collectively contain almost no information:

```
TOOL_OTHER     4:30:12 PM
tool

SUBAGENT_DISPATCH    4:26:57 PM
subagent
```

The first line is the kind badge + timestamp (correct, useful). The second
line is supposed to be the per-kind summary — but for a long tail of kinds,
`summarizeSpan()` (defined in `src/replay/flow/FlowNodeDom.tsx:38-77`)
returns the **bare type word** because the data is missing or the formatter
falls through:

| Kind                 | Current 2nd-line output when data sparse | Why |
|---|---|---|
| `tool_other`         | `tool`                          | `a.toolName \|\| 'tool'` and `toolName` is empty for many tool calls |
| `subagent_dispatch`  | `subagent`                      | `a.agentType \|\| 'subagent'` and `agentType` is empty (verified bug, see `replay-content-density` Issue 1) |
| `assistant_thinking` | `''` (empty) for thinking row in tool branch | thinking is handled by USER/ASSISTANT branch, so should never hit — but unclear |
| `bash`               | first line of command (OK)      | OK but no exit-code / no description |
| `file_edit/read/write` | last 2 path segments only     | loses workspace anchor; no diff hint, no byte count |
| `mcp_tool_call`      | `server/tool` (OK)              | OK but no args preview |
| `hook_fired`         | hook event name (OK)            | OK but no payload hint |

This is a strong content-density regression compared to the **left-column
main-agent strip**, which was just fixed for this exact problem in
`replay-content-density` (shipped 2026-05-07, commit `cbf4dd3`/`18b8189`).
That feature gave `<CurrentActionBlock>` a richer per-kind formatter
(`deriveLastAction.ts → summarize()`) with bash command clipping, file-path
left-ellipsis, prompt-stub fallback for empty `agentType`. The Inspector
transcript was never given the same treatment.

User verbatim:

> 右侧详细页应该展示详细信息 现在有很多缩略的
>
> 右侧 Inspector AgentConversationBody 每行只显示类型标签 (tool /
> subagent / thinking / file_edit / bash / file_read / file_edit /
> subagent_dispatch)，看不到具体命令、文件路径、参数或结果片段——和左
> 边 main-agent band 已经修过的 "terminal-style 具体动作" 形成强烈反差。
> 期望：每行展开显示具体动作（BASH 命令首行 / FILE_EDIT|READ 路径 /
> SUBAGENT_DISPATCH 子任务名/角色 / THINKING 首句），保留现有时间戳和
> 类型徽章；超长内容截断 + 可选 hover 看完整。USER 行（已高亮）保持不变。

The cost of not solving this: the Inspector — which `inspector-agent-conversation`
made resizable + identity-tagged + auto-scrolled at considerable spec /
review cost — still fails its core job. The user cannot read the agent's
actual activity from the panel; they must alt-tab to the terminal. Same
failure mode `replay-content-density` closed for the left column.

---

## User & Use Case

**Persona**: agent-viz dogfooder during a live Claude-Code session. Has just
clicked the main agent or a sub-agent card and is now looking at its
conversation transcript in the right column.

**Scenario**:
1. User clicks `dev` sub-agent card → Inspector opens with `MAIN/SUB AGENT`
   header + scrollback.
2. User scans the scrollback expecting to read the actual sequence of
   actions: `READ src/replay/store.ts` → `EDIT src/replay/store.ts` →
   `BASH bun run typecheck` → `SUBAGENT_DISPATCH dev "..."`.
3. Today they see a column of `TOOL_OTHER · tool` / `SUBAGENT_DISPATCH ·
   subagent` / `FILE_EDIT · store.ts` rows that are visually identical
   above the fold and convey nothing.
4. They alt-tab back to the terminal — the failure mode this whole panel
   exists to prevent.

USER rows already render their full text body (line 432-450 of
`AgentConversationBody.tsx`) and are already green-tinted by the recent
inspector-agent-conversation ship. **Out of scope: changing USER /
ASSISTANT / THINKING rendering in any way.**

---

## Proposed Behavior

Replace the per-row summary (currently a single call to `summarizeSpan(span)`
re-used from `FlowNodeDom.tsx`) with an **Inspector-specific row formatter**
that produces a one-line concrete preview per kind. The formatter lives in a
new selector module so the Inspector can evolve independently of the Flow
graph node summarizer (which has different size constraints — a 96-px-wide
SVG node, not a full-width row).

### Layout — unchanged chrome, richer body

Each row keeps its existing two-line shape:

```
[kind-icon] KINDLABEL              4:30:12 PM   · 132ms
<concrete one-line preview, mono where path/cmd, regular where prose>
```

- Line 1 (`convo-row-meta`): icon + KIND label + timestamp + duration —
  unchanged from today.
- Line 2 (`convo-row-summary`): **new richer per-kind preview** below.
- Truncation: `max 120 chars`, single line, `text-overflow: ellipsis`,
  `title={fullPreview}` so hover reveals the full string.
- Where the preview is path-like or command-like (BASH / FILE_* / GREP /
  GLOB), render in `--font-mono`. Where it's prose (THINKING preview,
  SUBAGENT_DISPATCH prompt fallback), render in regular sans.
- Optional 3rd-line `metaLine` (already in `FlowNodeDom.tsx:80-95`) is
  re-used: `exit 0 · 132ms` for bash, `replaceAll · 22ms` for file_edit,
  etc. Currently never rendered in Inspector — bring it in below the
  preview at `t-meta` (10/12 px gray).

### Per-kind preview rules

These are the canonical rules. Designer may tighten the wording but not the
data fields.

| Kind | Preview line content (line 2) | Mono? | Notes |
|---|---|---|---|
| `bash` | first non-empty line of `command`, leading `$` stripped, whitespace normalized; clip 120 | yes | If only `description` is set, fall back to `description`. |
| `file_read` | `filePath` (left-ellipsis at 100 chars from the right so file basename always visible); append `· offset N · limit M` if either is set | yes | Strip `cwd` prefix if it matches the session's cwd. |
| `file_edit` | `filePath` (left-ellipsis 100); append `· replaceAll` when true | yes | If `oldString` is short (<60 chars after collapse), append ` → "<old>"` for context. |
| `file_write` | `filePath` (left-ellipsis 100); append `· N bytes` if `bytesWritten` set | yes | |
| `grep` | `pattern` (clip 80) + ` in <path>` if path set | yes | |
| `glob` | `pattern` (clip 80) + ` in <path>` if path set | yes | |
| `mcp_tool_call` | `<server>.<tool>` then ` · args: <JSON.stringify(args).slice(0, 60)>` | yes | If `result` is set and `ok=false`, append ` · ERR`. |
| `skill_invoke` | `skillName` then ` · args: <JSON.stringify(args).slice(0, 60)>` | yes | |
| `web_fetch` | host + first path segment of `url`; append ` · ERR` if `ok=false` | yes | |
| `web_search` | full `query` clipped to 100 | regular | |
| `subagent_dispatch` | preferred order: `agentType` → first 80 chars of `prompt` (single-line, whitespace-collapsed) → `'(no agentType, no prompt)'`. **Never** the literal word `subagent`. | regular | If both `agentType` and `prompt` exist, render `<agentType>: <prompt-clip-60>`. |
| `subagent_return` | `ok` ? `'returned ok'` : `'returned failed'`; append ` · "<resultPreview-clip-80>"` if `resultPreview` set | regular | |
| `tool_other` | `toolName` then ` · <JSON.stringify(input).slice(0, 80)>`. If `toolName` empty, fall back to first key of `input` object (e.g. `command`, `pattern`) + first-value-clipped. **Never** the literal word `tool`. | yes | |
| `todo_update` | `<n> items: <first-item-content-clip-40> [, <second-item-content-clip-40>] [, +N more]` | regular | |
| `hook_fired` | `hookEvent` then ` · <JSON.stringify(payload).slice(0, 60)>` if payload non-trivial | yes | |
| `assistant_thinking` | NOTE — thinking rows are rendered by the USER/ASSISTANT branch (line 437-450), NOT the tool branch. The thinking branch already shows full text in `<pre>`. **No change.** Spec mentions only because user listed `thinking` in the brief. | — | If a future refactor moves thinking to the tool branch, fall back to first sentence (split on `. ` or first 100 chars) of `text`. |
| `unknown` | `rawType` + ` (unparsed)` ; append ` — <reason>` if reason is non-trivial | regular | |

### Truncation + hover policy

- **Hard cap**: 120 chars on line 2 after all formatting. Single line. Ellipsis
  via CSS `text-overflow: ellipsis; white-space: nowrap; overflow: hidden`.
- **Hover**: full untruncated preview in `title={fullPreview}` attribute
  (native browser tooltip — zero-cost, accessible, no portal). This is
  iter-1; richer hover (multi-line popover, arg JSON pretty-print) is a
  future drilldown spec, explicitly out of scope.
- **No inline expand-on-click in iter-1.** Click on a row continues to do
  whatever it does today (today: nothing — the row is non-interactive in
  the Inspector context).

### Deduplication of selector logic

- **Do NOT** modify `summarizeSpan()` in `src/replay/flow/FlowNodeDom.tsx` —
  the Flow graph nodes are 96 px wide and benefit from the brief
  formatting that breaks the Inspector. Keep two separate selectors.
- **Do** factor the Inspector formatter as a new pure function exported
  from `src/inspector/selectors/formatRowPreview.ts` (Designer/Dev: name
  is suggestive, you may relocate). Exporting it as a unit lets us test
  every kind branch in isolation (Vitest table test, one row per kind).
- The `metaLine` helper in `FlowNodeDom.tsx:80-95` is already a pure
  function and **may be re-used** in the Inspector unchanged. Import it.

---

## Acceptance Criteria

### Per-kind correctness (the bug-fix core)

1. AC1 — Given a `bash` span with `command = "bun run typecheck && bun test"`, the Inspector row's line 2 reads `bun run typecheck && bun test` (mono). `title` attribute equals the full command.
2. AC2 — Given a `bash` span with `command = ""` and `description = "type-check the build"`, line 2 reads `type-check the build`.
3. AC3 — Given a `file_edit` span with `filePath = "/Users/x/workspace/agent-viz/src/replay/store.ts"` and the session's `cwd` is `/Users/x/workspace/agent-viz`, line 2 reads `src/replay/store.ts` in mono. `title` shows the absolute path.
4. AC4 — Given a `file_read` span with `filePath` set + `offset = 100, limit = 50`, line 2 reads `<path> · offset 100 · limit 50`.
5. AC5 — Given a `subagent_dispatch` span with `agentType = ""` and `prompt = "Refactor the inspector row formatter to be per-kind."`, line 2 reads `Refactor the inspector row formatter to be per-kind.` (regular). The literal word `subagent` MUST NOT appear.
6. AC6 — Given a `subagent_dispatch` span with both `agentType = "dev"` and `prompt = "..."`, line 2 reads `dev: <prompt-clip-60>`.
7. AC7 — Given a `tool_other` span with `toolName = ""` and `input = {command: "ls -la"}`, line 2 reads `command: "ls -la"` (or equivalent — first input key + value, see Designer Q-DESIGN-2). The literal word `tool` MUST NOT appear.
8. AC8 — Given a `tool_other` span with `toolName = "WebSearch"` and `input = {query: "x"}`, line 2 reads `WebSearch · {"query":"x"}` (or equivalent — toolName + JSON args clip).
9. AC9 — Given a `mcp_tool_call`, `web_fetch`, `web_search`, `grep`, `glob`, `skill_invoke`, `hook_fired`, `todo_update` span with the data fields populated per `src/types/agent.ts`, line 2 conforms to the table above. (One Vitest case per kind, ≥10 cases total in `tests/inspectorRowPreview.test.ts`.)

### Layout and truncation

10. AC10 — Line 2 is a single line: `white-space: nowrap; overflow: hidden; text-overflow: ellipsis`. No row wraps to a second visual line in the body slot, regardless of preview length, at any Inspector width ∈ [320 px, 1100 px].
11. AC11 — Any preview longer than 120 characters is clipped to 120 + `…`. The full preview is reachable via the row's `title` attribute (verified by Playwright `await page.locator('.convo-row-tool').first().getAttribute('title')`).
12. AC12 — Path-like and command-like previews (BASH, FILE_*, GREP, GLOB, MCP, SKILL, FETCH, HOOK, TOOL_OTHER) render in `var(--font-mono)`. Prose previews (SEARCH query, SUBAGENT_DISPATCH prompt fallback, SUBAGENT_RETURN, TODO_UPDATE) render in the default sans family.
13. AC13 — When the span has a `metaLine` value (per `FlowNodeDom.metaLine`), it renders as a third visual line below the preview at `t-meta` styling (10/12 px, `--text-secondary`). When `metaLine` returns `null`, no third line renders.

### Regressions guarded

14. AC14 — USER, ASSISTANT, THINKING rows render UNCHANGED. Existing visual-regression baseline of the green-tinted USER row is preserved (compare against the `inspector-agent-conversation` baseline screenshot — pixel diff < 1 %).
15. AC15 — The empty-state variants from `replay-content-density` B3 (`loading` / `no-child` / `zero-turns` / `main-empty`) render UNCHANGED. The `dispatch-preview` row inside the `no-child` variant (line 398-406 of `AgentConversationBody.tsx`) uses the **new** formatter — so even the dispatch preview never renders the literal word `subagent`.
16. AC16 — Auto-scroll-to-bottom (`scrollToBottom` in `AgentConversationBody.tsx`), the pinned-only state machine, and the `↓ N new` jump pill all behave identically to today. No new IPC, no new store keys, no localStorage change.
17. AC17 — Real-Tauri-shell screenshot evidence on a session with ≥1 main agent + ≥3 sub-agents covering ≥6 distinct kinds in the transcript (BASH, FILE_EDIT, FILE_READ, SUBAGENT_DISPATCH, MCP_TOOL_CALL or TOOL_OTHER, GREP). Captured per `feedback_real_app_launch_qa` — Playwright with mocks is supplementary only.

---

## Out of Scope

- **Inline drilldown / row click → expand to full payload.** A future spec
  (`inspector-row-drilldown`) will add click-to-expand showing full
  `oldString`/`newString` for edits, full stdout/stderr for bash, full
  `args`/`result` JSON pretty-printed for MCP. iter-1 only ships the
  one-line preview + `title` hover.
- **Syntax highlighting** of bash commands or paths. May happen in a
  later design pass; not in iter-1 (Q-DESIGN-2).
- **Multi-line preview** for any kind. Single line + ellipsis only.
- **Changes to USER / ASSISTANT / THINKING row rendering.** Already correct.
- **Changes to `summarizeSpan()` in `FlowNodeDom.tsx`.** Flow graph nodes
  have different constraints; keeping two formatters is the right call
  per the Single Responsibility argument.
- **Changes to the row's click behavior.** Today rows are non-interactive
  in the Inspector; that stays.
- **Re-fetching `oldString` / `stdout` / `result` content from disk** if
  not already in the parsed `AgentAction` payload. We render only what
  the parser already gives us.

---

## Open Questions

### For Designer (visual treatment)

- **Q-DESIGN-1**: Mono vs. sans — should the per-kind preview line use a
  single typeface for consistency, or kind-aware (mono for paths/commands,
  sans for prose) per the table above? The kind-aware route reads "more
  IDE-like" but adds visual noise; consistent mono is closer to a true
  terminal. PM bias: kind-aware (the table above), but defer.
- **Q-DESIGN-2**: For `tool_other` with no `toolName`, do we render
  `command: "ls -la"` (first key: value), or fall back to a generic
  `<unknown tool>` and rely on hover for the input JSON? PM bias: first
  key:value (more useful in the dominant case), but the longest tail of
  arbitrary `input` shapes makes it risky.
- **Q-DESIGN-3**: When line 2 is truncated, do we show a subtle visual
  indicator (e.g. faded gradient on the right edge) to signal "hover for
  more", or is the trailing `…` enough? PM bias: just `…` in iter-1; add
  the gradient only if QA evidence shows users miss it.
- **Q-DESIGN-4**: Should `metaLine` (line 3) render always, or only when
  the user opts in (e.g. a "compact / detailed" toggle in the Inspector
  header)? iter-1 default = always render when non-null; toggle is
  out of scope.

### For Dev (selector composition)

- **Q-DEV-1**: Should the new formatter live at
  `src/inspector/selectors/formatRowPreview.ts` (Inspector-local) or
  `src/replay/selectors/formatRowPreview.ts` (replay-shared, since the
  selector is conceptually pure and not Inspector-specific)? PM bias:
  start in `src/inspector/selectors/` to keep the Inspector evolution
  un-coupled from `src/replay/`; promote later if a second consumer
  appears.
- **Q-DEV-2**: How aggressive should the JSON.stringify of `args` /
  `input` / `payload` be? `JSON.stringify(x)` on objects with circular
  refs throws; on objects with binary blobs blows up the line. Use a
  defensive `safeStringify` helper that catches throws and falls back
  to `<unrenderable>`. PM bias: yes, ship the helper.
- **Q-DEV-3**: The `cwd`-prefix-stripping for file paths needs the
  session's `cwd`. The Span already carries `sessionId` — Dev to confirm
  whether `cwd` is reachable from the existing store via `sessionMeta`
  lookup, or whether we need to thread it down through props from
  `AgentConversationBody`. PM bias: thread via props in iter-1
  (one-line change), avoid a store dependency in a pure formatter.

---

## Priority

**P0 v0.4.11 hotfix.** Closes the loop on the Inspector-side gap left open
by `replay-content-density` (which fixed only the left column). Without
this the v0.4.6 `inspector-agent-conversation` ship — resizable panel,
identity badge, auto-scroll, lazy-fetch — still fails its content
sniff-test. Effort is S (one new pure selector module, one render-line
swap in `AgentConversationBody.tsx → ConvoRow`, one Vitest table test,
one Playwright trace check).

---

## Source

User dogfood feedback 2026-05-07 (verbatim Chinese; explicit reference to
the `replay-content-density` fix on the left column as the symmetry the
Inspector should reach).
