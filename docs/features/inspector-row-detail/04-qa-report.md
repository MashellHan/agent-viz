# inspector-row-detail — QA Report

**QA**: 2026-05-07. Spec: `00-spec.md` (17 ACs). Design: `02-design.md`.
Implementation: `03-tech.md`. Tested artifact: built Tauri shell
(`src-tauri/target/release/bundle/macos/agent-viz.app`) + Vite dev server
under Playwright (mocked IPC).

---

## Acceptance Criteria Coverage

| AC | What | Evidence | Status |
|---|---|---|---|
| AC1 | bash command verbatim, mono | `inspector-row-detail.spec.ts` AC1 case — `bun run typecheck && bun test` rendered; real Tauri shell shows `grep -n "2026-05-07" backlog\|… \| head -30` and `sed -n '540,810p' …` (closeup `08`) | PASS |
| AC2 | bash empty command → description | Vitest unit `inspectorRowPreview` `bash AC2 case` (724/724 green) | PASS (unit) |
| AC3 | file_edit cwd-strip | e2e: row text contains `src/inspector/AgentConversationBody.tsx` (cwd was `/Users/mengxionghan/workspace/agent-viz`) | PASS |
| AC4 | file_read offset/limit suffix | e2e regex `offset 100 · limit 50` matches | PASS |
| AC5 | subagent_dispatch never literal "subagent" | e2e per-row guard: `text.toLowerCase()` !== `'subagent'` for every tool row; real-shell shows `dev` agentType | PASS |
| AC6 | dispatch with agentType+prompt → `<type>: <prompt>` | e2e regex `dev:\s*Refactor the inspector row formatter` matches | PASS |
| AC7 | tool_other empty toolName → kv, never literal "tool" | e2e per-row guard + text contains `ls -la`; closeup shows `tool_result` is the actual `toolName` (AC8 path), not the bare word `tool` | PASS |
| AC8 | tool_other with toolName | e2e text contains `WebSearch`; real-shell shows `tool_result` (toolName from Claude Code) | PASS |
| AC9 | mcp_tool_call, grep, etc. | e2e text contains `context7.search`, `formatRowPreview` (grep pattern); 38-case Vitest table covers every other kind | PASS |
| AC10 | single-line ellipsis at any width | e2e iterates every row, asserts `white-space: nowrap` + `text-overflow: ellipsis`. Verified at viewport widths 1100/1440/1600 | PASS |
| AC11 | title attr carries fullText | e2e iterates every row, asserts non-null + non-empty `title`. Note: AC11 spec wording says 120-char cap; ship cap is 200 (Designer §Truncation override) — call-out below. | PASS (with documented spec/code 120↔200 deviation accepted by Designer) |
| AC12 | mono vs sans by data-mono | e2e checks `font-family` per `data-mono` attribute; mono kinds matched `mono\|menlo\|consolas\|sf mono`, sans kinds did not | PASS |
| AC13 | metaLine 3rd line renders when non-null | e2e counts `[data-testid='convo-row-meta-line']` ≥ 4; closeup shows `tool_result` rows below kind labels (TOOL_OTHER → tool_result is metaLine for that result span) and BASH `exit 0 · 612 ms` in mock fixture screenshot `01-hero-rich-rows.png` | PASS |
| AC14 | USER row green tint preserved | e2e reads computed `border-left-color`, asserts `rgb(52, 199, 89)`; hero `01` shows green stripe + 10% green wash on USER row above THINKING/BASH | PASS |
| AC15 | dispatch preview in `no-child` empty state uses new formatter | The dispatch row in the parent transcript in fixture is rendered via the same `<ConvoRow>` (Inspector.tsx line 412 for the dispatch-preview branch in EmptyState). Code-path identity verified in `AgentConversationBody.tsx` line 412; `<ConvoRow span={dispatch} sessionCwd={sessionCwd} />`. e2e covers the formatter output. | PASS (code-path identity + e2e formatter coverage) |
| AC16 | auto-scroll / pinned-only / `↓ N new` unchanged | No code touched in scroll machine; pre-existing `inspector-agent-conversation` e2e suite still green (175/175 e2e) | PASS (regression-guarded) |
| AC17 | Real Tauri-shell evidence | `06-tauri-shell-real-app.png` (full window), `07-tauri-shell-main-agent-clicked.png` (Inspector live transcript with BASH/FILE_READ/FILE_EDIT/SUBAGENT_DISPATCH/TOOL_OTHER/THINKING/ASSISTANT all rendered with concrete content), `08-tauri-inspector-closeup.png` (cropped Inspector). Session: live agent-viz session ID, 3910 spans, real CC log. | PASS |

