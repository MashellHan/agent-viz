# session-foundation

**Status**: DRAFT (PM, iteration 1) · **Priority**: P0 · **Target version**: v0.2

---

## Problem

Every later feature in agent-viz — Live Swimlane (v0.2), Replay node graph (v0.3),
Catalog of Skills/MCP/Tools (v0.4 killer), Loop Detector + notifications (v0.5),
Insights (v0.6), Compare (v1.0) — consumes the **same two abstractions**:

1. A list of all known sessions (some live, some ended), addressable by id.
2. A normalized stream of typed actions per session.

Today the codebase has neither. The current scaffold is a Tauri shell with no
ingestion, no parser, no model. If we let each later feature build its own ad-hoc
parser against `~/.claude/projects/**/*.jsonl`, we get five incompatible event
shapes and no path to Codex/Cursor adapters later. Foundation now is cheaper than
re-foundation in v0.5.

The user-facing pain this unlocks (not solves alone): "I have 5 Claude sessions
running and 200 ended ones — show me one list, let me click any of them, give me
the same event vocabulary for both." Today they `tail -f` jsonl in 5 terminals or
crack open `claude-code-log` HTML reports per-session.

## User & Use Case

**Persona**: Heavy Claude Code user. Runs 3–8 concurrent sessions across worktrees.
Has ~200 historical sessions over the last month. Currently uses ccusage for
spend, alt-tabs across iTerm tabs for liveness, opens claude-code-log HTML for
post-mortems. Wants one app.

**Scenario in scope for this feature**:
> "Open agent-viz. See a list with my 5 active sessions at the top (with cwd,
> last action timestamp, and a live/idle/waiting badge), and my recent ended
> sessions below. Click any one — get back a normalized list of what that session
> did, in order, with the same shape regardless of whether it's still running."

The visualization (swimlane, node graph, Bloom animation, Catalog) is **not** in
this feature. This feature ships the data plane. The first UI is intentionally
boring — a two-pane list + raw action log — proving the model end-to-end.

## Proposed Behavior

### User-visible (minimum to validate the data plane)

1. Launch app → it scans `~/.claude/projects/` and lists every session it finds,
   ordered by last activity descending.
2. Each row shows: session id (short), cwd, git branch (if any), last action
   timestamp, span count, derived state badge (`live` / `idle` / `ended` —
   derivation rule below).
3. Click a row → right pane shows that session's `AgentAction` stream as a
   chronological list, one row per action, with type tag and a one-line summary.
4. New jsonl writes to any open session arrive in the right pane within 1 second
   without manual refresh; row order in the left pane reflects new activity.
5. The Tauri backend exposes IPC commands so later features can subscribe to the
   same model without re-parsing.

### Data plane (the load-bearing piece)

#### Session model

```typescript
interface Session {
  id: string;                       // jsonl filename UUID — Claude Code's sessionId
  source: 'claude-code';            // future: 'codex-cli' | 'cursor-agent' | 'custom'
  cwd: string;                      // from jsonl entries
  gitBranch?: string;               // from jsonl entries when present
  startedAt: number;                // ms epoch, from first entry
  lastActivityAt: number;           // ms epoch, from latest entry
  endedAt?: number;                 // set only when we see a SessionEnd hook OR
                                    //   the file is closed AND idle > 1h
                                    //   (heuristic; documented, never sticky)
  spanCount: number;                // count of normalized AgentAction spans
  // NOTE: no `state` field is stored. State is derived per-render — see §Derivation.
  filePath: string;                 // absolute path to the source jsonl
  jsonlVersion?: string;            // Claude Code `version` field, for parser routing
}
```

#### Span model (one normalized event)

```typescript
interface Span {
  id: string;                       // jsonl entry `uuid`
  parentId?: string;                // jsonl entry `parentUuid` — preserves Task tool tree
  sessionId: string;
  timestamp: number;                // ms epoch
  durationMs?: number;              // present on PostToolUse / assistant turns
  isSidechain: boolean;             // jsonl `isSidechain` — sub-agent marker
  tokenUsage?: TokenUsage;          // present on assistant turns; null elsewhere
  model?: string;                   // present on assistant turns
  raw: unknown;                     // pointer to original jsonl entry, for debugging
                                    //   and for features that need fields we didn't lift
  action: AgentAction;              // discriminated union — see below
}

interface TokenUsage {
  input: number;
  output: number;
  cacheRead: number;
  cacheCreate: number;
  // cost intentionally NOT stored here — it's derived in v0.6 from a price table
  // that lives in the Insights feature, not the foundation. Keep this layer cheap.
}
```

#### AgentAction — discriminated union (canonical schema)

