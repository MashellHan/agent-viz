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
  "status": "in_progress",
  "current_iteration": 1,
  "current_phase": "pm",
  "phases": {
    "pm":       { "doc": "00-spec.md",      "iterations": [{ "n": 1, "status": "in_progress", "started_at": "2026-04-28T07:00:00Z", "summary": "", "retry_count": 0, "max_retries": 3 }] },
    "designer": { "doc": "02-design.md",    "iterations": [] },
    "dev":      { "doc": "03-tech.md",      "iterations": [] },
    "qa":       { "doc": "04-qa-report.md", "iterations": [] },
    "reviewer": { "doc": "05-review.md",    "iterations": [] }
  },
  "lead_decisions": [
    "User explicitly named two perf surfaces to instrument: cold-start (Tauri launch → first interactive paint) and page/mode switch (sidebar session pick + ⌘1/⌘2/⌘3 mode toggle). Per existing perf logs in App.tsx, granular checkpoints already exist; this feature should productize those into a real harness + budgets + CI guard.",
    "Regression prevention is in scope — explicit user ask. Implies an automated check (perf budget file + CI/precommit assertion) not just observability."
  ],
  "open_questions": [],
  "history": [],
  "ships": []
}
```

## HANDOFFS.md (last 60 lines)

```markdown
(no handoffs yet)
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
