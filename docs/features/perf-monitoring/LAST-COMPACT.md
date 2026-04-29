# Pre-compact snapshot — perf-monitoring

_Captured: 

This file was written by the PreCompact hook just before Lead's context
was compacted. The post-compact Lead session should read this first to
understand what was in flight.

## PIPELINE-STATE.json (snapshot)

```json
{
  "$schema_note": "Pipeline state for one feature. Lead writes after every phase transition.",
  "slug": "perf-monitoring",
  "brief": "下一个feature就是监控和优化perf,检测启动和切换page perf,还有如何优化,后续如何防止regression等等. 你持续安排和优化 (Build perf monitoring + optimization + regression-prevention. Cover cold-start + page/mode switch perf. Land both observability and a guard so future regressions are caught.)",
  "started_at": "2026-04-28T07:00:00Z",
  "status": "shipped",
  "current_iteration": 1,
  "current_phase": "shipped",
  "phases": {
    "pm": {
      "doc": "00-spec.md",
      "iterations": [
        {
          "n": 1,
          "status": "done",
          "started_at": "2026-04-28T07:00:00Z",
          "completed_at": "2026-04-28T07:30:00Z",
          "summary": "Three-layer perf system: (1) always-on coarse phase markers (Rust perf::emit_phase + TS perf.recordPhase), (2) on-demand Tracy fine-grain spans behind dev-profiling cargo feature + ?perf=hud overlay, (3) checked-in perf-budgets.json + Vitest harness fails CI on >10% p95 regression. Iter-1 includes mandatory baselining (AC18) — no arbitrary numbers. 5 competitors (VS Code telemetry, Lighthouse CI, CodSpeed, Sentry Perf, Tauri Tracy). 7 open questions (2 designer, 5 dev).",
          "retry_count": 0,
          "max_retries": 3
        }
      ]
    },
    "designer": {
      "doc": "02-design.md",
      "iterations": [
        {
          "n": 1,
          "status": "done",
          "started_at": "2026-04-28T08:00:00Z",
          "completed_at": "2026-04-28T08:30:00Z",
          "summary": "Confirmed PM HUD position (fixed bottom-right) but bumped font 8px→11px (8px unreadable at 2× DPI). Added ⌘⇧P toggle so HUD can be hidden for screenshots. Quake-r_speeds aesthetic — no DS chrome. 9 new tokens (--perf-hud-bg/fg/dim/good/ok/warn/bad/row-flash/--z-perf-hud), <PerfHud /> component. 3 ASCII sketches (idle/measuring/regression-flagged). RISK: phase-name vocab — Dev should cap at 24 chars to avoid truncation.",
          "retry_count": 0,
          "max_retries": 3
        }
      ]
    },
    "dev": {
      "doc": "03-tech.md",
      "iterations": [
        {"n": 1, "status": "done", "summary": "Layers 1+2 landed (recordPhase TS + perf.rs Rust + PerfHud + ⌘⇧P + Cargo dev-profiling). Layer-3 partial (perf-budgets.json + tests/perf.budget.test.ts unit only).", "retry_count": 0, "max_retries": 3},
        {"n": 2, "status": "done", "summary": "Layer-3 catch-up: tests/perf/{cold-start,mode-switch,session-switch}.bench.ts + scripts/synthesize-corpus.ts + bun run perf + .github/workflows/perf-guard.yml. AC6 retightened to 0.05ms median-of-7. AC11 routed to milestone-gate (jsdom noise floor).", "retry_count": 1, "max_retries": 3},
        {"n": 3, "status": "done", "summary": "4× #[tracing::instrument] decorators on session_index.scan_root, parser.parse_line, ipc.list_sessions, ipc.get_session_spans (caught by Reviewer iter-2).", "retry_count": 2, "max_retries": 3}
      ]
    },
    "qa": {
      "doc": "04-qa-report.md",
      "iterations": [
        {"n": 1, "status": "done", "summary": "PARTIAL — CRITICAL B-1 Layer-3 unshipped; Layers 1+2 PASS.", "retry_count": 0, "max_retries": 3},
        {"n": 2, "status": "done", "summary": "PASS — 33/33; Layer-3 CI guard real (bun run perf 13/13 deterministic).", "retry_count": 0, "max_retries": 3}
      ]
    },
    "reviewer": {
      "doc": "05-review.md",
      "iterations": [
        {"n": 2, "status": "done", "verdict": "REQUEST_CHANGES", "summary": "B-Reviewer-1: AC2 instrument decorators missing; QA marked PASS by inference.", "retry_count": 0, "max_retries": 3},
        {"n": 3, "status": "done", "verdict": "APPROVE_WITH_NITS", "summary": "All 4 decorators verified; N-Reviewer-3 (get_recent_spans also hot path) deferred.", "retry_count": 0, "max_retries": 3}
      ]
    }
  },
  "lead_decisions": [
    "User explicitly named two perf surfaces to instrument: cold-start (Tauri launch → first interactive paint) and page/mode switch (sidebar session pick + ⌘1/⌘2/⌘3 mode toggle). Per existing perf logs in App.tsx, granular checkpoints already exist; this feature should productize those into a real harness + budgets + CI guard.",
    "Regression prevention is in scope — explicit user ask. Implies an automated check (perf budget file + CI/precommit assertion) not just observability."
  ],
  "open_questions": [],
  "history": [
    {
      "agent": "unknown",
      "at": "2026-04-28T11:05:06Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-04-28T11:06:11Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-04-28T11:06:30Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-04-28T11:11:06Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-04-28T11:16:22Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-04-28T12:38:53Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-04-28T13:03:29Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-04-28T14:21:11Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-04-28T14:25:34Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-04-28T14:49:51Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-04-28T15:37:31Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-04-28T15:38:24Z",
      "handoff_logged": true
    }
  ],
  "ships": [
    {
      "iteration": 1,
      "shipped_at": "2026-04-28T16:00:00Z",
      "commit_sha": "b7b874a",
      "obsidian_digest": "/Users/mengxionghan/workspace/Private/docs/Projects/Agent-Viz/shipped/2026-04/perf-monitoring.md",
      "milestone_entry": "/Users/mengxionghan/workspace/agent-viz/docs/milestones/2026-04-28.md"
    }
  ]
}
```

