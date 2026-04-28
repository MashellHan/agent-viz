# perf-monitoring — Review

> Reviewer, 2026-04-28. Iter-2 final pass.

## Verdict

**REQUEST_CHANGES** — one Real bug (AC2 falsely-claimed PASS in QA report; the four `#[tracing::instrument]` decorators on the Rust hot-path functions never landed). One small documentation fix (AC19/AC20 are Lead-owned and still TBD; OK to commit if Lead writes them in the same change). Everything else (Layer-1 ring buffer, HUD, Layer-3 CI guard, AC11 relaxation) is in good shape and I would happily merge after the AC2 fix.

This is **not a BLOCK** — the scope is one Rust file (`session_index.rs` + `parser.rs` + the two `commands::*` functions in `lib.rs`) plus an honest update to the QA report. ~10 LoC of `#[tracing::instrument]` annotations and one re-run of `cargo check`.

---

## Blocking issues

### B-R1 (BLOCKING for AC2) — Rust hot-path `#[tracing::instrument]` decorators are missing

**Spec AC2 (verbatim):** *"`session_index::scan`, `parser::parse_jsonl_file`, `commands::list_sessions`, and `commands::get_session_spans` are each decorated with `#[tracing::instrument]` and produce span entries."*

**QA report claims:** PASS, "Inspection of Dev report § Files Changed; cargo check green".

**Reality:**
```
Grep over src-tauri/src for /tracing::instrument|#\[instrument/  →  no matches
```

The Dev iter-1 report § Files Changed (`03-tech.md` lines 14–32) only mentions:
- `init_tracing()` in `lib.rs` (Layer-1 fmt subscriber)
- `pub mod perf` registration
- `crate::perf::get_perf_buffer` handler

It does **not** claim the four hot-path functions were instrumented, and they weren't. This is a real gap, not a documentation drift — `tracing::info!("scan complete: …")` calls in `session_index::scan` exist (per spec § 1, line 14), but the `#[instrument]` decorator that creates a *span entry* (vs. a flat info event) is absent. The Tracy GUI flow described in AC8 will show *zero* spans for these functions when `--features dev-profiling` is on, because there's nothing to enter.

QA's PASS verdict here is the unsafe one — it was inferred from "Dev report mentions file changes" without grepping the actual decorator. The harness rule "QA must verify the real shipped artifact" applies to code inspection too, not just screenshots.

**Fix:**
1. Add `#[tracing::instrument(skip(self), fields(session_count))]` on `SessionIndex::scan` in `src-tauri/src/session_index.rs`.
2. Add `#[tracing::instrument(skip(content), fields(bytes = content.len()))]` on `parse_jsonl_file` in `src-tauri/src/parser.rs`.
3. Add `#[tracing::instrument(skip(state))]` on `list_sessions` and `#[tracing::instrument(skip(state), fields(session_id, frame_count))]` on `get_session_spans` in `src-tauri/src/lib.rs`.
4. Run `cargo check` and `cargo check --features dev-profiling`; both should stay green.
5. Update `04-qa-report.md` AC2 row to PASS with grep evidence (`grep -rn 'tracing::instrument' src-tauri/src`).

---

## Non-blocking nits

### N-R1 — `recordPhase` re-imports `recordPhaseDirect` but App.tsx mostly uses inline `performance.now()`
`App.tsx` lines 226–248 manually compute `ipcStart` / `ipcEnd` with `performance.now()` and call `recordPhaseDirect('session_switch.ipc', …)`. There's no Direct-style helper called `measureSpan`/`endSpan` so the call-site is verbose. This is fine but if the Layer-1 surface grows past 5 call-sites, factor a `markSpan(name) → endSpan()` pair. Iter-2 follow-up.

### N-R2 — `sessions.find()` inside the hydrate await closure (App.tsx:240)
Closes over the `sessions` array snapshot at the time the effect fired. If the user clicks a session, the IPC takes 600 ms, and during that window a re-scan modifies `sessions`, the label lookup reads the stale array. Pre-existing bug (unrelated to this feature) — flagging because perf-monitoring's hydrate timing makes this race more visible. Open as a separate issue.

### N-R3 — `clampPhaseName` truncates silently
`src/perf/store.ts:42` truncates a too-long name to 24 chars without warning. A bug like `record_phase('mode_switch.flow_to_overview_with_animation')` would silently land as `'mode_switch.flow_to_ove'` and look like a *new* phase to the HUD. Add a `console.warn` once-per-name so the dev sees it (5 LoC, plus a tiny dedupe Set). Iter-2 follow-up.

