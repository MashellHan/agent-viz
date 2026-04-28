# perf-monitoring — v0.4.2 cross-cutting

> Status: DRAFT (PM, 2026-04-28). Iter-1.
> Owner-ish hint: cross-cutting (Rust + TS + CI). Touches `src-tauri/src/lib.rs`,
> `src-tauri/src/session_index.rs`, `src/App.tsx`, `src/replay/store.ts`,
> a new `src/perf/` module, a new `src-tauri/src/perf/` module, and a new
> `tests/perf/` harness. Complexity: M.

---

## 1. Problem

Today the app has effectively **zero structured perf telemetry**:

- `Cargo.toml` line 34 imports `tracing = "0.1"`, but no `tracing-subscriber` is
  configured. The two `tracing::warn!` calls in `src-tauri/src/watcher.rs` and the
  `tracing::info!` in `src-tauri/src/lib.rs:75` write to /dev/null at runtime.
- The frontend has exactly three `performance.now()` call sites
  (`src/replay/flow/useFlowCamera.ts:52`, `src/replay/dagreLayout.ts:398`,
  `src/replay/store.ts:471` — the rAF play loop). None of them aggregate, none of
  them surface anywhere.
- `src/App.tsx`'s hydrate effect (lines 176–195) — the user-visible "I switched
  session, now I wait" path — has no markers at all. Same for the
  `partitionSessionsByTab` + `titleFor` derivation (lines 261–284) which walks
  all 776 sessions × hydrated frames on every sidebar render.
- The user reports lag verbatim in: **session switching, mode toggling
  (⌘1/⌘2/⌘3), swimlane scroll, large-corpus hydrate**. Today the only debug
  tool is "open Activity Monitor and feel it."

The `session-foundation` decision log (`docs/ARCHITECTURE.md` line 79) already
warns: *"Headroom is thin — next feature should adopt parallel scan (rayon
par_iter over WalkDir) before adding more work to the cold path."* That headroom
warning has gone uncollected because no one is measuring.

**Cost of not solving:** Every future feature (anomaly-detector, catalog-skills-mcp,
session-compare opening two replay canvases) silently taxes the cold path. The
"local-first AND fast" positioning vs. claude-trace-replay / agents-observe is
the product's structural differentiator; it dies the first time a user opens the
app on a 2000-session corpus and waits 6 seconds.

## 2. Goals

This is a single-feature 3-layer stack. Each layer ships in iter-1.

1. **Always-on coarse instrumentation** (low overhead, ships in release builds).
   Records phase-level durations for cold-start, mode-switch, session-switch,
   replay hydrate. Buffered in-memory; never written to disk; never shipped over
   the network (local-first).
2. **On-demand fine-grain profiling** (dev-only, gated by feature flag). Tracy
   integration via `tracing-tracy` for span-level Rust profiling; React Profiler
   integration on the frontend; `?perf=hud` URL param to mount a corner overlay
   that prints the last 10 phase durations in real time.
3. **Numeric budget assertions** in CI. A checked-in `perf-budgets.json` defines
   per-phase p50/p95 ceilings. A Vitest harness loads a synthesized 500-session
   fixture, drives the same code paths the app drives at startup, and asserts
   each phase stays under budget. Fails the build on regression.

**Non-goal:** GPU profiling, network profiling (no network), bundle-size
analysis (separate concern, future feature). Per-frame fps profiling for
animations is dev-mode-only (the rAF tick already has `performance.now()`; we
will surface its delta variance through the HUD but not budget-enforce it
in iter-1 — see "Out of scope").

## 3. User & Use Case

**Primary persona:** the user himself, dogfooding agent-viz on a 776-session /
394 MB corpus. Today he switches sessions and feels lag; he can't tell whether
it's IPC, parsing, React commit, or layout. After iter-1, he opens
`?perf=hud`, switches a session, and sees: `hydrate: ipc=420ms parse=180ms
react-commit=95ms total=702ms`. He knows where to look.

**Secondary persona:** Dev (the harness role). On every commit, CI runs the
synthesized-corpus harness; if `cold-start.scan.p95` jumps from 2.0 s to 2.6 s
because someone added a `JSON.parse` in the hot loop, the build fails with a
diff against the committed budget. Dev is forced to either justify the budget
bump (with a PR comment) or fix the regression.

**Tertiary (future) persona:** an external user filing a "agent-viz feels slow
on my 1500-session corpus" issue. They run the app with `?perf=hud&export=json`,
copy the JSON, paste it into the issue. Dev has actionable data without a
remote-debug session. (This is iter-2 territory; iter-1 surfaces the data,
iter-2 wires the export path.)

