# session-foundation — Review

**Verdict: APPROVE_WITH_NITS** — no Sev1 issues; the data plane is sound, the schema decisions match the spec, and the empirical findings (0% unparsed, distinct first-class MCP/skill/subagent) are exactly what v0.4 needs. Two Sev2 correctness items (parser misuse of `childSessionId`; TS `source` literal blocks AC11) and the QA-flagged GroupHeader miss should land in iteration 2; none are commit blockers for the very first feature.

---

## Strengths (specific)

- **Schema/serde contract is clean.** `model.rs` `serde(tag = "kind", rename_all = "snake_case")` plus field-level camelCase produces a wire shape that drops straight into `src/types/agent.ts` with zero runtime massaging. The decision deserves its place in `ARCHITECTURE.md`.
- **Tolerant parser is honest.** `parser.rs` `parse_value` always produces a Span (never silently drops), and the `Skip` distinction for `queue-operation` / `file-history-snapshot` / `last-prompt` / `summary` is documented inline. The `progress` → `hook_fired` lift (lines 88, 445-457) is the empirical fix that drove the unparsed rate from 14.5% to 0.00% — exactly the kind of measured iteration the harness wants.
- **Incremental tail re-parse is correct.** `session_index.rs` lines 78-92 handle the partial-trailing-line case with `bytes_read.saturating_sub(n)` so the next pass re-reads from a clean line boundary. Good.
- **`raw: serde_json::Value` preserved on every Span.** Future features can recover fields the parser didn't lift (Langfuse "immutable observation" lesson) — a real foundation choice, not a casual one.
- **First-class detection.** Skill via tool name `"Skill"` (parser.rs:281), MCP via `mcp__server__tool` prefix split (267-279), Subagent via `Agent`/`Task` tool names (404). Reflects the actual jsonl signal, not guesswork.
- **Tests are mostly assertion-bearing, not shape-only.** `parser.rs` tests assert specific extracted fields (e.g. `server == "experimentation"`, `tool == "list_scorecards"`); `SpanRow.test.tsx` asserts label + at least one variant-specific datum per kind. Not coverage theater.
- **No on-disk writes.** Verified by inspection: only `File::open` / `read_to_string` / `BufReader`. AC10 holds.

---

## Issues by severity

### Sev2 — `subagent_dispatch.childSessionId` is mis-populated

`src-tauri/src/parser.rs:404-408`:
```rust
"Agent" | "Task" => AgentAction::SubagentDispatch {
    child_session_id: input.get("subagent_type").and_then(|x| x.as_str()).map(String::from),
    agent_type:       input.get("subagent_type").or_else(|| input.get("description"))...,
```
`childSessionId` is documented in the spec (00-spec.md line 137) as the *child session ID* (a UUID, when discoverable). Putting `subagent_type` in there means the field always equals `agentType` and is never an actual session id — the design (02-design.md row 15) calls for an "Open child session" link that selects the child in the left pane, which will silently mis-route.