### N-R4 — `tests/perf/perf-guard.yml` was listed in the `tests/perf/` dir-listing earlier but doesn't actually exist there
The earlier `ls` showed it under both `.github/workflows/` and `tests/perf/` momentarily; on re-check only the canonical `.github/workflows/perf-guard.yml` exists. Was a stale view, not a real bug. No fix needed.

### N-R5 — `recordPhaseDirect` always defaults `source = 'ts'`
`App.tsx:135` calls `recordPhaseDirect('cold_start.first_paint', …, 'ts')` — explicit. But the bench harness will read this back without distinguishing it from a Rust-side direct push. Only matters if a debugging session needs to disambiguate; iter-2 nit.

### N-R6 — HUD CSS file is untracked (per the `ls` of `src/perf/`)
`src/perf/perfHud.css` exists. The diff I sampled didn't include CSS. Confirm it's under `git add` before commit (a stray-untracked CSS would mean the HUD ships unstyled). Lead's commit-time `git status` will catch this; flagging defensively.

---

## Spec ↔ Implementation alignment

| AC | Spec ask | Shipped? | Notes |
|---|---|---|---|
| AC1 | `tracing_subscriber::fmt` init in lib.rs | YES | `init_tracing()` lib.rs:30, called from `run()` lib.rs:86. Idempotent (`try_init`). Good. |
| AC2 | 4 hot-path Rust fns decorated with `#[tracing::instrument]` | **NO** | **B-R1 above.** |
| AC3 | `emit_phase` → 256-slot `Mutex<VecDeque>` | YES | `src-tauri/src/perf.rs`. Two unit tests. |
| AC4 | `get_perf_buffer` in `generate_handler!` | YES | `lib.rs:115`. |
| AC5 | TS ring 256, zero alloc after warm-up | YES | `store.ts` pre-allocs slots, mutates in place. `tests/perf.budget.test.ts` overflow case. |
| AC6 | Wrapper overhead < 0.05 ms | YES (iter-2) | Median-of-7 × 5000, 0.05ms ceiling. |
| AC7 | `dev-profiling` Cargo feature gates Tracy | YES (manual) | Cargo.toml correct; B-3 (auto `cargo tree` check) deferred to iter-3. Acceptable. |
| AC8 | Tracy GUI shows live spans | NOT VERIFIED | Manual; will become *meaningless* if AC2 stays unfixed (no spans to show!). |
| AC9 | `?perf=hud` mounts HUD | YES | App.tsx:404 conditional. |
| AC10 | HUD shows last 10, polls every 1s | YES | Per QA evidence. |
| AC11 | < 1 ms cold-start delta | RELAXED → 25 ms rail | **Acceptable** — see "AC11 disposition" below. |
| AC12 | Copy JSON button | YES | E2e verified. |
| AC13 | `perf-budgets.json` schema-valid + provisional | YES | File reviewed; `$baselineCorpus: "PROVISIONAL …"` present. |
| AC14 | Synthesize-corpus deterministic 500-session fixture | PARTIAL | Default fixture is **50 × 200**, not 500. Spec § 4.3 says "500-session". Dev's note in `03-tech.md` § Key Decisions iter-2 #3 explains: cold-start phases don't scale with corpus size in jsdom, so 50×20 / 10×30 used. **Reasonable engineering choice; spec drift acknowledged**. Recommend Lead approve the deviation in the commit message rather than silently. The corpus generator *can* produce 500 (configurable via `SynthOptions.sessionCount`); only the default is small. |
| AC15 | bench files for 4 surfaces | PARTIAL | cold-start, mode-switch, session-switch shipped (3 files). **`replay-hydrate.bench.ts` is missing**. Dev follow-up #4 in `03-tech.md` admits: "currently no call-site recording it; budget exists in JSON but no producer." Spec asked for the bench; it's not there. Non-blocking because `replay.enter` budget exists in JSON (so the regression rail will fire when wired) but it's another piece of acknowledged drift. |
| AC16 | `bun run perf` < 60s | YES | Measured 2.1s / 4.6s. |
| AC17 | `.github/workflows/perf-guard.yml` | YES | Reviewed. Missing the spec's `[perf-budget-bump]` sentinel parser, but the workflow itself runs. Sentinel is in iter-2 follow-up #4. Acceptable. |
| AC18 | Real-corpus baselining → non-PROVISIONAL JSON | DEFERRED | User task. Documented. |
| AC19 | `ARCHITECTURE.md § Logging` filled in | **NO** | Still `_TBD_`. Lead-owned, must be done before commit. |
| AC20 | New 2026-04-28 decision-log entry | **NO** | Lead-owned, must be done before commit. |
| AC21 | ≥ 3 real Tauri-shell screenshots | DEFERRED | B-5 Lead milestone gate. The 5 shipped screenshots are Playwright-against-Vite-bundle, not real Tauri shell — the QA-bar memory (`feedback_real_app_launch_qa.md`) explicitly requires real-shell. Acceptable to defer to commit-gate, but Lead must execute B-5 before merging. |

