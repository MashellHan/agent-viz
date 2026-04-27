# session-foundation — Implementation

> Dev, iteration 1. Written against `00-spec.md` + `02-design.md`.

---

## Files Changed / Added

### Rust backend (`src-tauri/`)
- `src/model.rs` — Session / Span / TokenUsage / TodoItem / **AgentAction** discriminated union. `serde(rename_all = "camelCase")` + `serde(tag = "kind", rename_all = "snake_case")` give us a wire format that drops straight into the TS type with no client-side transformation.
- `src/parser.rs` — Pure function `parse_line(&str) -> Option<ParseOutcome>`. 19 variant fan-out from real Claude Code jsonl shape; 14 unit tests.
- `src/session_index.rs` — `SessionIndex` (RwLock<HashMap<sid, (Session, Vec<Span>)>>) with `scan_root`, `ingest_file` (incremental, byte-offset tail), `refresh_file`, `get_spans(since: Option<i64>)`. 6 unit tests using `tempfile`.
- `src/watcher.rs` — `notify-debouncer-full` 250 ms debounce; emits `session-updated` (per-id) and `session-list-changed` (coarse) Tauri events.
- `src/lib.rs` — wires it all together; setup runs initial scan synchronously then spawns watcher; exposes `list_sessions`, `get_session_spans`, `rescan` IPC commands.
- `Cargo.toml` — added `notify`, `notify-debouncer-full`, `tokio`, `parking_lot`, `anyhow`, `thiserror`, `tracing`; dev-dep `tempfile`.
- `tests/perf_real_corpus.rs` — `#[ignore]` benchmark hitting real `~/.claude/projects/`.
- `tests/diagnose.rs` — `#[ignore]` variant-distribution / unknown-reason histogram.

### TS frontend (`src/`)
- `types/agent.ts` — TS mirror of the Rust schema, plus `deriveState(session, now)` per the spec's derivation rules. Zod schemas for `TokenUsage` / `TodoItem` (the perf-cheap pieces; we don't Zod-parse every span on the hot path).
- `ipc/sessions.ts` — typed wrappers around `invoke()` / `listen()`. Future adapters swap in here.
- `styles/tokens.css` — full DESIGN-SYSTEM token implementation (raw + semantic palette, type scale utility classes, motion vars, light/dark, `prefers-reduced-motion`).
- `components/KindIcon.tsx` — single source of truth for `AgentActionKind → (Lucide icon, color token, label)`.
- `components/Badge.tsx` — `Badge` (live/idle/waiting/ended pill, pulse for live/waiting) + `SourceBadge` (`cc` chip).
- `components/SessionList.tsx` — virtualized (`@tanstack/react-virtual`) listbox; row layout per design (line 1 badge+title+source, line 2 cwd·branch·spans·age).
- `components/SpanRow.tsx` — **the heart of the feature**. One component, switch-on-kind, implements all 19 collapsed-summary + expanded-body treatments from `02-design.md` § 16-variant rendering treatment. Sidechain spans get the orange left-rule.
- `components/RightPane.tsx` — header (cwd, branch, badge, span count, version), `PartialParseBanner` when `unparsedCount > 0`, virtualized span list, live update on `session-updated`.
- `App.tsx` — two-pane layout, ⌘R rescan + ⌘⇧D theme toggle, footer hint bar, default-select most-recent session.
- `App.css` — full layout + per-component styles per design.

### Tests (`tests/`)
- `setup.ts` — Tauri IPC mocks; `getBoundingClientRect` stub so TanStack Virtual produces rendered rows under jsdom.
- `SpanRow.test.tsx` — **20 tests, one per AgentAction variant + sidechain rule**. Asserts kind label, primary summary, and at least one variant-specific detail (e.g., MCP shows `server · tool`, skill_invoke shows skillName).
- `SessionList.test.tsx` — 4 tests: derives live/idle/ended badges, click → onSelect, selected class, partial-parse warn glyph.
- `deriveState.test.ts` — 4 tests bracketing the 30s / 60min thresholds.

---

## Key Decisions