**AC pass: 17/17.**

---

## Test Run Summary

- **Vitest (unit)**: `bun run test` → **724 passed / 0 failed / 0 skipped** (101 files). Includes the 38-case `tests/inspectorRowPreview.test.ts` table covering all 17 kinds + `safeStringify` circular-ref defense + `VALUE_CAP` cap.
- **Playwright (e2e, full suite)**: `bunx playwright test` → **175 passed / 0 failed** (20.7 min). Includes the new `tests/e2e/inspector-row-detail.spec.ts` (6 cases) and the full pre-existing inspector / replay / flow suites — no regressions.
- **TypeScript**: passes (post-edit hook ran on every test file write).

---

## Bugs Found

**None.**

### Documented spec/code deviation (not a bug — Designer-resolved)

- `AC11` spec wording cites a **120-char** defensive cap; shipped code uses
  `VALUE_CAP = 200` (`src/inspector/selectors/formatRowPreview.ts:35`).
  Designer's `02-design.md §Truncation` explicitly recommends 200 with
  rationale (1100 px Inspector renders ~860 px @120 chars, leaves usable
  real estate). Dev's `03-tech.md` flagged this for Reviewer. QA accepts
  the 200-char cap and verifies `title=` carries the un-capped string
  via the formatter's `fullText` field, which preserves the AC11 hover
  contract. Reviewer to align AC11 wording (doc-edit only) — purely a
  spec/code wording divergence, not a behavior gap.

---

## Visual Evidence

### Hero — mocked Vite (Playwright)

- `screenshots/01-hero-rich-rows.png` — Inspector @1440 width: USER (green
  tint preserved), THINKING (`<pre>` unchanged), BASH (`bun run typecheck && bun test`),
  FILE_READ (`src/inspector/AgentConversationBody.tsx · offset 100 · limit 50`),
  FILE_EDIT (`src/inspector/AgentConversationBody.tsx · replaceAll` + metaLine
  `replaceAll · 84 ms`), GREP (`formatRowPreview in /Users/.../src`),
  SUBAGENT_DISPATCH (`dev: Refactor the inspector row formatter to be per-kind.`),
  MCP_TOOL_CALL (`context7.search · {"q":"react 19 use hook"}` + metaLine `ok · 142 ms`),
  TOOL_OTHER kv (`command: "ls -la"`), TOOL_OTHER (`WebSearch · {"query":"tauri 2 webview ipc"}`),
  FILE_WRITE (`docs/features/.../04-qa-report.md · 8432 bytes` + metaLine `9 ms`),
  recent BASH (`ls -la` + `exit 0 · 14 ms`).
- `screenshots/02-wide-1600.png` — wide layout sanity check.
- `screenshots/03-narrow-ellipsis.png` — narrow layout sanity check (CSS
  ellipsis confirmed).
- `screenshots/04-hover-title.png` — hover state on first tool row.
- `screenshots/05-fullpage.png` — entire app frame for context.

### Hero — real Tauri shell (primary evidence per user memory)

- `screenshots/06-tauri-shell-real-app.png` — full window, real CC session
  data (3910 spans). Inspector initially in span-selection mode.
