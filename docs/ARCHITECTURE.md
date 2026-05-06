# Agent-Viz · Architecture

> Lead owns this file. Updated when Dev proposes a cross-feature pattern that gets accepted.

---

## Stack

- **Shell**: Tauri 2 (Rust backend, system webview frontend)
- **Frontend**: React 19 + Vite 7 + TypeScript 5.8
- **Package manager**: Bun
- **Target**: macOS first (other platforms TBD)

---

## Top-level structure

```
agent-viz/
├── src/                ← React UI
├── src-tauri/          ← Rust backend (Tauri commands, IPC)
├── tests/
│   ├── unit/           ← Vitest (Dev writes)
│   └── e2e/            ← Playwright (QA writes)
└── public/
```

---

## Cross-feature patterns

### State management
Frontend: per-feature React hooks; no global store yet. Cross-feature data flows via the typed IPC client at `src/ipc/*.ts`. When app-wide state arrives (theme, layout), reach for Zustand before Redux.

### Derived selectors (`src/replay/selectors/`)
Pure functions over `Session + Span[]` (no React, no I/O). Memoized at call site or via Zustand `useShallow`. Source of truth for derived state used across multiple features (sidebar tabs, sub-agent status, files-touched aggregation, STUCK detection, future Kanban / anomaly views).

Conventions:
- Each selector is its own file, default-exported.
- Tests at `tests/sessionDetail.<selectorName>.test.ts`.
- Time-dependent selectors take `now?: number` for deterministic testing.
- Selectors must NOT mutate inputs.

### IPC / Tauri commands
- All commands return JSON-serializable shapes that mirror `src/types/*.ts`.
- Rust uses `serde(rename_all = "camelCase")`; discriminated unions use `serde(tag = "kind", rename_all = "snake_case")`.
- Push events: emit via `tauri::Emitter`; subscribe via `@tauri-apps/api/event`.
- Wrap every command in `src/ipc/<domain>.ts` — feature code never calls `invoke()` directly.

### Data plane (session-foundation)
- `src-tauri/src/model.rs` — Session / Span / AgentAction
- `src-tauri/src/parser.rs` — pure jsonl → Span; tolerant (unknown → `kind:'unknown'`)
- `src-tauri/src/session_index.rs` — `RwLock<HashMap>` in-memory store; byte-offset incremental tail re-parse
- `src-tauri/src/watcher.rs` — notify-debouncer-full → Tauri events
- `src/types/agent.ts` — TS mirror; single source of truth for all features

### Routing / navigation
_TBD_

### Error handling
_TBD_

### Logging
_TBD_

---

## Decisions log

## 2026-04-27 — Typed IPC layer + camelCase/snake_case serde contract
**Context**: First feature (session-foundation) needed a Rust↔TS data contract for the AgentAction discriminated union (19 variants).
**Choice**: serde `camelCase` for fields, `tag = "kind", rename_all = "snake_case"` for the union discriminant. All IPC entry points wrapped in `src/ipc/<domain>.ts`; feature code never calls `invoke()` directly.
**Rejected alternatives**: snake_case end-to-end (worse TS ergonomics); generated bindings via `specta`/`ts-rs` (premature for one feature; revisit at 3+ features).
**Reference**: `features/session-foundation/03-tech.md`

## 2026-04-27 — In-memory session index, no SQLite (yet)
**Context**: Q5 perf budget — < 2s cold launch at 500 sessions.
**Choice**: `RwLock<HashMap<SessionId, Session>>` with byte-offset incremental tail re-parse via `notify-debouncer-full`. Measured 2.0s on real 776-session/394 MB corpus.
**Rejected alternatives**: SQLite (premature; spec defers to v0.6). Headroom is thin — next feature should adopt parallel scan (rayon par_iter over WalkDir) before adding more work to the cold path.
**Reference**: `features/session-foundation/03-tech.md` §Q5

## 2026-05-06 — Semantic session-state derivation (kind + sidechain aware)
**Context**: The original `deriveState()` only compared `now - lastActivityAt` against a 30 s window, which mis-classified two common cases: (1) a main agent that had dispatched a `Task` and was waiting on a subagent (no main-thread spans for 1–3 min → wrongly "idle" while the subagent was actively producing sidechain spans), and (2) an agent that had finished its turn (last span = `assistant_text` / `hook_fired`) which still showed "live" for the full 3-min window because nothing told the UI the turn was over.
**Choice**: Add two fields to `Session` — `lastSpanKind` (snake_case discriminator of the most recently ingested span's `action`) and `lastSpanIsSidechain` (bool). Both update **atomically with `lastActivityAt`** in `session_index.rs:223-227` (only when the new span's timestamp is strictly newer). `deriveState()` then runs a 5-rule decision tree:

| # | Predicate | Result | Why |
|---|-----------|--------|-----|
| 0 | `age > 60 min` | `ended` | Hard ceiling |
| 1 | `lastSpanIsSidechain && age < 5 min` | `live` | Subagent is producing spans → session active even if main thread is quiet |
| 2 | `lastSpanKind ∈ {assistant_text, assistant_thinking, subagent_return, hook_fired}` AND `age > 10 s` | `idle` | Turn-end signals — agent won't spontaneously resume |
| 3 | `lastSpanKind ∈ {bash, file_*, grep, glob, web_*, mcp_tool_call, skill_invoke, subagent_dispatch, tool_other}` AND `age < 10 min` | `live` | Tool in flight |
| 4 | `age < 3 min` else `idle` | `live`/`idle` | Time-based fallback (covers `user_message`, legacy sessions without `lastSpanKind`) |

Re-evaluation triggers: (a) Tauri `session-updated` event after each ingest (~250 ms p95), (b) a 5 s `nowTick` interval in `App.tsx` so sessions naturally age into `idle`/`ended` without new spans.

**Rejected alternatives**: (B) Wire a Claude Code `Stop` hook for authoritative turn-end signals — strictly more accurate but requires per-machine hook setup, which the user explicitly vetoed. (C) Track unmatched `tool_use` IDs in Rust to detect "tool still pending" without timeouts — correct but adds parser-state complexity for marginal gain over kind-based heuristics.

**Known limits**: (1) subagent thinking >5 min mis-classifies as idle (rare; Claude API has its own timeout); (2) bash that hangs >10 min mis-classifies as idle; (3) "waiting for user input" is indistinguishable from idle without external signal.

**Reference**: `src/types/agent.ts:137-180`, `tests/deriveState.test.ts`, `src-tauri/src/{model.rs,session_index.rs}`

---

## Constraints / non-negotiables

- TDD discipline (enforced by superpowers skills in Dev workflow)
- Every visible component has a visual-regression baseline
- Bun, not npm/yarn (lockfile is `bun.lock`)
- Tauri's stable IPC patterns only — no experimental APIs unless explicitly approved by Lead