**Fix**: leave `child_session_id: None` for now (the jsonl doesn't expose it today, per Q4) and document under Known Limitations. Don't conflate it with `agent_type`.

### Sev2 — TS `Session.source` literal type contradicts AC 11

`src/types/agent.ts:113`: `source: 'claude-code';`

AC 11: "Adding a hypothetical `source: 'codex-cli'` adapter requires zero changes to consumers of `Session` / `Span` / `AgentAction`." With `source` typed as a single literal, every consumer downstream that branches on it (or even just stores it in a wider type) must be revisited. Rust mirrors this with `pub source: &'static str` (`model.rs:16`) — same drift.

**Fix**: declare a union now — `source: 'claude-code' | 'codex-cli' | 'cursor-agent' | 'custom'` in TS, `String` (or a `SessionSource` enum) in Rust. Cheap, locks in the multi-source pledge that's the entire reason this field exists in v0.2.

### Sev2 — GroupHeader (LIVE/IDLE/ENDED) absent (already in QA)

Confirmed: `SessionList.tsx` renders flat rows with per-row badges only; the design's sticky group separators (02-design.md § Sort order) and the `GroupHeader` component listed in 02-design.md § Components are not implemented. Acceptable as a deferred follow-up given the rest of the foundation holds, but track explicitly.

### Sev3 — `SpanRow` uses `role="option"` outside a `role="listbox"`

`SpanRow.tsx:173`: `role="option" aria-selected={expanded}` — but the parent in `RightPane.tsx:90` is `role="list"`. ARIA: `option` must be a child of `listbox` (or `combobox`). Either change the parent to `role="listbox"` (and use `aria-selected` to mean selection, not expansion) or change the row to `role="button"` + `aria-expanded`. The current shape is also semantically wrong: "expanded" is not "selected".

**Fix**: `role="button"` + `aria-expanded={expanded}` on `SpanRow`; remove `aria-selected`.

### Sev3 — `file_read` range off-by-one (and the test locks it in)

`SpanRow.tsx:43`: ``${a.offset}–${a.offset + a.limit}`` — for `offset:1, limit:400`, design says `1–400` (an inclusive 400-line read). Code emits `1–401`, and `tests/SpanRow.test.tsx:52` asserts `/1–401/`, baking the off-by-one into the regression set.

**Fix**: ``${a.offset}–${a.offset + a.limit - 1}`` (assuming `limit` is a count, per Read tool semantics). Update the test accordingly.

### Sev3 — `rescan()` blocks the IPC worker thread

`lib.rs:43`: `rescan` calls `state.index.scan_root(&root)` synchronously. On the real corpus that's ~2s during which Tauri's IPC worker is blocked and `list_sessions` will queue behind it.

**Fix**: spawn `scan_root` on `tokio::task::spawn_blocking` (or a dedicated thread) and `await` the join; or have `rescan` return immediately and rely on the watcher's `session-list-changed` event to refresh.

### Sev3 — Concurrent `ingest_file` for the same path can double-parse

`session_index.rs:65-69` reads `prev_offset` under a read-lock, then later (line 121) takes a write-lock to apply. Between those two locks no other thread is *currently* expected to touch the same file (single watcher thread + `scan_root` runs once at startup), but `rescan()` plus a live watcher firing on the same file could theoretically interleave: both observe `prev_offset = N`, both read the new bytes, both insert spans → duplicates.

**Fix**: either take the write-lock for the whole ingest, or hold a per-path mutex. Latency is unaffected because contention is rare.

### Sev3 — `fmtTime` uses `toTimeString()` (locale + TZ string)

`SpanRow.tsx:18-20`. `toTimeString()` returns `"14:02:11 GMT+0000 (Coordinated Universal Time)"` and then we slice the first 8 chars. Works, but fragile — a locale that prefixes the time with anything (none in en-US, but Rust would scoff) breaks this. Use `Intl.DateTimeFormat` with `hourCycle: 'h23'` or build the string manually from `getHours()/getMinutes()/getSeconds()`.

### Sev3 — Memory cost of `Span::raw` not documented

Every Span keeps a full `serde_json::Value` clone (`parser.rs:105`). For 158k spans that's tens of MB held permanently. The decision is right (the `raw` field is load-bearing for v0.3+), but `03-tech.md § Known Limitations` should note the memory floor so v0.6 SQLite work knows what to optimise.

### Sev3 — AC 8 / AC 11 not measured (already in QA)

No criterion bench for `list_sessions` < 50ms / `get_session_spans` < 100ms; no fake-codex-adapter test. Both are real test-debt items, not just paperwork — the adapter test in particular is the only place AC 11 is verified.

### Sev3 — `subagent_return` variant defined but never produced

03-tech.md § Known Limitations 7 documents this honestly, but it means one of the spec's two "differentiating" sub-agent variants (00-spec.md line 139) is currently dead code. Acceptable v0.2; flag for v0.5 hook-bridge work.

### Nit — `Cargo.toml` lists `tokio` and `parking_lot` but `lib.rs` uses neither directly

The session_index uses `parking_lot::RwLock` (good — saves a poison check), but `tokio` doesn't appear to be wired in; the watcher uses `std::thread::spawn` and `std::sync::mpsc`. Either wire it (e.g. for `rescan` async) or drop the dep.

### Nit — `Span::raw` is `serde_json::Value` on the wire

Sending the raw blob over IPC for every span doubles the payload. Consider gating it behind a query-param (`with_raw: bool`) when `get_session_spans` is called. Not a v0.2 blocker.

---

## Architectural observations (cross-feature)

This is **the foundational feature** so the patterns it sets propagate to v0.3+. What's already in `ARCHITECTURE.md` and confirmed by the code:

- ✅ **Typed IPC wrapper layer** (`src/ipc/sessions.ts`) — small, no `invoke()` leakage. Excellent template for `src/ipc/spans.ts` etc.
- ✅ **Serde contract** — camelCase fields + `tag = "kind"` snake_case discriminant — works as advertised; TS union maps 1:1 to Rust enum.
- ✅ **In-memory store with seam for SQLite** — `SessionIndex` is the seam; the `RwLock<HashMap>` impl is replaceable without touching IPC handlers.
- ⚠ **Source identifier**: the `&'static str` in Rust + literal `'claude-code'` in TS is the one place the architecture diverges from the spec's pledge. Widen the type now (Sev2 above) and add a `SessionSource` enum in `model.rs`. This is a one-line decision that will save real refactoring at the first non-Claude adapter.
- ⚠ **Sync work on IPC threads**: `rescan` blocks. Establish the pattern now (spawn_blocking + return promise) before three more commands copy it.
- ⚠ **`raw: Value` everywhere**: the right call, but unbounded. By v0.6 SQLite we'll want a "lazy raw" path (raw is on disk, hydrated on demand). Document the decision so it's not silently re-litigated.

---

## Test quality assessment

- **Rust unit tests** are good — they assert extracted values, not just shapes. The boundary tests in `session_index.rs` (incremental tail, since filter, recursive scan, malformed-line tolerance, sort order) cover the real risk surface.
- **TS unit tests** are functional but the off-by-one in `file_read` (`/1–401/`) shows the danger of writing the test against the implementation rather than the spec. Reviewer recommends the next iteration adds a "design-fixture" test layer that pins to the design table's exact strings.
- **Real-corpus diagnose / perf benches** are exactly the right shape — `#[ignore]` so CI doesn't depend on a developer's `~/.claude/projects/`, but reproducible by anyone who has data.
- **Missing**: the AC 11 fake-adapter test. It's the only test that proves the schema is genuinely source-agnostic; without it, the multi-source pledge is unverified inspection.

---

## Recommendations for follow-up (PM intake)

1. Implement `GroupHeader` (LIVE / IDLE / ENDED) with collapsible ENDED at >50.
2. Widen `Session.source` to a union/enum on both sides; add the AC 11 fake-adapter test.
3. Fix `SubagentDispatch.childSessionId` — set to `None`, document Q4 status.
4. Move `rescan` off the IPC worker thread; establish the async pattern.
5. Add `criterion` microbench for `list_sessions` / `get_session_spans` (AC 8).
6. Fix the `file_read` off-by-one and update its test.
7. ARIA fix on `SpanRow` (role=button + aria-expanded).
8. Tool-result correlation pass so `bash`.exit_code / `grep`.match_count actually populate.
9. Consider `parallel WalkDir` (`rayon par_iter`) before corpus growth eats the 2s budget.
10. Document `Span.raw` memory floor in 03-tech and architecture decisions log.

---

## Sign-off

Approved with nits. The data plane is the right shape and is honest about what it doesn't do yet. Lead can commit after acknowledging the Sev2s as iteration-2 work; do not retry this iteration.

— Reviewer, 2026-04-27