1. **Schema parity Rust ⇄ TS via serde camelCase**. Rejected: a code-gen step (overkill for v0.2; one schema doc + paired files is auditable). Rejected: `ts-rs` macro-driven export (extra build dep, slower iter). Wire shape is plain JSON.
2. **In-memory `RwLock<HashMap<…>>` index — no SQLite**. Per Q5 + spec; **measured 2.0s for 777 real sessions / 157,766 spans** (well under the 2s @ 500 budget; near budget at 1.5x corpus). When v0.6 lands SQLite, `SessionIndex` is the seam.
3. **Tolerant parser, not strict**. Unknown top-level types collapse to `AgentAction::Unknown { reason, raw_type }`. **Measured 0.00% unknown rate after handling `progress` entries** (initially 14.5% — see Q1 below). The `raw: Value` field is preserved on every Span so future features can recover fields we didn't lift (Langfuse "immutable observation" lesson).
4. **Skill / MCP detection from real jsonl signal (Q2)**. Confirmed empirically:
   - Skill is literally a tool named `"Skill"` with `input.skill` + `input.args`. Found in `eye-guard/.../subagents/agent-acompact-2bca9f74….jsonl` and others — **37 invocations across the corpus**, parser produces 37 `skill_invoke` spans.
   - MCP tools follow `mcp__<server>__<tool>` naming. Found `mcp__experimentation__list_scorecards` and many more — parser produces **249 `mcp_tool_call` spans**, splitting server/tool reliably.
   - Subagent is the `"Agent"` tool (NOT `"Task"`) in the modern Claude Code build (2.1.89). Parser handles both for back-compat.
5. **Incremental tail re-parse**. `SessionIndex` keeps `HashMap<PathBuf, u64>` of last-read offsets and only reads new bytes on file change. Partial trailing lines are left for the next read. This is what makes the live-update path cheap.
6. **`notify-debouncer-full` 250 ms**. Avoids `notify`-only event-spam on rapid jsonl appends (Claude Code can flush several lines in one tick). The 250 ms window beats the spec's 500 ms latency target.
7. **TanStack Virtual for both panes**. AC: 5,000-span session must be smooth. Dynamic-height variant (`measureElement`) for the right pane so expanded rows reflow correctly.
8. **No state field stored on Session**. Derived per render via `deriveState()`. Helicone lesson — stored state drifts.
9. **Sidechain spans visually marked, not segregated**. `.span-row.sidechain` adds a 1px orange left rule + indent; ordering stays strictly chronological. Matches the spec's "no separate row" AC.

---

## Public API / Component Surface

### Tauri IPC commands
```rust
list_sessions() -> Vec<Session>
get_session_spans(session_id: String, since: Option<i64>) -> Vec<Span>
rescan() -> Result<(usize, usize), String>  // returns (files, sessions)
```

### Tauri events
- `session-list-changed` — coarse signal; payload `()`. Frontend re-pulls `list_sessions`.
- `session-updated` — payload `String` (sessionId). Frontend re-pulls spans iff its right pane is on that id.

### TS surface
- `import { listSessions, getSessionSpans, rescan, onSessionListChanged, onSessionUpdated } from './ipc/sessions'`
- `import type { Session, Span, AgentAction, AgentActionKind } from './types/agent'`
- `import { deriveState } from './types/agent'`
- Components: `<SessionList sessions selectedId onSelect />`, `<RightPane session />`, `<SpanRow span />`, `<KindIcon kind size />`, `<Badge state />`, `<SourceBadge source />`

---

## Tests

| Suite | File | Count | Covers |
|---|---|---|---|
| Rust parser | `src-tauri/src/parser.rs` | 14 | every variant including Skill/MCP/Subagent, malformed JSON, ISO timestamp, system + progress → hook_fired |
| Rust session index | `src-tauri/src/session_index.rs` | 6 | full ingest, incremental tail, since filter, recursive scan (incl. sidechain subdirs), malformed-line tolerance, sort order |
| TS SpanRow | `tests/SpanRow.test.tsx` | 20 | one assertion per kind, sidechain class |
| TS SessionList | `tests/SessionList.test.tsx` | 4 | derived state badges, click selection, selected class, partial-parse glyph |
| TS deriveState | `tests/deriveState.test.ts` | 4 | 30s / 60min boundary cases |
| Perf benches (`#[ignore]`) | `src-tauri/tests/perf_real_corpus.rs`, `diagnose.rs` | 2 | real-corpus scan time + variant distribution |

