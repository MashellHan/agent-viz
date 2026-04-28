# perf-monitoring — Competitive Analysis

> Companion to `00-spec.md`. PM, 2026-04-28.
> Scope: dev-tool perf observability, in-app perf surfaces, and CI-time
> regression guards. Five direct competitors analyzed deeply, plus a
> short "noted but not deep" tail.

---

## Comparison matrix

Rows = capabilities our feature must / could provide. Columns = competitors
+ us (perf-monitoring iter-1).

| Capability | VS Code | Sentry Performance | CodSpeed | Lighthouse CI | Tauri + tracing-tracy | **agent-viz (us)** |
|---|---|---|---|---|---|---|
| Always-on coarse phase markers in shipped binary | Yes (renderer telemetry) | Yes (via SDK) | No (CI only) | No (CI only) | No (dev-only) | **Yes** |
| On-demand fine-grain profiling | Yes (CPU profile, "Show Running Extensions") | No (sampling only) | Instruction-level sim | Lighthouse trace | Yes (Tracy GUI) | **Yes (Tracy + HUD)** |
| In-app HUD / live overlay | Partial (Process Explorer) | No (web dashboard) | No | No | Tracy is external GUI | **Yes (`?perf=hud`)** |
| Cold-start instrumentation | Yes (extension activation timings) | Limited | Yes | Yes (FCP, TTI) | Yes via spans | **Yes (4 phases)** |
| Page/mode-switch instrumentation | Partial | Yes (route transactions) | No | No (single page audit) | Manual | **Yes** |
| Numeric budgets in CI | No (telemetry-only) | Alerts (not build-fail) | Yes (per-bench %) | Yes (`budget.json`) | No | **Yes (`perf-budgets.json`)** |
| Build-fail on regression | No | No | Yes | Yes | No | **Yes** |
| Local-first (no remote) | Telemetry opt-in | SaaS | SaaS | Self-host possible | Local | **Yes** |
| Open ring buffer "copy diagnostics" UX | No | No | No | No | No | **Yes (planned)** |
| Per-frame fps budgets | No | No | No | No | Yes (Tracy frame events) | Out of scope iter-1 |
| Memory budgets | No | Yes (limited) | Yes (Memory Instrument) | No | Yes via Tracy | Out of scope iter-1 |

Interpretation: every cell is a real product decision. The matrix is not
"feature checklist" — it documents who already shipped what so we don't
reinvent and can clearly state where we're new.

---

## Competitor 1 — VS Code (Microsoft)