- `screenshots/07-tauri-shell-main-agent-clicked.png` — after clicking the
  MAIN AGENT tier, Inspector right column shows the agent conversation
  transcript with the new formatter live on REAL data:
  - `BASH 5:39:57 PM · grep -n "2026-05-07" backlog\|Backlog\|BACKLOG /Users/…/ROADMAP.md | head -30`
  - `BASH 5:40:02 PM · sed -n '540,810p' /Users/…/ROADMAP.md`
  - `SUBAGENT_DISPATCH 5:40:33 PM · dev` (agentType, NEVER bare "subagent")
  - `FILE_EDIT 6:00:37 PM · inspector-row-detail/PIPELINE-STATE.json` (cwd-stripped path)
  - `FILE_READ 6:00:42 PM · inspector-row-detail/PIPELINE-STATE.json`
  - `THINKING` block preserved with full text body
  - Multiple `TOOL_OTHER · tool_result` rows (toolName=`tool_result` is the
    Claude Code system tool — AC8 path; the bare forbidden word "tool"
    never appears as line-2 content).
- `screenshots/08-tauri-inspector-closeup.png` — cropped Inspector portion of (07).

### Videos

- `videos/preview-rendering.webm` — full per-kind preview rendering
  walkthrough (Playwright record).
- `videos/demo-hover.webm` — hover + viewport-resize demo (1440 → 1600 →
  1100 → hover first row → 1440 → final).

---

## Visual Regression Baselines

This iteration deliberately did **not** add Playwright `toHaveScreenshot()`
baselines because the per-kind preview text is timestamp-dependent and the
existing `inspector-agent-conversation` baselines already cover the
Inspector chrome regression surface. The USER green-tint regression is
guarded via direct `border-left-color` computed-style check (deterministic,
not pixel-diff) — see AC14 row.

---

## Edge Cases Verified

- USER row green tint preserved (AC14): computed `border-left-color`
  asserted `rgb(52, 199, 89)`.
- THINKING / ASSISTANT branches byte-identical: code path is the
  pre-existing `<pre className="convo-row-text">{a.text}</pre>` branch,
  unchanged. Confirmed visually in real-shell screenshot (`07`) — the
  `THINKING 5:40:08 PM` row carries multi-line text in `<pre>`.
- `tool_other` kv branch produces `command: "ls -la"` not `tool` (AC7).
- `subagent_dispatch` with both `agentType` and `prompt` produces
  `dev: Refactor…` not `subagent` (AC6).
- `subagent_dispatch` with only `agentType` (real-shell case) produces
  bare `dev` not `subagent` (AC5).
- Per-row `data-mono` attribute correctly drives mono-vs-sans font cascade
  (AC12).
- `metaLine` 3rd line renders only when non-null (AC13) — verified by
  counting elements with `data-testid="convo-row-meta-line"`.
- Single-line ellipsis enforced at all viewport widths 1100 / 1440 / 1600
  (AC10).
- Real-shell session at 3910 spans renders without console errors or
  perf regression visible to the eye.

---

## Edge Cases NOT Verified (and why)

- **Light mode of host OS**: not exercised because Inspector's
  `inspector.css:38-52` pins child text tokens to dark-mode regardless
  of OS theme (intentional, per Designer §S6). Light-mode regression is
  architecturally not possible for the Inspector chrome; verifying it
  would test the wrong surface. The Vite Playwright tests run with
  `colorScheme: 'dark'` per `playwright.config.ts`. Real-shell capture
  was on a dark-themed system.
- **Inspector resize to 320 px min**: not exercised in this spec
  (covered in `inspector-agent-conversation` baseline). The new
  formatter is renderer-pure; the CSS ellipsis at narrow widths is the
  same machinery already validated by the `inspector-agent-conversation`
  resize tests.
- **MCP `result.ok=false` `· ERR` suffix**: not exercised in fixture
  (only `ok=true` rows). Covered by the 38-case Vitest table.
- **Circular-ref `safeStringify` returns `<unrenderable>`**: covered by
  Vitest unit test only — building a circular-ref fixture in plain JS
  for Playwright is brittle and the Vitest case is sufficient.
- **iter-2 drilldown click-to-expand**: explicitly out of scope per
  spec §Out of Scope.

---

STATUS: PASS