```typescript
type AgentAction =
  // —— conversation ——
  | { kind: 'user_message';        text: string; isMeta: boolean }
  | { kind: 'assistant_text';      text: string }
  | { kind: 'assistant_thinking';  text: string }                 // jsonl content type 'thinking'

  // —— built-in tool calls (one variant per code-execution-relevant tool) ——
  | { kind: 'file_read';           filePath: string; offset?: number; limit?: number;
                                   bytesReturned?: number }
  | { kind: 'file_edit';           filePath: string; oldString?: string; newString?: string;
                                   diff?: string; replaceAll?: boolean }
  | { kind: 'file_write';          filePath: string; bytesWritten?: number }
  | { kind: 'bash';                command: string; description?: string;
                                   exitCode?: number; stdout?: string; stderr?: string;
                                   timedOut?: boolean }
  | { kind: 'grep';                pattern: string; path?: string; matchCount?: number }
  | { kind: 'glob';                pattern: string; path?: string; matchCount?: number }
  | { kind: 'todo_update';         todos: Array<{ content: string; status: 'pending'|'in_progress'|'completed'; activeForm: string }> }
  | { kind: 'web_fetch';           url: string; ok: boolean }
  | { kind: 'web_search';          query: string; resultCount?: number }

  // —— extension surfaces (the differentiating variants) ——
  | { kind: 'mcp_tool_call';       server: string; tool: string;
                                   args: unknown; result?: unknown; ok: boolean }
  | { kind: 'skill_invoke';        skillName: string; args: unknown }            // detected via Skill tool name pattern
  | { kind: 'subagent_dispatch';   childSessionId?: string; agentType: string;   // Task tool
                                   prompt: string }
  | { kind: 'subagent_return';     parentSpanId: string; ok: boolean;
                                   resultPreview?: string }

  // —— hook events (when streamed via the live hook bridge in v0.5) ——
  | { kind: 'hook_fired';          hookEvent: HookEventName; payload: unknown }

  // —— catch-all so we never drop data ——
  | { kind: 'tool_other';          toolName: string; input: unknown; output?: unknown; ok: boolean }
  | { kind: 'unknown';             reason: string; rawType: string };

type HookEventName =
  | 'SessionStart' | 'SessionEnd' | 'UserPromptSubmit' | 'PreToolUse'
  | 'PostToolUse' | 'PostToolUseFailure' | 'Notification' | 'SubagentStart'
  | 'SubagentStop' | 'PreCompact' | 'PostCompact' | 'Stop'
  // (full set per https://code.claude.com/docs/en/hooks — adapter maps every event)
  ;
```

#### Why this shape (vs. the alternatives we considered)

- **Why discriminated `kind` instead of a generic `{tool, input, output}`** —
  Phoenix's `TOOL` span kind is too coarse: a UI built on it must regex tool
  names to render bash differently from file edits. Our Catalog (v0.4) and Loop
  Detector (v0.5) need first-class `bash`, `file_edit`, `mcp_tool_call`,
  `skill_invoke` so they aren't string-matching hacks.
- **Why `mcp_tool_call`, `skill_invoke`, `subagent_dispatch` as their own variants** —
  this is the entire competitive gap (see `01-competitors.md` row C5). Every
  other tool, including agents-observe, leaves these as untyped tool-name
  strings. Making them first-class is what enables the Catalog killer feature.
- **Why we keep `raw: unknown`** — Langfuse's "immutable observation" lesson:
  parsers will be wrong about details. Keep the source so v0.3+ features can
  recover fields we didn't lift, without re-reading files.
- **Why no stored `state` on Session** — Helicone proves it: state is derived
  ("any request with this id"). We derive state per-render from `lastActivityAt`
  + file-still-open. A stored state field would drift the moment Claude Code
  crashed mid-session.
- **Why `source: 'claude-code'` is on every Session from day one** — this is the
  10× hook. Schema is multi-source ready; v0.2 ships only the Claude Code
  adapter. Codex / Cursor adapters are post-v1.0 and not in scope here, but the
  type signature commits us to keeping the AgentAction shape source-agnostic.

#### Derivation rules (not stored)

- **Session state for UI badging**:
  - `live` → file modified in last 30s **and** last span is not a `SessionEnd`
    hook
  - `waiting_for_approval` → last span is a `PermissionRequest` with no
    `PermissionDenied` / `PostToolUse` follow-up yet
  - `idle` → file modified 30s–60min ago, no terminal marker
  - `ended` → file unmodified > 60min OR last span is `SessionEnd`
- **Span ordering** — strictly by `timestamp`. Ties broken by file offset.
- **Sub-agent linking** — `isSidechain: true` spans group under the parent
  session; if a future Task tool jsonl ever exposes a child sessionId we also
  link there.

### Data sources for v0.2 (this feature)

- **Primary**: file watcher on `~/.claude/projects/**/*.jsonl` (Rust `notify`
  crate). Append-mode tail; chunked re-parse from last known offset.
- **Backfill**: on app launch, scan all jsonl files under
  `~/.claude/projects/`, parse to AgentAction, populate session list.
- **Out of scope here, in v0.5**: hook-bridge ingestion (push, lower latency).
  When v0.5 lands, the same `AgentAction` shape must accept hook payloads —
  validated by the `hook_fired` variant already in the schema.

### IPC contract (Tauri commands)

```rust
// All return JSON-serializable Session / Span shapes matching the TS interfaces.
list_sessions() -> Vec<Session>
get_session_spans(session_id: String, since: Option<u64>) -> Vec<Span>
subscribe_session(session_id: String) -> EventStream  // Tauri event channel
subscribe_session_list() -> EventStream                // emits on new session / state change
```