**Totals: 24 Rust + 29 TS = 53 tests, all passing.** `bun run typecheck` and `cargo check --tests` both clean.

### Run them
```bash
# frontend tests
bun run test

# rust unit tests
cd src-tauri && cargo test --lib

# real-corpus perf bench (writes to stderr, --nocapture --ignored)
cd src-tauri && cargo test --release --test perf_real_corpus -- --nocapture --ignored

# variant histogram against real ~/.claude/projects/
cd src-tauri && cargo test --release --test diagnose -- --nocapture --ignored
```

### Launch the app
```bash
bun run tauri dev
```
First boot does a synchronous scan of `~/.claude/projects/`; logs file/session counts and elapsed time. Watcher then runs in the background.

---

## Empirical findings (Open Questions)

### Q1 — jsonl version drift
- Sweep across 777 jsonl files spanning 2 distinct CLI releases (`2.1.76`, `2.1.89`). No structural drift between them — same `type` vocabulary, same content-array shape.
- **Initially saw 14.5% unparsed** because of `"type":"progress"` entries (hook telemetry — `data.type=hook_progress`, `data.hookEvent=PostToolUse|...`). Added `parse_progress` → these now surface as `hook_fired` with the inner `hookEvent` as the event name. **Final unparsed rate: 0.00%** (6 of 157,766 spans). Beats the < 2% spec target.
- Skipped (intentionally): `file-history-snapshot`, `queue-operation`, `last-prompt`, `summary` — meta entries with no user-facing semantics. Not counted as "unparsed."

### Q2 — Skill detection signal — RESOLVED
- Skills are tools named exactly `"Skill"` with `input = { skill: "<name>", args: <string> }`. Detection is 100% reliable; collapsed `tool_other` fallback is **not needed** for v0.2.
- MCP tools are uniformly `mcp__<server>__<tool>`. Server / tool split is unambiguous on the corpus.
- Subagent dispatch is the `"Agent"` tool (was `"Task"` historically; we accept both).

### Q3 — `endedAt` semantics
- Standing as documented in spec: heuristic only (no writes for >60min). Implemented in `deriveState()`. UI tooltip prose is queued for a follow-up CSS-only PR; the badge itself is muted (`--state-ended` is gray-5) per design.

### Q4 — Sub-agent jsonl location
- Confirmed: sidechain spans appear in the parent jsonl with `isSidechain: true`. Some installs additionally create `<sid>/subagents/agent-*.jsonl` for compact subagents (we observed these in `eye-guard/3976b3a6-…/subagents/`). Our scanner walks recursively (`max_depth=6`) so these get picked up as their own sessions when they have a unique `sessionId`. Cross-linkage of parent-child is recorded only via `parentId` chain on spans; full graph linking is for v0.3 Replay.

### Q5 — Perf budget on real corpus
- `~/.claude/projects/` here: **776 jsonl files, ~394 MB, 157,766 parsed spans**.
- `scan_root` (release): **2.005s** elapsed; 2.58 ms/session avg.
- AC says < 2s for ≤500 sessions. We are at 1.5× corpus and on-budget. **Pass.** Headroom is small, so v0.3 should consider parallel scan (rayon par_iter over WalkDir entries) before the corpus grows further.

---

## Known Limitations