## 4. Proposed Behavior

### 4.1 Rust side — `src-tauri/src/perf/`

A new module with three pieces:

1. **Subscriber init** in `src-tauri/src/lib.rs`, before `tauri::Builder`:
   ```rust
   tracing_subscriber::registry()
       .with(tracing_subscriber::EnvFilter::from_default_env()
           .add_directive("agent_viz_lib=info".parse().unwrap()))
       .with(tracing_subscriber::fmt::layer().with_target(false))
       #[cfg(feature = "dev-profiling")]
       .with(tracing_tracy::TracyLayer::default())
       .init();
   ```
   `tracing-tracy` is gated behind a Cargo feature so release builds carry zero
   Tracy overhead. `cargo tauri dev --features dev-profiling` enables the live
   Tracy connection.

2. **Phase spans** instrumenting the cold path:
   - `session_index::scan` → `#[tracing::instrument(skip(self), fields(session_count))]`
   - `parser::parse_jsonl_file` → `#[tracing::instrument(skip(content), fields(bytes = content.len()))]`
   - `commands::list_sessions` → `#[tracing::instrument]`
   - `commands::get_session_spans` → `#[tracing::instrument(fields(session_id, frame_count))]`

3. **Phase emitter** — a tiny `perf::emit_phase(name, duration_ms, meta)` that
   appends to a bounded `RingBuffer<PerfEvent>` (capacity 256) under
   `parking_lot::Mutex`, plus a Tauri command `get_perf_buffer() -> Vec<PerfEvent>`
   the frontend HUD calls every 1 s.

### 4.2 Frontend side — `src/perf/`

A new module with four pieces:

1. **`bus.ts`** — `recordPhase(name: string, ms: number, meta?: object)` writes
   to a bounded ring buffer (capacity 256). `subscribe(cb)` lets the HUD listen.
   Zero allocations on the hot path (re-uses preallocated `PerfEvent` slots).

2. **`measure.ts`** — `async measure<T>(name, fn): Promise<T>` wraps a promise
   with `performance.now()` and emits to `bus`. Sync variant `measureSync`.

3. **Instrumentation** at the four user-visible inflection points:
   - `App.tsx` cold mount → `cold-start.first-paint` (mount time)
   - `App.tsx` hydrate effect (lines 176–195) → `session-switch.{ipc,sort,hydrate-store,react-commit,total}`
   - `App.tsx` mode-switch (⌘1/⌘2/⌘3 handler, lines 130–145) → `mode-switch.{prev→next}`
   - `replay/store.ts` `enterReplay` → `replay.enter.{sortSpans,setState}` (already has cache short-circuit; we measure both branches)

4. **`PerfHud.tsx`** — fixed-position bottom-right overlay, mounted only when
   `?perf=hud` is in the URL. Renders the last 10 phase events in a `<table>`
   with kind, ms, and a thin sparkline of the last 60 samples per phase. Pulls
   Rust events via `invoke('get_perf_buffer')` every 1 s and merges them.

### 4.3 Regression guard — `tests/perf/`

A Vitest suite (NOT Playwright — see § 6 for justification):

- `tests/perf/fixtures/synthesize-corpus.ts` — generates an in-memory
  500-session / 50k-span corpus matching the parser's wire format. Runs once
  per suite, cached by hash.
- `tests/perf/cold-start.bench.ts` — drives the parser's `parse_jsonl_file`
  via the Rust→TS contract (using `node-test` running the actual Rust binary
  in a `child_process`, OR — fallback — exercising a pure-TS reimplementation
  of the same hot loop seeded with the same fixture). Asserts `parse.p95 ≤ X`,
  `scan.p95 ≤ Y` against the budget JSON.
- `tests/perf/mode-switch.bench.ts` — mounts `<App>` in jsdom with the fixture
  loaded into the replay store, simulates ⌘1→⌘3→⌘1, asserts
  `mode-switch.p95 ≤ Z`.
- `tests/perf/session-switch.bench.ts` — same harness, switches selected
  session 50 times, asserts hydrate phases against budget.

Budgets live in `perf-budgets.json` at repo root. Each entry has `p50_ms`,
`p95_ms`, `iterations`, and a `baseline_commit` field so a PR that legitimately
moves a budget must update both number and `baseline_commit`. CI rejects any
budget edit unless the PR description contains `[perf-budget-bump]`.

## 5. Acceptance Criteria