Frontend wraps these in a typed client (`src/ipc/sessions.ts`) so later features
never touch raw Tauri APIs.

## Acceptance Criteria

- [ ] On launch, the app discovers and lists every session in
      `~/.claude/projects/**/*.jsonl` within 2 seconds for ≤500 sessions.
- [ ] A live session being written to in another terminal appears in the list
      within 1 second of its first jsonl write.
- [ ] Clicking a session shows its full span list ordered by timestamp; span
      count matches the number of jsonl entries (modulo `file-history-snapshot`
      which we drop).
- [ ] Every Claude Code jsonl entry type observed in real sessions (verified
      against ≥3 real `~/.claude/projects/*` directories) maps to a non-`unknown`
      `AgentAction` variant; `unknown` rate is < 2% on the test corpus.
- [ ] `mcp_tool_call`, `skill_invoke`, `subagent_dispatch` variants are produced
      from real sessions that contain those calls (we ship test fixtures of each).
- [ ] Sub-agent (`isSidechain`) spans are grouped under their parent session,
      not surfaced as separate sessions in the list.
- [ ] `SessionState` derivation matches the rules above on a fixture set
      including: a session being actively written, an idle session (last write
      35s ago), a long-idle session (45min ago), a session whose last entry is
      `SessionEnd`, a session whose last entry is `PermissionRequest`.
- [ ] IPC commands return in < 50ms for `list_sessions` (cached) and < 100ms for
      `get_session_spans` on a 5,000-span session.
- [ ] `subscribe_session` delivers new spans within 500ms of the jsonl write
      (measured on macOS APFS).
- [ ] No state is stored on disk by agent-viz itself in this feature — we are a
      pure derivation over Claude Code's files. (SQLite cache is v0.6 / F8.6.)
- [ ] Adding a hypothetical `source: 'codex-cli'` adapter requires zero changes
      to consumers of `Session` / `Span` / `AgentAction` (verified by writing a
      fake adapter test that emits 3 spans and lists alongside Claude Code spans).

## Out of Scope

- Swimlane visualization (v0.2 F1 — separate feature spec).
- Node-graph replay, Bloom, step controls (v0.3 F2).
- Catalog views over Skills/MCP (v0.4 F4).
- Loop / spike detection (v0.5 F5).
- Token / cost math, model breakdowns, usage trends (v0.6 F3 — pulls from
  ccusage formulas; this feature deliberately does not compute cost).
- Hook-bridge live ingestion (v0.5 F8.2 — schema is ready for it; the
  `hook_fired` variant exists today).
- SQLite caching, cross-session aggregation (v0.6 F8.6).
- Codex / Cursor adapters (post-v1.0 — schema is ready, no adapter shipped).
- Any UI design beyond a functional two-pane list (Designer's job in 02-design.md).
- Notifications, menubar (v0.5 F7).

## Open Questions

These are documented in `OPEN-QUESTIONS.md`. Best-current-assumption noted here:

1. **Multi-Claude-CLI-version jsonl drift** — the `version` field on jsonl
   entries lets us detect, but we have no compatibility matrix yet. Assumption:
   parser tolerates unknown fields, falls back to `unknown` action variant with
   `reason: 'unrecognized type'` and surfaces a count to the user. Designer
   should treat this as a real UI element, not an error.
2. **Skill detection heuristic** — Claude Code skills appear to surface as Task
   tool dispatches with a Skill name pattern. Assumption: detect via tool name
   prefix `Skill:` or by inspecting `tool_input` for skill markers; refine in
   Dev phase against real fixtures. Worst case the variant collapses into
   `tool_other` until we get a stable signal.
3. **`endedAt` definition** — file-watcher-based "ended" is heuristic. We do
   NOT promise UI-correct `ended` until v0.5 hook bridge gives us `SessionEnd`
   events directly. Until then, the `ended` badge means "no writes for >60min."
4. **Sub-agent jsonl location** — sidechain spans live in the same parent jsonl
   today. If Claude Code ever splits sub-agents into separate files, our adapter
   must handle joining; tracked but not blocking v0.2.

## Priority

**P0 — actively building.** This is the only thing in v0.2's "Now" slot. Reasoning:

- Foundation gate: Swimlane (next feature) is design + render on top of this
  data plane. Without it, v0.2 ships nothing.
- Schema decisions made here are **expensive to reverse** — every later feature
  reads `AgentAction`. Worth the PM effort to get it right once.
- Validates the multi-source thesis cheaply: by writing a fake-adapter test in
  acceptance criteria, we prove the schema isn't accidentally Claude-Code-shaped
  before we have to rewrite for Codex.

## Success Metrics

- Time from app cold-launch to first session list render: **< 2s** at 500
  sessions in `~/.claude/projects/`.
- New jsonl write → visible in UI: **< 1s** (median, macOS APFS).
- `unknown` AgentAction rate on real corpus: **< 2%**.
- Schema survives v0.3 (Replay) build with zero breaking changes — measured by
  whether the Replay feature can use `Session` + `Span` + `AgentAction`
  unchanged.