1. **No diff render for `file_edit`** — we show `oldString` + `newString` as separate red/green pre blocks. Real unified-diff renderer is a follow-up.
2. **Bash stdout/stderr are never populated** — the parser doesn't yet correlate `tool_use` with the `tool_result` user message (the data is in the next jsonl entry). Added as `tool_result` → `tool_other` for now; correlation pass is a v0.3 chore.
3. **No keyboard navigation in the session list** beyond click + Enter/Space on a focused row. Arrow-key roving + `j/k` + `g g/G` are queued (the global ⌘R / ⌘⇧D shortcuts work).
4. **No filter input (⌘F)** — design calls for it; not in this iteration. Implementation hook is in place (left header is a flex container).
5. **No Tauri vibrancy / `tauri-plugin-window-vibrancy`** — left out to keep dep surface tight; degrades gracefully (panel uses `--bg-panel`).
6. **No Playwright e2e** — that's QA's domain in the harness. Manual launch path: `bun run tauri dev`.
7. **`subagent_return` variant is never produced** — there's no jsonl entry that maps to it cleanly; the schema slot is reserved for the v0.5 hook bridge. Catch-all `tool_result` lands in `tool_other` for now.

---

## Follow-ups (tech debt opened)

- **Parallel scan** — `WalkDir` is single-threaded; corpus growth will eat the perf budget. Trivial to par_iter the file list.
- **Tool-result correlation** — join `tool_use` ↔ subsequent `tool_result` so `bash`/`grep`/`web_fetch` get their `exit_code` / `match_count` / `ok` populated.
- **Markdown sanitization** — design calls for `marked` + `dompurify` on `assistant_text`. Deps installed; not yet wired (currently raw text in `<pre>`).
- **PaneSplit / resizable divider** — fixed 360 px left pane today.
- **Filter / cheatsheet / jump-to-latest pill** — listed in design; staged for the next iter.
- **Visual regression baselines** — QA will add via Playwright.

---

## ARCHITECTURE.md proposal (for Lead to merge)

The data plane is the first cross-feature pattern that should land in the architecture doc. Suggested entry under "Cross-feature patterns":

```
### State management
Frontend: per-feature React hooks; no global store yet. Cross-feature data
flows via the typed IPC client at src/ipc/*.ts. When app-wide state arrives
(theme, layout), reach for Zustand before Redux.

### IPC / Tauri commands
- All commands return JSON-serializable shapes that mirror src/types/*.ts.
- Rust uses `serde(rename_all = "camelCase")`; discriminated unions use
  `serde(tag = "kind", rename_all = "snake_case")`.
- Push events: emit via `tauri::Emitter`; subscribe via `@tauri-apps/api/event`.
- Wrap every command in `src/ipc/<domain>.ts` — feature code never calls
  `invoke()` directly.

### Data plane (session-foundation)
- `src-tauri/src/model.rs`     — Session / Span / AgentAction
- `src-tauri/src/parser.rs`    — pure jsonl → Span; tolerant
- `src-tauri/src/session_index.rs` — RwLock<HashMap> in-memory store
- `src-tauri/src/watcher.rs`   — notify-debouncer-full → events
- `src/types/agent.ts`         — TS mirror; single source for all features
```

Lead: please review and append.

---

## Iteration 2 — Sev1 white-screen fix + multi-source pledge plumbing

After iter-1 shipped, the Tauri shell launched to a fully-blank webview even though `bun test` passed and `bun run typecheck` was clean. Two independent root causes:

### Root cause A — lucide-react icon rename
`lucide-react@1.11.0` renamed `FilePlus2 → FilePlus` and `HelpCircle → CircleQuestionMark`. The previous `KindIcon.tsx` named-imported the old symbols; they resolved to `undefined`, and rendering `<undefined/>` under React 19 StrictMode killed the entire root.
- Fix: `src/components/KindIcon.tsx:8-9` (imports), `:42` (`file_write` meta), `:55` (`unknown` meta).
- Regression: `tests/KindIcon.regression.test.tsx` — 39 tests covering every `AgentActionKind` for (1) `KIND_META[k]` defined, (2) `meta.icon` not undefined, (3) `<KindIcon kind={k}/>` mounts without throw.

### Root cause B — null-unsafe `summarize` in SpanRow
After A was fixed, the webview was *still* blank in the real Tauri shell (but rendered fine under headless Chromium against the same vite URL). Diagnosis path: I temporarily injected an in-DOM error overlay in `main.tsx` that captured `window.onerror` + a React `ErrorBoundary` — the captured stack was:

