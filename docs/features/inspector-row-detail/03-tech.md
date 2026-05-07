# inspector-row-detail — 03-tech (Implementation)

> Owner: Dev. Date: 2026-05-07.
> Spec: `00-spec.md` (17 ACs). Design: `02-design.md` (5 Q-DEV).
> All tests passing (vitest 724/724); typecheck clean; production build clean.

---

## Files Changed

| Path | Purpose |
|---|---|
| `src/inspector/selectors/formatRowPreview.ts` (NEW) | Pure per-kind row preview formatter for the Inspector tool branch (replaces `summarizeSpan` reuse). Exports `formatRowPreview(span, sessionCwd?) → RowPreview` and `safeStringify(v) → string`. |
| `src/inspector/AgentConversationBody.tsx` | `ConvoRow` tool branch swapped to `formatRowPreview`. Adds optional 3rd-line `metaLine`. New `sessionCwd?` prop threaded down (Q-DEV-CWD-PROP). USER / ASSISTANT / THINKING branch + EmptyState chrome unchanged. The `no-child` empty variant's `dispatch-preview` row also uses the new formatter (AC15). |
| `src/inspector/Inspector.tsx` | Adds `sessionCwdById?: Map<string, string>` prop; resolves the active selection's cwd and threads it to `AgentConversationBody`. |
| `src/App.tsx` | Builds the cwd map from `sessions` state and passes it to `<Inspector>`. |
| `src/inspector/inspector.css` | Q-DEV-LEGACY-CSS-CLEANUP: drops `white-space: pre-wrap; word-break: break-word` from the unscoped `.convo-row-summary` (it became dead under the new single-line policy). Adds `.convo-row-tool .convo-row-summary` (single-line + ellipsis), `[data-mono='true'/'false']` mono/sans variants, `.convo-row-summary-key` for `tool_other` `kv` rows, and `.convo-row-tool .convo-row-meta-line` for the optional 3rd line. |
| `tests/inspectorRowPreview.test.ts` (NEW) | 38 vitest cases covering all 17 kinds, AC1–AC9 explicit per-kind cases, `tool_other` priority list, circular-ref defense via `safeStringify`, cwd-strip & left-ellipsis path rendering, `VALUE_CAP` defensive cap. |

## Key Decisions

- **Q-DEV-FORMATTER-LOCATION** → `src/inspector/selectors/formatRowPreview.ts` (Inspector-local). Designer agreed with PM bias. Keeps the Inspector evolution decoupled from `src/replay/`'s 96-px-wide flow node summarizer (`summarizeSpan` in `src/replay/flow/FlowNodeDom.tsx`). Two formatters by design — different size budgets, different optimum.
- **Q-DEV-SAFE-STRINGIFY** → shipped. `safeStringify(value)` catches throws (circular refs, BigInt) and returns `<unrenderable>` via a `WeakSet`-backed replacer. Used by `mcp_tool_call`, `skill_invoke`, `tool_other` (with toolName), `tool_other` last-resort fallback, `hook_fired`. Verified in test "safe-stringifies circular input".
- **Q-DEV-CWD-PROP** → threaded as a prop from App → Inspector → AgentConversationBody → formatRowPreview. Formatter stays pure; no store access. App builds a `Map<sessionId, cwd>` from its `sessions` state once per render (cheap; the list is short and stable across renders barring session-list refresh).
- **Q-DEV-LEGACY-CSS-CLEANUP** → applied. The unscoped `.convo-row-summary` rule no longer carries `pre-wrap`/`break-word`; those would have fought the new `.convo-row-tool .convo-row-summary { white-space: nowrap; overflow: hidden; text-overflow: ellipsis }` rule by virtue of cascade order. Cleaner cascade, no dead declarations.
- **Q-DEV-VALUE-CAP** → adopted Designer's recommendation of **200** chars (raised from spec's 120). Exported as `VALUE_CAP` constant for tests; the spec's AC11 "120 characters" wording is the only ACs/design discrepancy — flagged for Reviewer alignment. Rationale per Designer §Truncation: at a 1100 px wide Inspector, 120 chars renders ~860 px — leaves usable real estate that 200 chars fills without crowding. CSS `text-overflow: ellipsis` still trims at the actual visible column width regardless.
- **Tool-branch single-line policy** is enforced by CSS scoped to `.convo-row-tool` (Designer §4) — USER/ASSISTANT/THINKING rows continue to use the unscoped `.convo-row-text` `<pre>` rendering byte-identical (AC14 regression guard).
- **`tool_other` priority key list** (Q-DESIGN-2) lives in `TOOL_OTHER_PRIORITY_KEYS` constant: `command, pattern, query, path, filePath, file_path, url, prompt, description, name, text, content`. First non-empty scalar wins; falls back to first-key-with-non-empty-scalar; last resort `JSON.stringify` of the input object. **Never** the literal word `tool` (AC7).
- **`subagent_dispatch` ordering** (AC5/AC6): `agentType + prompt` → `<agentType>: <prompt-clip-60>`; only `prompt` → prompt clipped to `VALUE_CAP`; only `agentType` → bare agentType; neither → `(no agentType, no prompt)`. **Never** the literal word `subagent`.
- **Path rendering**: when `sessionCwd` matches the file path's prefix (with `/` boundary), strip and render workspace-relative; left-ellipsis at 100 chars from the right keeps the file basename always visible at the right edge — easier to scan than right-ellipsis (which loses the filename, the most identifying segment).
- **`metaLine` reuse**: imports the existing pure helper from `src/replay/flow/FlowNodeDom` unchanged. Renders a 3rd line only when non-null (e.g., `replaceAll · 84ms`, `exit 0 · 612ms`); zero DOM otherwise.