### Layer 1 — Always-on instrumentation
- [ ] AC1. `tracing_subscriber::fmt` layer initialized in `src-tauri/src/lib.rs`
  before `tauri::Builder`. `tracing::info!("scan complete: {} sessions", n)`
  produces visible stdout output in `cargo tauri dev`.
- [ ] AC2. `session_index::scan`, `parser::parse_jsonl_file`,
  `commands::list_sessions`, and `commands::get_session_spans` are each
  decorated with `#[tracing::instrument]` and produce span entries.
- [ ] AC3. `src-tauri/src/perf/mod.rs` exports `emit_phase(&str, f64, serde_json::Value)`
  that writes into a 256-slot `parking_lot::Mutex<VecDeque<PerfEvent>>`.
- [ ] AC4. `get_perf_buffer` Tauri command returns the buffer as a
  `Vec<PerfEvent>` and is wired into `tauri::generate_handler!`.
- [ ] AC5. `src/perf/bus.ts` provides `recordPhase` + `subscribe`; ring buffer
  capacity 256; zero allocations after first 256 events (verified by a
  unit test that runs 10 000 emits and checks `gc-stats` allocations stay flat).
- [ ] AC6. `src/perf/measure.ts` `measure` and `measureSync` instrument
  promises and sync funcs; total wrapper overhead < 0.05 ms per call
  (asserted in unit test, average of 10 000 calls).

### Layer 2 — On-demand profiling
- [ ] AC7. `Cargo.toml` declares a `dev-profiling` feature gating
  `tracing-tracy`. `cargo build --features dev-profiling` succeeds.
  `cargo build` (no feature) does NOT pull `tracing-tracy` into the binary
  (verified by `cargo tree --no-default-features`).
- [ ] AC8. `cargo tauri dev --features dev-profiling` allows a Tracy GUI to
  connect over the default port and shows live spans for the four
  instrumented Rust functions.
- [ ] AC9. `?perf=hud` URL param mounts `<PerfHud />` in fixed bottom-right
  position. Without the param, `PerfHud` is not in the React tree.
- [ ] AC10. PerfHud renders the last 10 phase events from the unified
  (Rust + TS) perf bus. Auto-refreshes every 1 s. Pull from Rust uses
  `invoke('get_perf_buffer')`.
- [ ] AC11. `?perf=hud` adds < 1 ms to cold-start (asserted by the
  cold-start regression test in two configurations).
- [ ] AC12. PerfHud has a "Copy JSON" button that puts the full ring buffer
  on the clipboard.

### Layer 3 — Numeric budgets and CI guard
- [ ] AC13. `perf-budgets.json` exists at repo root, schema-validated by a
  TS type. Initial budgets MARKED `"provisional": true` and accompanied by
  a `baseline_commit: "TBD-iter-1-baseline"` placeholder.
- [ ] AC14. `tests/perf/fixtures/synthesize-corpus.ts` generates a
  deterministic 500-session corpus. Hash-cached so CI runs in < 5 s after
  first build.
- [ ] AC15. `tests/perf/*.bench.ts` Vitest suites exist for cold-start, mode-
  switch, session-switch, replay-hydrate. Each runs ≥ 30 iterations to
  produce p50 + p95.
- [ ] AC16. `bun run perf` runs the full perf harness locally in < 60 s
  on M-series Apple Silicon.
- [ ] AC17. CI workflow `.github/workflows/perf-guard.yml` runs `bun run perf`
  on every PR. Build fails on any p95 regression > 10% vs `perf-budgets.json`,
  unless the PR description contains `[perf-budget-bump]` AND the same PR
  modifies `perf-budgets.json` with a justification comment in
  `# baseline_commit_rationale: <text>`.
- [ ] AC18. Iter-1 baselining task: Dev runs the harness on the real
  ~/.claude/projects/ corpus once, captures observed p95, multiplies by 1.15
  for slack, writes to `perf-budgets.json`, flips `provisional: false`, and
  records the commit hash in `baseline_commit`. THIS IS A REQUIRED PHASE OF
  ITER-1 — not a follow-up.

### Cross-cutting
- [ ] AC19. `docs/ARCHITECTURE.md` § Logging is filled in with the
  `tracing` + `tracing-subscriber` decision, replacing today's `_TBD_`.
- [ ] AC20. `docs/ARCHITECTURE.md` decisions log gets a new entry dated
  2026-04-28 covering the always-on / on-demand / CI-guard split and the
  dev-profiling Cargo feature.
- [ ] AC21. The QA bar codified in
  `~/.claude/projects/-Users-mengxionghan-workspace-agent-viz/memory/feedback_real_app_launch_qa.md`
  applies: PerfHud is screenshotted from a real Tauri-shell launch (not
  jsdom) on the user's actual ~/.claude/projects/ corpus. ≥ 3 screenshots:
  cold-start frame, post-hydrate frame, mid-mode-switch frame.