**URL:** [Performance Profiling JavaScript](https://code.visualstudio.com/docs/nodejs/profiling) ·
[PerformanceError + unresponsive renderer telemetry (wiki)](https://github.com/microsoft/vscode/wiki/%5Bdev-perf%5D-PerformanceError-and-unresponsive-renderer-telemetry) ·
[Extension Performance Monitor (3rd-party)](https://marketplace.visualstudio.com/items?itemName=apertacodex.extension-performance-monitor)

**What they do well:**
- Per-extension activation cost measurement is shipped in the product
  ("Show Running Extensions" view). Users can see *which extension* added
  X ms to startup. The principle — surface the cost of each
  participant — is exactly what we want for our future
  per-feature breakdowns (anomaly-detector, catalog-skills-mcp).
- Internal telemetry captures **synthetic stacktraces from the profiler at
  the moment of unresponsive renderer events**. That's a great pattern:
  don't sample everywhere; sample **when it hurts**.
- The CPU profile collection workflow is one click — `console.profile()`
  drops a `.cpuprofile` that opens in the same VS Code instance with a
  flame view.

**What they do badly / miss:**
- No build-time regression guard. Performance issues are caught by
  telemetry post-ship, not by CI pre-merge. For VS Code's scale (millions
  of users) that math works; for us (one user dogfooding) it's far too
  late.
- "Show Running Extensions" lives in a hidden command palette entry. Most
  users never find it. We should make our HUD more discoverable.
- Per-extension blame is mostly Microsoft-internal; the public docs nudge
  extension authors to *self-report* via `@vscode/extension-telemetry` —
  no enforcement.

**What to steal:** the "stacktrace at the unresponsive moment" idea. If a
phase exceeds 2× its budget at runtime, we should capture the surrounding
spans. (Iter-2 candidate.)

**What to avoid:** their reliance on opt-in remote telemetry. Conflicts
with our local-first identity.

---

## Competitor 2 — Sentry Performance

**URL:** [Frontend Performance docs](https://docs.sentry.io/product/insights/frontend/) ·
[Endpoint Regression detection](https://docs.sentry.io/product/issues/issue-details/performance-issues/endpoint-regressions/) ·
[Transaction Summary (suspect spans)](https://docs.sentry.io/product/insights/overview/transaction-summary/)

**What they do well:**
- **Statistical regression detection on p95** is the right primitive. Sentry
  watches a transaction's p95 over a rolling window and fires a "regression
  issue" when the distribution shifts. We're doing a simpler version
  (CI fixed budget) but the principle of "compare today's p95 to a
  baseline, not a single sample" is exactly what `perf-budgets.json`
  encodes.
- "Suspect spans" UX — drill from a slow transaction down to the
  individual span that ate the time. Maps directly to our future
  HUD-→-Tracy drilldown.
- Transparent SDK overhead. Sentry publishes that the JS SDK adds
  ~5–15 ms to TTI. We should do the same with our `recordPhase` overhead
  budget (AC5–AC6).

**What they do badly / miss:**
- Build-fail on regression is **not** a Sentry feature. They alert
  post-deploy. For a desktop app shipped to one user (today) and 100s
  later, post-deploy is too late.
- "Performance budgets" is **not** a first-class concept in Sentry's
  product per the docs we read — you bolt it on with metric alerts.
  Lighthouse CI / CodSpeed are clearer here.
- SaaS pricing model is incompatible with local-first.

**What to steal:** the p95-not-mean discipline; the suspect-span drilldown
metaphor for the HUD's expand-row behavior.

**What to avoid:** anything requiring a remote endpoint.

---

## Competitor 3 — CodSpeed

**URL:** [CodSpeed product](https://codspeed.io/) ·
[CodSpeedHQ org (Rust + TS support)](https://github.com/CodSpeedHQ) ·
[Introducing CodSpeed: instruction-level benchmarking](https://codspeed.io/blog/introducing-codspeed) ·
[Marketplace action](https://github.com/marketplace/actions/codspeed-performance-analysis)

**What they do well:**
- **Instruction-level CPU simulation** sidesteps CI runner jitter — they
  detect changes < 1% reliably, hardware-agnostic. This is the gold
  standard for build-time perf assertions; the alternative (wall-clock
  in CI) routinely produces flaky budgets.
- First-class support for both **Rust (criterion adapter) and TS (Vitest
  / benchmark.js adapter)**. Our stack is exactly that pair.
- "Compare runs" in the PR review surface — every PR shows `+2.3% on
  parse_jsonl_file`. Reviewers can see perf impact next to the diff.
- Memory Instrument and Walltime instrument added in 2026
  (changelog) — the product is actively maturing, not a one-shot.

**What they do badly / miss:**
- SaaS. Free tier exists for OSS, paid for private repos.
- Instruction-level simulation is great for *deterministic, CPU-bound*
  benchmarks; less useful for IPC-bound workflows like ours where the
  Tauri bridge dominates many phases. They'd undercount IPC time.
- Adds a third-party CI dependency; if CodSpeed has an outage, our
  guard goes silent.

**What to steal:** the `perf` CI step pattern (same Action surface every
time); the PR-comment perf delta UX (we can roll our own with a tiny
script that diffs `perf-budgets.json` history).

**What to avoid (iter-1):** the SaaS dependency itself. Re-evaluate if
our Vitest harness proves too noisy (tracked in spec § 6 / OPEN-Q3).

---

## Competitor 4 — Lighthouse CI

**URL:** [Configuration docs](https://googlechrome.github.io/lighthouse-ci/docs/configuration.html) ·
[Performance Budgets with LHCI](https://unlighthouse.dev/learn-lighthouse/lighthouse-ci/budgets) ·
[lighthouse-ci on GitHub](https://github.com/GoogleChrome/lighthouse-ci) ·
[GoogleChrome/lighthouse #15203 (assertions vs budgets)](https://github.com/GoogleChrome/lighthouse/issues/15203)

**What they do well:**
- The **assertions-in-`lighthouserc.js`** model is the cleanest "checked-in
  budget" UX in the industry. `error` fails the build, `warn` doesn't.
  Our `perf-budgets.json` is directly modeled on this.
- `aggregationMethod: 'optimistic' | 'pessimistic' | 'median'` lets you
  pick how to handle multi-run samples. We'll need the same — pure p95
  is a start, but for tight budgets we may need `median-of-3-of-7-runs`.
- Multiple LHCI runs per PR with statistical aggregation handles CI
  jitter pragmatically — good fallback if instruction-level sim isn't
  available.

**What they do badly / miss:**
- Web-only. Lighthouse is a Chrome devtools surface; useless for a
  Tauri shell. We can borrow the *config shape* but can't use the tool.
- The legacy `budget.json` cannot assert on score-style audits (FCP,
  TTI) — only resource-size budgets. Their own community has been
  pushing to deprecate it (#15203). We avoid that fork by going
  straight to the assertion-style schema.
- Single-page audit only. No notion of "multi-page transition" budgets.

**What to steal:** the assertion grammar (`['error', { maxNumericValue }]`).
Iter-1 `perf-budgets.json` schema:
```json
{
  "phases": {
    "cold-start.scan": { "p95_ms": 2300, "iterations": 30,
      "baseline_commit": "<sha>", "level": "error" }
  }
}
```

**What to avoid:** trying to use Lighthouse itself. Wrong tool for a
desktop shell.

---

## Competitor 5 — Tauri + tracing-tracy

**URL:** [tracing-tracy docs.rs](https://docs.rs/tracing-tracy/latest/tracing_tracy/) ·
[tracing-subscriber docs.rs](https://docs.rs/tracing-subscriber) ·
[tauri-plugin-tracing crate](https://crates.io/crates/tauri-plugin-tracing) ·
[tauri-plugin-profiling (CPU flamegraphs)](https://crates.io/crates/tauri-plugin-profiling) ·
[nagisa/rust_tracy_client](https://github.com/nagisa/rust_tracy_client)

**What they do well:**
- Nanosecond-precision spans, remote-profilable (Tracy GUI on a separate
  machine). The standard for Rust async profiling.
- The `enable` Cargo feature gates ALL Tracy instrumentation behind a
  build flag — release builds carry zero overhead. This is exactly the
  dev-only profiling discipline we want.
- `#[tracing::instrument]` macro is one line per function — minimal
  ceremony.
- Composes cleanly with `tracing-subscriber`'s layer system: `fmt` layer
  for stdout + `tracy` layer for the GUI + (future) custom layer that
  pipes to our `perf::emit_phase` ring buffer. One instrumentation
  vocabulary, multiple sinks.

**What they do badly / miss:**
- Tracy is an external GUI — you must download and run it separately,
  with a network connection between Tracy and the app. Not user-friendly
  for end users; perfect for the dev path.
- "Tracy may broadcast discovery packets to the local network and expose
  the data it collects" (per docs.rs). HARD requirement to gate behind
  feature flag and never ship enabled.
- `tracing-tracy` only records span entries/exits, not arbitrary events.
  Limits what we can capture.
- `tauri-plugin-tracing` (third-party, single maintainer) bridges JS↔Rust
  log crates but is a much smaller community than `tracing` itself —
  we should NOT take that dep; just use `tracing` directly.

**What to steal:** the entire stack. `tracing` + `tracing-subscriber` +
`tracing-tracy` (feature-gated) is the exact Rust side of our spec.

**What to avoid:** `tauri-plugin-tracing` (small maintainer surface).
Build the IPC ourselves via the `get_perf_buffer` command.

---

## Tail (noted, not deep) — for future iters

- **Linear** ([Tuomas Artman, Local-First Conf "Building a synchronous
  experience with asynchronous data"](https://www.youtube.com/watch?v=bnOpm3a1fRE) ·
  [Scaling the Linear Sync Engine](https://linear.app/now/scaling-the-linear-sync-engine))
  — public talks emphasize 60 fps as a non-negotiable, in-memory object
  graph for instant UI, craft-as-product. No public per-budget framework
  documented; the *culture* is the lesson, not a tool.
- **Figma** — public engineering blog has design-side perf tools
  ([Performance Optimizer plugin](https://www.figma.com/community/plugin/1553042195396005088/performance-optimizer-diagnostics))
  but Figma's internal frontend perf instrumentation isn't publicly
  documented. Their "60 fps for everyone" public stance is the relevant
  signal.
- **`benchmark-action/github-action-benchmark`**
  ([Marketplace](https://github.com/marketplace/actions/continuous-benchmark)) — OSS alternative to CodSpeed
  that visualizes results on GitHub Pages and detects regressions vs
  the previous commit. Free, self-hosted-friendly. Plan B if our
  Vitest harness proves insufficient.
- **`web-vitals` (npm)** — Google's browser-side Core Web Vitals
  collector. Wrong shell (browser vs Tauri webview) but the API
  shape (`onLCP(cb)`, `onINP(cb)`) is a model for how callers should
  consume `src/perf/bus.ts`'s `subscribe`.
- **React DevTools Profiler** — every React app's first profiling tool.
  We don't need to replace it; our HUD complements it. Document in
  README that "for component-render profiling, install React DevTools."

---

## Differentiation — what makes us different

Three sentences:

1. **Local-first perf observability.** Every competitor in the comparison
   matrix either (a) ships data to a SaaS endpoint (Sentry, CodSpeed) or
   (b) requires a separate GUI to be useful (Tracy). Our HUD lives in
   the app, the data never leaves the device, and the "Copy JSON" button
   is the only off-device path — explicit and user-driven.

2. **Build-time guard tuned to a desktop Tauri shell.** Lighthouse CI
   speaks Chrome; CodSpeed speaks pure CPU benchmarks; Sentry speaks
   post-deploy alerts. Our `perf-budgets.json` + Vitest harness is the
   first regression guard purpose-built for the **Tauri 2 IPC + React 19
   + jsonl-parser** axis where our actual hot paths live.

3. **Per-feature attribution from day one.** Future agent-viz features
   (anomaly-detector, catalog-skills-mcp, session-compare) inherit
   instrumentation hooks because the perf bus is shipped before they
   are. We avoid VS Code's "self-report or we don't measure" trap.

If any of these three claims weaken (e.g., we adopt CodSpeed and break
local-first; or we never build the per-feature hooks), differentiation
collapses to "yet another perf tool." PM commits to revisiting at
iter-2 retro to confirm we haven't drifted.
