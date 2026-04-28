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

---

## Constraints / non-negotiables

- TDD discipline (enforced by superpowers skills in Dev workflow)
- Every visible component has a visual-regression baseline
- Bun, not npm/yarn (lockfile is `bun.lock`)
- Tauri's stable IPC patterns only — no experimental APIs unless explicitly approved by Lead
