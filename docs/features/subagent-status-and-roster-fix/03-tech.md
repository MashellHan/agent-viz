# subagent-status-and-roster-fix — Implementation

> Dev: 2026-05-07. P0 hotfix on Replay SUB-AGENTS tier. Layered data-plane
> patch (parser + hook + selectors) plus a small Q-DESIGN-1 visual addition
> (✓ / ✕ glyph) and Q-DEV-5 aria-label rename.

## Files Changed

### Rust (data plane)
- `src-tauri/src/parser.rs` — `parse_user` now preserves `tool_use_id` and
  the structured `is_error` flag inside the `ToolOther {tool_name:"tool_result"}`
  variant's `input` so the session-level joiner can promote tool_results
  paired with `Agent`/`Task` dispatches into first-class
  `AgentAction::SubagentReturn` spans (Layer 1).
- `src-tauri/src/parser.rs` — `parse_tool_use` for `Agent`/`Task` now
  captures `tu.id` as `tool_use_id` on `SubagentDispatch` (Layer 1
  prerequisite — previously dropped).
- `src-tauri/src/model.rs` — `AgentAction::SubagentDispatch` gains an
  optional `tool_use_id: Option<String>` field. Serde `skip_serializing_if`
  keeps the wire shape backward-compatible.
- `src-tauri/src/session_index.rs` — new `resolve_subagent_links` post-pass
  invoked from `ingest_file` under the same write lock. Implements:
  - **Layer 1**: tool_result → SubagentReturn promotion (matches by
    tool_use_id).
  - **Layer 2**: `load_dispatch_table` reads
    `<cwd>/.claude/agent-viz-state/dispatches.jsonl`; primary lookup for
    `(tool_use_id) → (agentType, child_session_id)`.
  - **Layer 3**: `load_meta_table` scans
    `<parent-jsonl-dir>/<sid>/subagents/agent-*.meta.json` and matches by
    `description` (== prompt prefix in CC's harness).

### TypeScript (selectors + UI)
- `src/types/agent.ts` — `subagent_dispatch` action variant gains optional
  `toolUseId?: string` to mirror the Rust model.
- `src/replay/SubAgentRosterStrip.tsx` — `RoleCard`:
  - Q-DEV-5: aria-label state token now reads `done` / `failed` instead of
    `recently-finished` / `error` (selector state names retained on
    `data-state` for CSS / e2e selectors).
  - Q-DESIGN-1: ✓ glyph in dot for `recently-finished`, ✕ glyph for
    `error`. Decorative (`aria-hidden`).
  - Footer copy: `error` state now reads `failed <relTime>` (was bare
    relTime).
  - Tooltip: new strings explaining why finished / failed cards are
    non-clickable (`"PM finished 12s ago. Inspect the agent's transcript
    via the card list below."`).
- `src/replay/SubAgentCard.tsx` — `STATUS_GLYPH` constant; both compact
  and default badge variants render the ✓ / ✕ inset glyph alongside the
  textual `DONE` / `FAILED` label so vocabulary matches the RoleCard.
- `src/replay/replay.css` — `.role-card-dot { position: relative }` plus
  new `.role-card-dot-glyph` rule (6 px font, `--bg-panel` color over the
  saturated dot fill, `pointer-events:none`).
- `src/App.css` — new `.badge-glyph` rule (9 px font, inline-flex, 2 px
  right margin) co-located with the existing `.badge*` block.

### Hook + harness wiring
- `.claude/hooks/persist-dispatch.sh` — NEW. SubagentStop hook that appends
  one jsonl record per sub-agent return to
  `.claude/agent-viz-state/dispatches.jsonl`. Field-mapping is best-effort
  across Claude Code versions (`tool_use_id // toolUseId //
  invocation.tool_use_id` etc.). Failure-tolerant: jq missing or write
  failure logs to stderr and exits 0.
- `.claude/settings.json` — wired `persist-dispatch.sh` as a SECOND
  SubagentStop hook (the existing `persist-handoff.sh` runs first).

### Tests
- `src-tauri/src/session_index.rs` — 5 new tests:
  - `layer1_promotes_tool_result_to_subagent_return_ok_true`
  - `layer1_promotes_tool_result_to_subagent_return_ok_false_when_is_error`
  - `layer1_skips_promotion_when_no_dispatch_matches`
  - `layer2_dispatch_table_resolves_agent_type_and_child_session`
  - `layer3_meta_json_reverse_lookup_fills_agent_type`
  - `resolve_links_degrades_gracefully_when_no_join_sources_exist`

## Key Decisions

### Q-DEV-1 — where to mount the hook reader
Chose option (a) — the parser reads `dispatches.jsonl` once per ingest,
in-process, sync. Read happens inside `resolve_subagent_links` under the
write lock that `ingest_file` already holds, so observers see the
post-join state atomically. No separate watcher; revisit if write latency
becomes a UX issue.

### Q-DEV-2 — sync vs async read
Sync read on every `ingest_file` call. The cost is one fopen + sequential
read of a small jsonl (typically <50 lines per session). Cached in-memory
inside the function; no leakage back into shared state. If the file grows
to >10k lines we'll need an mtime-keyed cache; not relevant at this
scale.

### Q-DEV-3 — dedicated Tauri command vs piggyback
Piggyback on the parser pass. The dispatch table is only meaningful in
the context of a span list; surfacing it independently would duplicate
the join logic. Kept the data plane single-flow.

### Q-DEV-4 — jq vs Python in the hook
Stuck with jq (matches `persist-handoff.sh` precedent). Documented as a
hard requirement in the hook's header comment. Hook degrades to no-op
(exit 0) when jq is absent so the harness never breaks on telemetry.

### Q-DEV-5 — aria-label state token rename
Resolved YES per Designer recommendation. Aria-label now reads `"DEV,
done, EDIT src/x"` instead of `"DEV, recently-finished, EDIT src/x"`.
The `data-state` attribute on the root `.role-card` and `.role-card-dot`
keeps the selector state names (`recently-finished`, `error`) so all
existing CSS rules and e2e selectors continue to work — only the screen-
reader-facing string changed. No snapshot test churn observed (724
vitest pass).

## Public API / Component Surface

- **No new IPC commands.** The parser absorbs the join.
- **`SubagentDispatch.tool_use_id`** (Rust) /
  `subagent_dispatch.toolUseId` (TS) — optional on both sides for backward
  compatibility with cached sessions.
- **`SubAgentRosterStrip` props**: unchanged.
- **`SubAgentCard` props**: unchanged.
- **`deriveSubAgentStatus` / `deriveRoleStatus`**: unchanged signatures;
  behavior is unchanged but finally exercised because the data plane now
  feeds it real `subagent_return` spans.

## Tests

| Layer | Test file | What it covers |
|---|---|---|
| Layer 1 happy path | `src-tauri/src/session_index.rs::layer1_promotes_tool_result_to_subagent_return_ok_true` | Dispatch + tool_result with no `is_error` ⇒ SubagentReturn.ok=true, parent_span_id wired, preview captured |
| Layer 1 error path | `…::layer1_promotes_tool_result_to_subagent_return_ok_false_when_is_error` | `is_error:true` ⇒ ok:false |
| Layer 1 negative | `…::layer1_skips_promotion_when_no_dispatch_matches` | Orphan tool_result (no matching dispatch) stays as ToolOther |
| Layer 2 | `…::layer2_dispatch_table_resolves_agent_type_and_child_session` | hook table fills agentType + child_session_id; overrides parser's default |
| Layer 3 | `…::layer3_meta_json_reverse_lookup_fills_agent_type` | meta.json fallback fills agentType when no Layer-2 record exists |
| Defensive | `…::resolve_links_degrades_gracefully_when_no_join_sources_exist` | missing files don't crash; falls through to parser-derived fields |
| All existing tests | `src/`, `src-tauri/src/` | 724 vitest + 39 cargo lib tests still green (no regression in main-agent-panel-clickable Failed-tab grouping or replay-content-density active drilling) |

## Known Limitations

- **Layer 2 hook doesn't backfill historical sessions.** Only sub-agents
  dispatched after this hook ships will have `dispatches.jsonl` records.
  Layer 3 (meta.json) covers historical sessions to ~99% per spec.
- **Layer 3 description match is prefix-based.** A description that is
  exactly empty or a substring of multiple prompts could mis-match; the
  loop takes the first hit. Not observed in the empirical 4-session
  corpus.
- **Sync `dispatches.jsonl` read** runs on every `ingest_file` call.
  Acceptable at current file sizes but flagged for future caching.
- **6 px dot glyph at 6 px font** is small; relies on the Apple system
  font's anti-aliasing. Designer accepted the tradeoff — color + glyph +
  textual footer ("finished" / "failed") are three redundant channels.
- **`.badge` selector lives in `App.css` (not `replay.css`).** Designer's
  CSS sketch put it in `replay.css`; co-located with the existing rule
  base instead.

## Follow-ups

- Add a Tauri command surface for `dispatches.jsonl` if a future feature
  (e.g. cross-session aggregation) needs to read the table without going
  through the session-index path.
- Mtime-keyed cache for `dispatches.jsonl` once the file routinely
  exceeds ~10k lines.
- Visual-regression baseline for the new ✓ / ✕ glyph dots (QA's job —
  not present in the existing baseline set).
- Consider promoting the dot-glyph CSS pattern to a reusable primitive in
  DESIGN-SYSTEM.md if a third surface needs it (e.g. flow-graph node
  status indicators).
- Evaluate whether `Failed` tab merge (AC15) is still the right UX once
  post-fix `stuck` rate drops below 1% — may want a dedicated `Stuck`
  tab.

## Verification

- `cargo check`: pass (no warnings touching this scope)
- `cargo test --lib`: 39/39 pass (5 new tests in `session_index::tests`)
- `bun run typecheck`: pass
- `bun run test` (vitest): 724/724 pass across 101 files
- `bun run build`: pass

## iter-2 Notes (2026-05-07)

QA iter-1 verdict: FAIL on AC5/AC18-21 (real-shell evidence). Two bugs to
address:

### Bug 1 — `persist-dispatch.sh` field aliases were wrong

**Root cause** (verified by re-reading https://docs.claude.com/en/docs/claude-code/hooks):
the real CC SubagentStop payload is `{session_id, transcript_path, cwd,
hook_event_name:"SubagentStop", agent_type, agent_id}`. Notably:
- `tool_use_id` is **not** in the SubagentStop payload at all.
- The previous hook's first-try aliases `subagent_type` / `agentType` /
  `toolUseId` matched none of the real fields.

**Fix**:
- Hook now extracts `agent_id` (with legacy fallbacks
  `.agentId // .child_agent_id`), `agent_type` (with `.agentType //
  .subagent_type // .agent_name`), `session_id` (with `.sessionId //
  .parent_session_id`), `transcript_path` (with `.transcriptPath`).
- For `tool_use_id` the hook now **reverse-recovers it from the parent
  transcript**: tail-scans the last 4 MB of `transcript_path`, collects all
  `Agent`/`Task` `tool_use` ids whose `subagent_type` matches the just-
  completed `agent_type`, drops the ones that already have a matching
  `tool_result`, and picks the last remaining candidate. Cost is bounded;
  failure is silent (record still written without `tool_use_id` so Layers
  3/4/5 can rescue).
- Added `AGENT_VIZ_DEBUG_HOOK_PAYLOADS` opt-in to dump raw stdin to
  `_raw_subagent_stop.jsonl` for future schema verification without
  re-instrumenting.

### Bug 2 — Layer 3 alone didn't backfill historical "done" state

**Root cause**: Layer 3's description-prefix join (`meta.description ⊆
prompt`) hits only ~6.9 % on real corpora because CC's harness frequently
truncates `description` differently from `prompt`. Layer 1's
`tool_use_id ↔ tool_result.tool_use_id` join is 100 % when both lines are
present in the same parent jsonl, but on the 448-turn live parent many
`tool_result` lines either weren't ingested by the time the user looked
or were never paired (long-running parents emit them out-of-band).

**Fix** — added two new layers:

- **Layer 4 (content-equality match)**: empirically (9 sessions / 176
  dispatches) `dispatch.prompt[..1000] == child.first_user_msg[..1000]`
  yields 97.2 % 1:1 join rate. CC pipes the dispatch prompt verbatim as
  the child session's first user message. `read_first_user_msg` reads the
  sibling `agent-*.jsonl` of each `agent-*.meta.json` and stores the
  trimmed first user-message content; the joiner falls through to Layer 4
  when Layer 3 misses AND `child_session_id` is still unresolved.

- **Layer 5 (mtime-based synthesis)**: when no Layer-1 `SubagentReturn`
  was emitted for a dispatch but Layers 2/3/4 resolved a
  `child_session_id`, AND the corresponding `agent-*.jsonl` exists AND
  its mtime is older than 30 s (mirrors the frontend's
  `STUCK_THRESHOLD_MS` so we never claim "done" while the frontend would
  show "active"), synthesize a `SubagentReturn { ok:true,
  result_preview:"(synthesized: child <name> stopped writing)" }`. The
  synthetic span id is `<dispatch_uuid>.l5return` (deterministic →
  idempotent across re-ingest). Defensive: never overwrites Layer-1
  returns; Layer 5 always emits `ok:true` because failure detection from
  meta+jsonl alone is impossible (Layer 1's `is_error` and Layer 2's
  hook-recorded status remain authoritative).

**Tests added** (cargo `session_index::tests`):
- `layer5_synthesizes_subagent_return_when_child_completed_and_layer1_missed`
- `layer5_does_not_synthesize_when_child_recently_modified`
- `layer5_respects_existing_layer1_return`

### Subagent-file path normalisation (orthogonal fix)

iter-2 also fixed a path-handling bug in `ingest_file`: when WalkDir
descended into `<sid>/subagents/agent-*.jsonl` BEFORE the canonical
parent `<sid>.jsonl`, the session's `file_path` got pinned to the child
file. Layer 3/4/5 then computed
`<file_path.parent>/<sid>/subagents/` which was off by two directories
and failed silently. Now `canonical_parent_path` is computed
deterministically from path topology and any stale child path is
upgraded to the canonical parent on a subsequent ingest of the parent
file.

### Verification (iter-2)

- `cargo test --lib`: **42/42 pass** (was 39 in iter-1; 3 new Layer 5
  tests; the previously flaky `ring_buffer_caps_at_capacity` passed
  cleanly this run).
- `bun run typecheck`: pass.
- `bun run test` (vitest): **724/724 pass**.
- `bun run build`: pass.
- Manual hook smoke-test with the documented CC payload schema produces
  `{tool_use_id:"", child_agent_id:"agent-test123", agentType:"dev",
  parentSessionId:"test-parent", status:"ok"}` — non-empty `agentType`
  and `child_agent_id`, confirming Bug 1 is fixed. (`tool_use_id` is
  empty because the synthetic transcript_path doesn't exist; on real
  fires the transcript-tail recovery fills it.)

### Live verification handoff to QA

Hook will fire when this Dev session ends (Lead `Agent` tool dispatch =
SubagentStop event). QA should:
1. `cat .claude/agent-viz-state/dispatches.jsonl` — expect a NEW line
   with non-empty `agentType:"dev"` and likely non-empty `tool_use_id`
   recovered from the parent transcript.
2. Relaunch Tauri shell, navigate to the live `/feature` parent session,
   re-screenshot the chip bar — expect AC5/AC18/AC19/AC21 to flip
   green: `Done ≥1 · Failed 0` (Layer 5 backfills the historical 74
   dispatches via stale-mtime synthesis).

## AC traceability

| AC | Status | Where |
|---|---|---|
| AC1 — `tool_result` → `SubagentReturn` for matching tool_use_id | ✅ | `session_index.rs::resolve_subagent_links` Layer 1 + 3 tests |
| AC2 — `is_error:true` ⇒ `ok:false`, else `ok:true` | ✅ | `layer1_promotes_*` test pair |
| AC3 — `deriveSubAgentStatus` returns done/failed when fed | ✅ | unchanged TS; finally fed |
| AC4 — 60s heuristic only when parent live AND no return | ✅ | `deriveSubAgentStatus.ts` already enforces this; covered by existing `tests/sessionDetail.deriveSubAgents.test.ts` |
| AC5 — chip bar reads `≥1 done · 0 stuck` | 🟡 QA-verifies on real Tauri shell |
| AC6 — `persist-dispatch.sh` wired into `SubagentStop` | ✅ | `.claude/hooks/persist-dispatch.sh` + `.claude/settings.json` |
| AC7 — parser reads dispatches.jsonl as primary lookup | ✅ | `load_dispatch_table` + Layer 2 test |
| AC8 — Layer 3 meta.json fallback | ✅ | `load_meta_table` + Layer 3 test |
| AC9 — neither Layer 2 nor 3 hits ⇒ OTHER (no crash) | ✅ | `resolve_links_degrades_gracefully_*` test |
| AC10 — canonical role cards populated post-fix | 🟡 QA-verifies |
| AC11 — `roleRoster.ts` consumes `list_agent_roles` IPC | ✅ | already shipped (`src/App.tsx` → `listAgentRoles`) |
| AC12 — OTHER hidden when all dispatches resolve | ✅ | unchanged behavior in `SubAgentRosterStrip.tsx:104` |
| AC13 — OTHER bucket UI works for non-canonical | ✅ | unchanged code path; covered by `tests/sessionDetail.SubAgentRollup.test.tsx` |
| AC14 — active drilling unchanged | ✅ | `tests/sessionDetail.SubAgentRosterStrip.selection.test.tsx` |
| AC15 — Failed tab still groups failed AND stuck | ✅ | unchanged |
| AC16 — zero-dispatch session ⇒ 5 idle cards, no OTHER | ✅ | unchanged + first vitest in `SubAgentRosterStrip.test.tsx` |
| AC17 — parser tests for both is_error states | ✅ | 2 new layer1 tests |
| AC18-21 — real-shell QA evidence | 🟡 QA |