## 6. Regression-prevention mechanism — choice and justification

Three options were considered:

| Option | Pro | Con | Verdict |
|---|---|---|---|
| Vitest synthesized harness | Deterministic fixture, ms-precision possible in jsdom + Node `perf_hooks`, cheap to run on every PR (< 60 s), no flake from real I/O timing | Requires a synthesized fixture; pure-TS reimplementation of Rust hot loop is a maintenance liability if used | **CHOSEN** |
| Playwright e2e timing assertions | Tests the real app shell | Playwright/jsdom screenshots already proved unreliable (see `feedback_real_app_launch_qa.md`); ms-precision timing in a real browser-window has too much variance for tight budgets; CI runner CPU jitter blows p95 | Rejected |
| Pre-commit hook | Catches regressions earliest | Too slow (would block every commit by 30+ s); developers will `--no-verify` and the guard becomes ceremonial | Rejected |

CodSpeed-style instruction-level benchmarking ([CodSpeed docs](https://codspeed.io/blog/introducing-codspeed))
was considered — it solves the runner-jitter problem by simulating CPU
instructions rather than wall-clock — but adds a paid SaaS dependency for an
app whose entire identity is local-first. Defer to "consider if Vitest harness
proves too noisy"; track in `OPEN-QUESTIONS.md` Q3.

The Vitest harness lives in `tests/perf/`. CI runs it via a dedicated
`.github/workflows/perf-guard.yml` so the regular test workflow's cache /
parallelism doesn't interfere with timing.

## 7. Out of Scope

- **Per-frame fps budgets** for animations (rAF tick variance, particle
  motion). The HUD will surface them; CI will not assert. Reason: too noisy
  in jsdom, and the swimlane retire already eliminated the worst offender.
  Revisit when anomaly-detector adds animated overlays.
- **Tracy GUI shipped to users.** Tracy is dev-feature-gated. End users get
  the in-app HUD only.
- **Memory profiling.** This iter is wall-clock only. Heap profiling tracked
  as a future feature; CodSpeed's Memory Instrument is the reference if/when
  we tackle it.
- **Network profiling.** No network in agent-viz; the entire data plane is
  local fs + IPC.
- **Bundle-size budgets.** Separate concern; will live in a future
  `bundle-size-guard` feature using `vite-bundle-visualizer` + a budget
  in `package.json`.
- **Telemetry export to a remote endpoint.** Local-first is non-negotiable.
  All perf data stays in the user's process. The "Copy JSON" button is the
  only path off-device, and it requires explicit user action.

## 8. Open Questions

Tracked in detail in `OPEN-QUESTIONS.md`. Highlights:

- **Q-DEV-1:** Should the Vitest harness call the real Rust binary via
  `child_process` (true end-to-end timing, but adds a build step to CI) or
  exercise a TS-port of the parser (drift risk)? PM recommendation:
  child_process; the build step is ~30 s and worth it for honesty.
- **Q-DEV-2:** What's the baseline budget for `mode-switch` p95 with cache
  hit? No prior data. Iter-1 baselining task (AC18) answers this; before
  that, all numbers in `perf-budgets.json` are placeholders.
- **Q-DESIGN-1:** PerfHud styling — does it inherit the design system or
  use a deliberately bare aesthetic to signal "dev-only"? PM recommends
  bare (8 px monospace, semi-transparent black background); Designer to
  confirm in `02-design.md`.
- **Q-DEV-3:** Tracy port collision in dev: if multiple agent-viz dev
  instances run simultaneously, only one binds the Tracy port. Acceptable?
  PM: yes, document in README and move on.

## 9. Priority

**P0 — Now / v0.4.2.** Slots in alongside the existing P0 trio
(swimlane-live-view, replay-node-graph iter-3, session-agent-detail). Does
not bump anything; runs in parallel because the touched files (`lib.rs`,
`App.tsx` instrumentation hooks, new `src/perf/` and `tests/perf/` modules)
have minimal overlap with the in-flight feature work.

**Reasoning:** Every Now feature in the queue (replay-node-graph iter-3,
session-agent-detail) touches the hot paths this feature instruments. Landing
perf-monitoring AFTER them means we baseline against a moving target;
landing it CONCURRENTLY means each feature inherits the budget guard from
day one. The user's dogfood lag complaints are also a P0 demand signal —
delaying this to v0.5 means another month of "I open the app and feel it."