## HANDOFFS.md (last 60 lines)

```markdown

---

## unknown @ 2026-04-28T11:06:30Z

(empty — subagent returned no text)

---

## unknown @ 2026-04-28T11:11:06Z

(empty — subagent returned no text)

---

## unknown @ 2026-04-28T11:16:22Z

(empty — subagent returned no text)

---

## unknown @ 2026-04-28T12:38:53Z

(empty — subagent returned no text)

---

## unknown @ 2026-04-28T13:03:29Z

(empty — subagent returned no text)

---

## unknown @ 2026-04-28T14:21:11Z

(empty — subagent returned no text)

---

## unknown @ 2026-04-28T14:25:34Z

(empty — subagent returned no text)

---

## unknown @ 2026-04-28T14:49:51Z

(empty — subagent returned no text)

---

## unknown @ 2026-04-28T15:37:31Z

(empty — subagent returned no text)

---

## unknown @ 2026-04-28T15:38:24Z

(empty — subagent returned no text)
```

## OPEN-QUESTIONS.md

# perf-monitoring — Open Questions

> PM, 2026-04-28. Items prefixed `Q-DEV` are for Dev to resolve in
> `03-tech.md`; `Q-DESIGN` for Designer in `02-design.md`. Append-only.

## Q-DEV-1 — Vitest harness: real Rust binary or TS port?

The regression guard needs to call into the parser. Two options:
- **A:** Spawn the real `agent-viz` Rust binary in a `child_process`,
  feed it the synthesized fixture path, parse stdout. True end-to-end
  timing. Adds a cargo build step to CI (~30 s).
- **B:** Reimplement the parser hot loop in TS, run inside Vitest
  directly. Faster CI; drift risk if Rust parser diverges.

**PM recommendation:** A. The honesty is worth the 30 s. Cache the
build artifact between CI runs.

## Q-DEV-2 — Initial baseline budgets

`perf-budgets.json` must ship with numbers, not placeholders. Iter-1
includes a **mandatory baselining task** (spec AC18): Dev runs the
harness on the user's actual ~/.claude/projects/ corpus, captures p95,
multiplies by 1.15 for slack. Budget for `cold-start.scan` is *known*
to be ~2.0 s on 776 sessions (per `docs/ARCHITECTURE.md` line 79); start
there and expand. All other phases need first measurement.

## Q-DEV-3 — Vitest harness too noisy?

If wall-clock in Vitest produces > 5% p95 variance run-to-run on the
same commit, our 10% regression threshold becomes meaningless. Mitigations
(in order):
1. Increase iterations from 30 to 100.
2. Add `aggregationMethod: median-of-3-of-7-runs` (pattern stolen from
   Lighthouse CI).
3. Warm up: discard the first 5 iterations.
4. As last resort, adopt CodSpeed (instruction-level sim eliminates
   jitter; cost: SaaS dep, see competitive analysis).

Decide after iter-1 baselining produces real variance numbers.

## Q-DEV-4 — Tracy port collision

If multiple `cargo tauri dev --features dev-profiling` instances run
concurrently, only one binds the Tracy port. Acceptable per PM. README
should note: "Quit other dev instances before profiling."

## Q-DESIGN-1 — PerfHud aesthetic

Two directions:
- **Inherit design system** (matches the rest of the app).
- **Deliberately bare** (8 px monospace, semi-transparent black) to
  signal "this is a dev tool, not part of the product."

PM recommends bare. Designer to confirm and produce a 1-screenshot
mock in `02-design.md`.

## Q-DESIGN-2 — HUD position and dismiss

Bottom-right by default. Should it be draggable? Dismissible to a
tiny pill? Iter-1 PM says: fixed position, not draggable, no dismiss
(the URL param IS the dismiss).

## Q-DEV-5 — Phase naming convention

Proposal: `<surface>.<step>` (e.g., `session-switch.ipc`,
`mode-switch.replay→overview`). Locked-down vocabulary so the HUD can
group consistently and `perf-budgets.json` keys are stable. Document
in `03-tech.md`.

## Resume protocol

1. Read `PIPELINE-STATE.json` for exact `current_phase`.
2. Read this file's HANDOFFS tail for the last subagent's verdict.
3. Read the current-phase doc (e.g. `03-tech.md` if Dev just finished).
4. Read `LEAD-SCRATCHPAD.md` for any pre-compact notes the previous Lead left.
5. Resume from `current_phase` — do NOT re-run completed phases.
