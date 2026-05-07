# subagent-status-and-roster-fix — Review

## Verdict

**APPROVE_WITH_NITS**

The iter-2 fix is well-conceived and well-defended. Five layers of progressively-degrading joins, each with bounded cost and explicit fallback semantics. Layer 5's idempotency design (deterministic `<dispatch_uuid>.l5return` synth id + `return_seen` HashSet rebuilt from existing `SubagentReturn` spans) is correct. The hook script handles missing transcript_path / missing jq / missing AGENT_ID without crashing, and the parser's resolver degrades silently when join sources are absent. The 21 ACs trace through to either a unit test or a real-shell screenshot. Real-shell evidence (chip bar `Done 73 · Failed 5` vs. iter-1's `Done 0 · Failed 74`) is the load-bearing proof.

I am NOT blocking ship. The nits below are real and worth a follow-up but none of them change the user-visible behavior the spec promised.

## Blocking issues

None.

## Non-blocking nits

### N1 — `span_count` metric drift after Layer 5 synthesis (low)
`session_index.rs` line ~280 sets `entry.0.span_count = entry.1.len()` BEFORE `resolve_subagent_links` runs (line ~292), so Layer-5-synthesized `SubagentReturn` spans are NOT included in the `span_count` reported via `list_sessions`. Cosmetic — the spans are present in `get_spans` and the chip bar derives off the spans, not `span_count` — but it means the SessionList's count badge under-reports by N where N is the number of historical dispatches Layer 5 rescued. Fix: move the `span_count` assignment into `resolve_subagent_links` after the sort, or set it again post-resolve.

### N2 — `resolve_subagent_links` is called for every touched_sid on every file ingest (low/perf)
Lines 291–294: after each `ingest_file` call, the loop walks `touched_sids = g.sessions.keys()` (i.e. the ENTIRE in-memory session set) and re-runs the resolver. That is O(total_sessions × dispatches_per_session) per file ingest. On `scan_root` over a large `~/.claude/projects/` it's effectively O(N²). The user's corpus is bounded (~hundreds), but each resolve is sync I/O: `load_dispatch_table` fopen, plus `load_meta_table` `read_dir` + per-meta `read_to_string` + `read_first_user_msg` jsonl scan. Suggest restricting the loop to `by_sid.keys()` (the sids actually touched by THIS file) — same correctness, much cheaper. Not blocking because cold-start is amortized and incremental tail re-ingest only touches one session anyway.

### N3 — Hook tail-scan picks "the last unmatched candidate", not "the oldest" (medium-low correctness)
`persist-dispatch.sh` lines 88–96: when there are multiple Agent/Task dispatches of the same `agent_type` outstanding (e.g. user runs two parallel `dev` sub-agents), the loop iterates candidates in transcript order and overwrites `TOOL_USE_ID` on every miss in `COMPLETED`, ending on the LAST unmatched candidate. The intuition for "last completed dispatch == newest unmatched" is reasonable for serial harness use, but for parallel-dispatch (which the harness explicitly supports per CLAUDE.md "dispatch two Dev subagents in parallel") this can attribute the wrong `tool_use_id` to the wrong child. Mitigation that's already in place: Layer 1 (parser-side `tool_use_id ↔ tool_result.tool_use_id`) is authoritative when the tool_result eventually lands, so any mis-attribution gets corrected. Document this in `03-tech.md § Known Limitations` if not already.

### N4 — Layer 5 always emits `ok:true` even when Layer 2's hook recorded `status:"error"` (low)
Spec § "Layer 5 always emits ok:true because failure detection from meta+jsonl alone is impossible (Layer 1's is_error and Layer 2's hook-recorded status remain authoritative)". But the current hook (line 110) hardcodes `STATUS="ok"` because the SubagentStop payload has no error signal — so Layer 2 never carries failure either. Net effect: Layer 5 hides genuinely-failed historical sub-agents as "done" when Layer 1 (the only authoritative failure path) didn't fire. The doc tradeoff is acceptable for the hotfix (the alternative is showing them as `stuck` which is the bug we're fixing), but worth a follow-up: have the hook tail-scan the parent transcript for the matching `tool_result.is_error` (it's already tail-scanning for tool_use_id) and write `status:"error"` accordingly.

### N5 — `read_first_user_msg` truncates to 1000 chars but the comment says 200 (cosmetic)
`session_index.rs` line 683 / 805 doc comment says "truncated to 200 chars", code at line 846 says `take(1000)`. The 1000-char key matches Layer 4's prompt key on line 457, so behavior is correct; just update the doc-comment to avoid future confusion.

### N6 — `find_child_jsonl` only checks one canonical path (low)
Line 651: looks for `<parent_jsonl_dir>/<sid>/subagents/<child_id>.jsonl`. If `child_id` lacks the `agent-` prefix or is some other id format Layer 2's hook captured (`agent_id` is sourced from the SubagentStop payload), the lookup misses and Layer 5 silently no-ops. Layer 3's `agent_id` derivation strips `.meta` from the file stem, so it's typically `agent-xxx`. Fine in practice but worth a defensive `.exists()` on a couple of variants if a future CC version changes the disk layout.

### N7 — `set -e` + `exit 0` philosophy in hook (cosmetic)
The hook's intent is "never block the harness on telemetry"; it correctly traps individual failures with `|| true` / `|| { … }` and ends with `exit 0`. But `set -e` at line 33 will still abort the script on an un-trapped failure between lines 36–67 (e.g. `INPUT=$(cat)` failing) — in which case the harness does see a non-zero exit. Consider dropping `set -e` since the script is already individually-trapped, or wrap critical sections explicitly. Low risk because the failures it would surface are unlikely.

### N8 — No visual-regression baseline for the new ✓/✕ glyph dot (carried-forward)
QA flagged this and deferred. Not blocking, but worth wiring `toHaveScreenshot()` for `role-card-dot[data-state="recently-finished"|"error"]` before the next visual change touches that surface.

## Spec ↔ Implementation alignment

| AC | Implementation | Test | Status |
|---|---|---|---|
| AC1 (tool_result → SubagentReturn) | `resolve_subagent_links` Layer 1 (lines 335–373) | `layer1_promotes_*` | ✅ |
| AC2 (is_error flag flow) | `parser.rs:174` + Layer 1 promote | `layer1_promotes_*_is_error` | ✅ |
| AC3 (deriveSubAgentStatus consumes) | unchanged TS, fed correctly now | existing vitest | ✅ |
| AC4 (60s heuristic last-resort) | unchanged TS | existing | ✅ |
| AC5 (real chip bar Done≥1) | iter2-01 hero | screenshot | ✅ |
| AC6 (hook wired) | settings.json + persist-dispatch.sh | dispatches.jsonl record 4 | ✅ |
| AC7 (Layer 2 primary join) | `load_dispatch_table` | `layer2_*` | ✅ |
| AC8 (Layer 3 fallback) | `load_meta_table` | `layer3_*` | ✅ |
| AC9 (graceful degradation) | early-returns + Option chains | `resolve_links_degrades_gracefully_*` | ✅ |
| AC10–AC12 (UI) | unchanged TS, fed correctly | screenshots | ✅ |
| AC13–AC17 (regressions) | unchanged code paths | 23 e2e + 724 vitest | ✅ |
| AC18–AC21 (real-shell) | iter2-01..06 | screenshots + dispatches.jsonl | ✅ |

No drift detected. The two layers added in iter-2 (Layer 4 content-equality, Layer 5 mtime synthesis) extend but do not contradict the spec's "layered fix" intent.

## Design system compliance

- ✓/✕ glyphs are decorative (`aria-hidden`), state is announced via aria-label (`done` / `failed` per Q-DEV-5). Good.
- New `.badge-glyph` rule lives in `App.css` instead of `replay.css` per Designer's sketch — Dev called this out in Known Limitations. Acceptable since `App.css` already hosts the `.badge*` family; co-location wins over file-of-origin.
- Color tokens: review of the diff shows no hardcoded hex values in the new CSS rules; reuses existing `--bg-panel` and the saturated state-color tokens already on `role-card-dot`. Good.

## Architecture impact

- Adds one new on-disk surface owned by us: `.claude/agent-viz-state/dispatches.jsonl`. Schema is documented in the hook header and `load_dispatch_table` parses defensively. No new IPC commands (Q-DEV-3 piggyback decision is correct — keeps the data plane single-flow).
- `resolve_subagent_links` is new logic mounted inside `ingest_file` under the same write lock. Atomicity is preserved.
- The parser/model now carries `tool_use_id` on `SubagentDispatch`. Wire-shape is backward compat (`skip_serializing_if`).
- Worth noting in `ARCHITECTURE.md` (Lead's job): a new "Layer 1–5 join cascade" concept now lives in `session_index.rs`. Future features that touch sub-agent resolution should extend the cascade rather than re-implementing.

## Test quality assessment

- Five new `layer1*` + Layer 2 + Layer 3 + Layer 5 (×3) cargo tests cover the happy path, error path, idempotency, the no-overwrite contract, and graceful-degradation. The Layer 5 mtime test uses `filetime::set_file_mtime` to backdate — appropriate use of the `filetime` crate to avoid `sleep`-based flakes.
- Negative test (`layer1_skips_promotion_when_no_dispatch_matches`) exercises the orphan path correctly.
- The graceful-degradation test (`resolve_links_degrades_gracefully_when_no_join_sources_exist`) asserts the parser-derived `agent_type:"agent"` survives — confirms AC9 fall-through.
- Gap: no test for parallel-dispatch hook attribution (N3). Add one when N3 is fixed.
- Gap: no test for Layer 4 content-equality match in isolation. Layer 4 is exercised implicitly via real-shell, but a focused unit test (`layer4_content_equality_resolves_when_layer3_misses`) would harden the cascade.
- Real-shell evidence is strong: `iter2-06-dispatches-jsonl-snapshot.txt` annotates the iter-1-broken vs. iter-2-fixed records side-by-side, which is the correct way to defend a hook fix.

## Recommendations for follow-up

These should land in `docs/ROADMAP.md` via PM:
1. **Hook should record Layer-1-equivalent `is_error` status** by also tail-scanning the parent transcript for `tool_result.tool_use_id == TOOL_USE_ID` and capturing `is_error`. Closes N4.
2. **Restrict resolver to `by_sid.keys()`** instead of all touched sids. Closes N2.
3. **Move `span_count` recomputation post-resolve.** Closes N1.
4. **Add Layer 4 isolated unit test + parallel-dispatch hook test** (N3).
5. **Visual-regression baselines for ✓/✕ dot states** (N8 / QA-flagged).
6. **Mtime-keyed cache for `dispatches.jsonl`** once it routinely exceeds ~10k lines (Dev-flagged in 03-tech).
7. **Reverse-recovery in Rust as a fallback to the hook** — if `dispatches.jsonl` is missing for a session whose parent transcript clearly carries the dispatch, the parser could synthesize the join from the same tail-scan logic the hook uses. Hardens against hook-disabled environments.