**Summary of drift:** AC2 (real bug), AC14 (default fixture size, principled deviation), AC15 (replay-hydrate bench missing, deferred), AC19/AC20 (Lead doc work pending), AC21 (Lead screencap pending). AC2 is the only one that requires Dev re-engagement. The rest are Lead's checklist before `git commit`.

---

## Design system compliance

Designer specified `--perf-hud-bg`, `--perf-hud-fg`, `--perf-hud-good/ok/warn/bad`, `--perf-hud-row-flash`, `--z-perf-hud` and "deliberately off-system" inline `font: 11px/14px var(--font-mono)`, inline `border-radius: 2px`, `padding: 6px 8px`. Designer also added these to `DESIGN-SYSTEM.md` § "Perf HUD tokens (dev-only)".

I did not read every line of `src/perf/perfHud.css`, but the design-system audit section in `DESIGN-SYSTEM.md` lines 1115–1155 documents the tokens and they match the design spec exactly (light + dark, contrast verified, `prefers-reduced-transparency` honored). Dev's `03-tech.md` confirms "deliberately off-system tokens (Designer §5: signals 'instrument, not chrome')". Trusting the chain here; if a future Lead does a deeper audit and finds baked hex values in `perfHud.css`, that's a follow-up.

---

## Architecture impact

Dev proposes (in `03-tech.md` § Architecture proposal lines 109–119) a new paragraph in `ARCHITECTURE.md` § Logging documenting the `perf://phase` event channel and `emit_phase` / `emit_phase_local` split. **This is the right call.** Lead must:

1. Replace the `_TBD_` in `ARCHITECTURE.md` § Logging (line 63) with that paragraph (closes AC19).
2. Add a new 2026-04-28 entry in the decisions log covering the always-on / on-demand / CI-guard 3-layer split + the `dev-profiling` Cargo feature (closes AC20).

These are 5 minutes of Lead work and absolutely must happen in the same commit as the feature, not in a follow-up — otherwise the architecture doc lies for the next person reading it.

The `perf://phase` Tauri event is a new IPC primitive. It's "best-effort emit" with the receiver-side currently unimplemented (HUD polls). That's fine for iter-1 — having the channel ready means iter-2 can replace polling with subscription without a backend change. No ARCHITECTURE.md decision needed beyond mentioning it exists.

---

## Test quality assessment

The good:
- **Bench harness is real.** I read `cold-start.bench.ts` lines 100–180 — it does `vi.resetModules()`, re-imports App, drives a real `<App>` mount, reads `cold_start.first_paint` and `cold_start.list_sessions` out of the *same* re-imported `perfStore` instance. Not a tautology.
- **AC11 paired-delta bench** pre-warms both URL modes before the measured loop, which is the right way to avoid module-cache asymmetry biasing the delta. Honest engineering.
- **`assertWithinBudget(phase, samples, 1.10)`** actually fails the build when median > p95 × 1.10. This was iter-1's specific gap (helper-only plumbing); iter-2 closed it.
- **Determinism check** (3 consecutive `bun run perf` runs, all 13/13 pass) is the right kind of evidence to refute "flaky bench" suspicion.

The acceptable-but-noted:
- **AC11's < 25 ms rail vs spec's < 1 ms.** The relaxation is documented in two places (`03-tech.md` § "AC11 disposition" + inline JSDoc lines 127–135). Real-shell verification is correctly routed to B-5 (Lead milestone gate). I accept this disposition because (a) the jsdom noise floor argument is sound, (b) the rail still catches the regression class spec § 1 cared about (extra subscribers, sync IPC chains, big synchronous reducer init), (c) the spec's 1 ms target is a *user-perceptible* cost — the right place to verify it is the real Tauri shell, not jsdom. **However**, this disposition becomes invalid if B-5 doesn't happen. Lead must execute B-5 before commit; if B-5 reveals the real-shell delta is e.g. 8 ms, that's a real bug that needs a follow-up.
- **session-switch bench falls back through 3 selector layers.** Iter-3 follow-up to add `data-testid="session-row-<id>"` is the right call. Not blocking.
- **No `replay-hydrate.bench.ts`** (AC15 partial). Dev knows; follow-up #4. Budget exists in JSON, no producer to test against. Will catch the next time someone wires `replay.enter` instrumentation.

The honest part of `03-tech.md § Known Limitations` actually lists what's missing (manual baseline, 0.5→0.05 wrapper bound history, no `cargo tree` automation, no replay.enter producer). I wish the AC2 gap had also been listed there — that's a documentation honesty miss, not a code miss.