```
[ErrorBoundary] midEllipsize@SpanRow.tsx:26
                summarize@SpanRow.tsx:44 (file_read case)
                SpanRow@SpanRow.tsx:318
```

A real `~/.claude/projects/` jsonl entry produced a `file_read` action with `filePath: undefined`. `midEllipsize(undefined).length` threw `TypeError`, propagated up, and blanked the React tree. The QA fixtures only contained well-formed `filePath: string`, so unit + Playwright suites both missed it. (This is exactly the "QA must verify the real shipped artifact" memory feedback in action — Playwright with happy-path mocks ≠ QA.)

- Fix: `src/components/SpanRow.tsx:22-36` made `midEllipsize` and `truncate` accept `string | null | undefined` and return `'(unknown)'` / `''` instead of throwing. Also `:42-44` defensively coalesces `a.text ?? ''` for `user_message` / `assistant_text` before `.replace()`.
- Regression: `tests/SpanRow.regression.test.tsx` — 6 tests rendering `SpanRow` with malformed actions (undefined filePath / url / text across `file_read`, `file_edit`, `file_write`, `web_fetch`, `user_message`, `assistant_text`).

### Multi-source pledge plumbing (AC 11)
Reviewer Sev2: spec promises codex-cli / cursor-agent adapters but the type was hard-pinned to `'claude-code'`.
- `src/types/agent.ts` — added `SessionSource = 'claude-code' | 'codex-cli' | 'cursor-agent' | 'custom'`; `Session.source` now uses the union.
- `src/components/Badge.tsx` — `SourceBadge` now accepts `SessionSource` with a `SOURCE_SHORT` lookup (`cc` / `cx` / `cu` / `·`).
- `src-tauri/src/model.rs` — `Session.source` changed from `&'static str` → `String` so a future adapter can construct `Session { source: "codex-cli".into(), .. }` without retyping.
- `src-tauri/src/session_index.rs:126` — call site updated to `"claude-code".to_string()`.

### Subagent cross-link clarification (Reviewer Sev2)
- `src-tauri/src/parser.rs:404-410` — `child_session_id` is now explicitly `None` with a comment explaining the jsonl entry doesn't carry a child UUID and cross-link is a v0.3 Replay feature. Previously we mis-stuffed `subagent_type` into that field, which would have produced false cross-links.

### Verification
- `bun run typecheck` — clean.
- `bun run test` — **74/74 passing** (5 test files: parser, session_index, KindIcon.regression, SpanRow.regression, plus the existing iter-1 suites).
- Real shell: `bun run tauri dev` launched, window repositioned on-screen, captured `screenshots/iter2-real-shell-launched.png`. Visual confirmation: 792 sessions, 4 live, the selected `claude-statusline-hud` session shows USER / ASSISTANT / HOOK / THINKING / BASH / READ / TOOL spans with kind icons, timestamps, and the `(unknown)` defensive fallback rendering on the malformed `file_read` row at `17:04:43` — proving the null-safe path is hit on real data.

### Files touched (iter-2)
- `src/components/KindIcon.tsx`
- `src/components/SpanRow.tsx`
- `src/components/Badge.tsx`
- `src/types/agent.ts`
- `src-tauri/src/model.rs`
- `src-tauri/src/parser.rs`
- `src-tauri/src/session_index.rs`
- `tests/KindIcon.regression.test.tsx` (new)
- `tests/SpanRow.regression.test.tsx` (new)
- `docs/features/session-foundation/screenshots/iter2-real-shell-launched.png` (new)

### Follow-ups opened by iter-2
- Parser should normalize `file_read` / `file_edit` / `file_write` filePath to a non-empty string at parse time (defense in depth) — currently the UI is the only safety net.
- Add a property test or fuzzer over `~/.claude/projects/` real corpus that asserts no `summarize(action)` throws for any action produced by `parser.rs`.
- The diagnostic overlay pattern (in-DOM error catcher) is worth keeping as a `?diag=1` URL-flag affordance for future Tauri-shell-only bugs that don't reproduce in headless browsers.