## Public API / Component Surface

```ts
// src/inspector/selectors/formatRowPreview.ts
export const VALUE_CAP = 200;
export type RowPreviewKind = 'path' | 'cmd' | 'prose' | 'kv';
export interface RowPreview {
  kind: RowPreviewKind;
  text: string;          // visible, capped at VALUE_CAP
  fullText: string;      // for `title=` hover
  keyPrefix?: string;    // only when kind === 'kv'
}
export function formatRowPreview(span: Span, sessionCwd?: string): RowPreview;
export function safeStringify(value: unknown): string;
```

```ts
// src/inspector/AgentConversationBody.tsx
interface Props {
  sessionId: string;
  agentId: string;
  chromeless?: boolean;
  sessionCwd?: string; // NEW (Q-DEV-CWD-PROP)
}
```

```ts
// src/inspector/Inspector.tsx
interface InspectorProps {
  mode: CenterMode;
  onNavigateChild?: (childSessionId: string, label: string) => void;
  sessionCwdById?: Map<string, string>; // NEW
}
```

DOM contract (for QA / Playwright):
- `.convo-row-tool .convo-row-summary[data-mono='true' | 'false']` — line 2 wrapper; carries `title="<full preview>"`.
- `.convo-row-tool .convo-row-summary[data-tool-kind='path' | 'cmd' | 'prose' | 'kv']` — kind hint, test-targetable.
- `.convo-row-tool .convo-row-summary-key` — `<span>` prefix for `kv` rows (`tool_other` empty-toolName branch).
- `.convo-row-tool .convo-row-meta-line[data-testid='convo-row-meta-line']` — line 3 (optional, only when `metaLine(span) !== null`).

## Tests

- **`tests/inspectorRowPreview.test.ts`** (NEW, 38 cases):
  - bash: AC1, AC2, leading-`$` strip + multi-line first-non-empty, empty-marker.
  - file_*: AC3 (cwd strip), `replaceAll`, AC4 (offset/limit), `bytesWritten`, outside-workspace absolute, long path left-ellipsis, `(no path)` marker.
  - subagent_dispatch: AC5 (no "subagent"), AC6 (`type: prompt`), multi-paragraph collapse, `(no agentType, no prompt)`.
  - tool_other: AC7 (`kv`, no "tool"), AC8 (`toolName · json`), priority list (`pattern` over later keys), object-value skip → JSON fallback, empty-input marker, **circular-ref `safeStringify` returns `<unrenderable>`**.
  - other kinds (AC9): grep+path, glob, mcp args / no args / `· ERR`, skill_invoke, web_fetch host+segment + malformed, web_search, subagent_return ok+failed, todo_update with N items + zero items, hook_fired, unknown, defensive user_message branch.
  - VALUE_CAP cap test: `text` length === `VALUE_CAP + 1` (cap + ellipsis), `fullText` un-capped.
- **Existing AgentConversationBody / Inspector / agentSelection / hotpatch / SidebarTabs tests**: all pre-existing 686 tests still green.

```
Test Files  101 passed (101)
     Tests  724 passed (724)
```

## Known Limitations

- **Hover tooltip is OS-native `title`**. Per Designer §I1, this is iter-1 intent — zero JS, accessible, OS-respecting. Multi-line popover with pretty-printed JSON arg/result is the explicit out-of-scope iter-2 (`inspector-row-drilldown`).
- **No syntax highlighting** of bash commands or paths. Out of scope per Designer Q-DESIGN-3 deferred.
- **`tool_other` `kv` rendering quotes string values** (`"ls -la"`) for shell-like readability. Numbers / booleans render bare. Designer §0 implicit; if Reviewer prefers no quotes, change in `kv()` helper.
- **Spec/Design AC11 wording divergence**: AC11 says 120-char cap; we shipped 200 (Designer §Truncation accepted). Logged for Reviewer alignment — purely a doc edit, not a code change.
- **`sessionCwdById` in App rebuilds on every render** (no `useMemo`). Cheap (sessions list is bounded ≤ a few hundred entries) but a future micro-opt could memoize.

## Follow-ups

- **iter-2 drilldown** (`inspector-row-drilldown` spec, future): click a row → expand to full payload (full bash stdout, full edit `oldString`/`newString`, MCP args/result JSON pretty-printed).
- **Designer §8 nice-to-have**: extend `DESIGN-SYSTEM.md §Terminal-style action line` to include `tool_other` and `unknown` rows so the third adopter doesn't re-derive.
- **Memoize `sessionCwdById`** if profiler ever flags the App render (currently no signal).
- **Reviewer alignment**: AC11 wording 120 → 200 char cap, or revert code to 120. Either is shippable.