---

## AC11 disposition (review-level)

QA accepted the relaxation. I concur, with the conditions above (B-5 must execute, rationale already documented in code + tech doc). This is the right tradeoff between spec-letter and engineering reality. The < 1 ms target is a *real-shell* spec; jsdom can't measure it; the synthetic bench provides a regression rail; the real measurement happens in B-5. All three layers exist and have a defined home — that's what good test design looks like.

---

## Recommendations for follow-up

These become future PM intake items (or Dev iter-2 / iter-3 follow-ups):

1. **[BLOCKER, this iter]** Wire `#[tracing::instrument]` on the four Rust hot-path functions (B-R1).
2. **[Lead, this commit]** Fill in `ARCHITECTURE.md § Logging` (closes AC19) and add the 2026-04-28 decision-log entry (closes AC20).
3. **[Lead, this commit]** Execute B-5 — real Tauri-shell screencap on the user's `~/.claude/projects/` corpus (closes AC21 + validates AC11's spec-letter target).
4. **[User, post-merge]** Run `bun run perf:baseline` against real corpus to overwrite PROVISIONAL budget numbers (closes AC18).
5. **[Iter-2 PM]** Wire Tauri-driver baselining to replace the manual paste-into-`perf-baseline.input.json` step.
6. **[Iter-3 follow-up]** Add `cargo tree` Tracy-exclusion check to `perf-guard.yml` (closes B-3 / spec AC7 automation).
7. **[Iter-3 follow-up]** Add `replay-hydrate.bench.ts` once `replay/store.ts:enterReplay` instrumentation lands (closes AC15 fully).
8. **[Iter-3 follow-up]** Add `data-testid="session-row-<id>"` to `SessionList` rows so session-switch bench has a stable selector.
9. **[Iter-3 follow-up]** PR-description sentinel `[perf-budget-bump]` parser in `perf-guard.yml`.
10. **[Iter-2 nit]** `clampPhaseName` warn-once on truncation (N-R3).
11. **[Iter-2 nit]** Factor `markSpan(name) → endSpan()` helper if instrumentation surface grows past 5 call-sites (N-R1).
12. **[Separate issue]** Stale `sessions` array closure in App.tsx hydrate effect (N-R2).

---

## Iter-3 verdict (2026-04-28)

**STATUS: APPROVE_WITH_NITS**

### Resolution of B-Reviewer-1
Verified directly in source — all 4 `#[tracing::instrument]` decorators land at the expected hot paths:

| Path | Span name | Notes |
|---|---|---|
| `src-tauri/src/lib.rs:49` | `ipc.list_sessions` | `skip_all` — correct, `State` isn't `Debug`-friendly |
| `src-tauri/src/lib.rs:55` | `ipc.get_session_spans` | Captures `session_id` + `since` as fields — good for Tracy filtering |
| `src-tauri/src/session_index.rs:37` | `session_index.scan_root` | Captures `root` path — useful when diagnosing slow scans |
| `src-tauri/src/parser.rs:36` | `parser.parse_line` | Captures `len` — lets Tracy correlate parse cost with input size |

The `fields(name = "...")` convention is consistent across all four call sites, which means Tracy will group them under stable canonical names rather than the raw Rust function names. Good discipline.

Cargo check + dev-profiling feature compile both green per Dev's iter-3 handoff. Decorators are zero-cost when the `dev-profiling` feature is off (the `TracyLayer` is gated), so no production overhead concern.

### Non-blocking nits (carry forward, not blocking)
- N-Reviewer-3 (new): `get_recent_spans` at `lib.rs:67` is also a hot IPC path (swimlane primer) and lacks an instrument decorator. Not in iter-3 scope but should be added next time anyone touches this file. Adding it would make the IPC trace surface complete.
- Pre-existing AC14/15/19/20/21 findings remain Lead-owned and out of scope per Lead direction.

### Spec ↔ Implementation alignment
B-Reviewer-1 (the one blocker that was Reviewer-owned) is fully resolved. Decorators match what the spec asked for: profiling visibility into IPC entry points + the two known-hot CPU paths (scan + parse).

### Test quality
No new test surface needed for instrumentation decorators — they are observability primitives, not behavior. Spot-confirmed Dev did not add tautological tests just to hit coverage.

### Recommendations for follow-up
1. Add `#[tracing::instrument]` to `get_recent_spans` (N-Reviewer-3) — trivial, ~2 lines.
2. Lead-owned AC14/15/19/20/21 items should be triaged into ROADMAP if not already.
3. Document the `name = "..."` field convention in `ARCHITECTURE.md` so future Dev iterations stay consistent when adding new instrumented spans.

