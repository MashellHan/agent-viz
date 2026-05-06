# replay-page-refactor-v2 — 01-competitors

> Owner: PM. Generated 2026-05-06.
>
> Pattern under analysis: **"fixed roster of workers, dynamically lit up when
> active, with a prominent live-action panel for the orchestrator"**. This is
> a fairly specific UI pattern — it shows up in CI/CD dashboards (parallel
> jobs), workflow orchestrators (Temporal, Inngest), and DevOps live-status
> boards (Vercel deploy logs, GitHub Actions). It does NOT show up in
> traditional APM (Datadog) or LLM-trace tools (LangSmith, Langfuse), which
> default to flame-graph / waterfall views — those are postmortem tools, not
> situational-awareness tools.
>
> The five competitors below were chosen specifically because they ship the
> "named workers, lit up when active" pattern. Each was checked via WebFetch
> against the linked URLs.

---

## Competitor 1 — GitHub Actions (parallel jobs UI)

- **URL**: <https://docs.github.com/en/actions/monitoring-and-troubleshooting-workflows/monitoring-workflows/using-the-visualization-graph>
- **Live example**: any public repo's Actions tab, e.g.
  <https://github.com/microsoft/vscode/actions>

### Their take on this pattern

GitHub Actions renders a workflow run as a **left-to-right DAG**. Each job
is a labeled node with a status icon (queued, running, success, failure,
skipped, cancelled). When a job is running, its node pulses with a yellow
spinner and the icon animates. Running jobs surface a "live" tail of the
log on click. Jobs that haven't started yet are still **drawn in their
final position** (greyed out) so the user can see the topology of the run
before any work happens.

### What they do well

- **Topology is visible from t=0**. The user sees all jobs (5, 10, 50)
  the moment the workflow starts, before any has executed. This is
  exactly the pattern we want for the role roster: the user should see
  the team before any of them runs.
- **Status icon vocabulary** (queued / running / success / failure /
  skipped / cancelled) is clear, well-tested, screen-reader friendly.
  Maps cleanly to our `idle / active / recently-finished / error`.
- **Live log tail on click** is the right drill-down primitive.

### What they do badly / miss

- The DAG layout is chosen for graph readability, not status density. A
  10-job workflow is fine; a 100-job workflow gets unreadable. Our
  roster is fixed at 5, so we don't have this problem, but we should
  avoid copying their full graph treatment — a flat strip is denser.
- "Running" indication is a small spinner. At-a-glance scan from across
  the room (the situational-awareness use case) is hard. We can do better
  with a strong border + filled dot.
- No equivalent of the `CurrentActionBlock` — to see what the running
  job is *doing* you must click into the job and read the log.

### References

- Visualization graph docs (above)
- Pulse animation pattern: visible on any active workflow

---

## Competitor 2 — Vercel Deployment Logs (live deploy view)

- **URL**: <https://vercel.com/docs/deployments/managing-deployments>
- **Build view docs**: <https://vercel.com/docs/builds/build-logs>

### Their take on this pattern

Vercel's deployment detail page splits into three vertical zones:
1. **Header strip** with deployment metadata (commit, branch, env, status).
2. **Build steps panel** — a fixed list of phases (Initializing, Cloning,
   Installing, Building, Uploading, Deploying) that always renders all
   phases, lights the active one with a spinner, and checks off the
   completed ones. Even before the build starts, all phases are visible.
3. **Live log panel** — a tinted code-style panel showing the streaming
   log output of the currently active phase, monospace, scrolling. Long
   lines wrap; nothing is truncated mid-string.

### What they do well

- **Pre-rendered phase list** is the closest analogue to our roster
  strip. The user never sees an empty "no phases yet" state — the phases
  exist whether they've run or not.
- **Live log panel is tinted and prominent** — exactly the visual
  treatment we want for `CurrentActionBlock`. The log is always full-text
  (no ellipsis), wraps naturally, and uses a code-friendly font.
- Step transitions are smooth (the active spinner moves down the list as
  steps complete).

### What they do badly / miss

- The phase list is **strictly sequential** (one active at a time). Our
  agent roster supports concurrent active roles (PM and Designer can
  finish back-to-back; multiple Dev instances can run in parallel). We
  need to handle multi-active, which Vercel doesn't.
- Log panel is the *only* place the active step's detail appears — there
  is no compact one-line summary in the phase strip. We can do better by
  putting a one-line summary on the active role card too (so the user
  doesn't have to look in two places).
- No "recently finished" cool-down state — phases snap from active →
  done with no gradient.

### References

- Build logs documentation (above)
- Live deploy view: visible on any in-progress Vercel deployment

---

## Competitor 3 — Temporal Web UI (workflow execution view)

- **URL**: <https://docs.temporal.io/web-ui>
- **Workflow detail docs**: <https://docs.temporal.io/web-ui#workflows>

### Their take on this pattern

Temporal's workflow execution detail page renders a **pending activities
panel** at the top showing currently-scheduled or running activities (each
activity has a name, type, attempt count, and a relative-time stamp). Below
that is the full event history (a long timeline). The pending-activities
panel is the closest thing in the orchestration world to a "what is the
worker doing right now" board — it's specifically designed for the
situational-awareness use case during a long-running workflow.

### What they do well

- **Pending activities are surfaced above the historical timeline**, not
  buried inside it. This validates our information hierarchy: live
  current-action gets primary real estate, history gets secondary.
- Each pending activity shows its **type and last heartbeat time** —
  the "what is happening" + "how long" pair.
- Worker identity (which task queue, which worker process) is visible
  per activity. Maps to our concept of "which role is running this".

### What they do badly / miss

- No fixed roster of worker types. Temporal shows whatever activities
  exist in the workflow definition; if no activity has been scheduled,
  the pending panel is empty. They miss the "show the team even when
  idle" affordance because in Temporal's model the team is per-workflow
  and dynamic. Our team is a fixed harness roster — we have an
  opportunity they don't.
- The pending-activity items are **dense and technical** (full activity
  type names, attempt counts, payload sizes). Optimized for engineers
  debugging; not great for at-a-glance situational awareness.
- No tinted live-action callout. Pending activities are listed in the
  same neutral-style table as everything else.

### References

- Web UI docs (above)
- Workflow execution screenshots in the docs

---

## Competitor 4 — Inngest Dashboard (function runs view)

- **URL**: <https://www.inngest.com/docs/platform/monitor/inspecting-function-runs>
- **Functions list docs**: <https://www.inngest.com/docs/platform/monitor/observability-metrics>

### Their take on this pattern

Inngest's dashboard centers on a **functions list** — every registered
function is shown as a row regardless of whether it's currently running.
Each row has a status indicator (idle, running, recently-failed,
recently-completed) and a real-time count of in-flight runs. Clicking a
function opens a runs detail panel that shows the live event stream and
step output. Inngest treats the **registered function list as the source
of truth for "what could be running"** — the dashboard never hides a
function just because it has zero current runs.

### What they do well

- **The "always show the registered roster" pattern is exactly our
  goal**. Inngest's functions are registered in code; ours are registered
  as `.claude/agents/*.md` files. Same pattern, same UX consequence:
  user always sees the team.
- Per-function in-flight count badge — exactly the `×N` badge pattern
  we proposed for multi-active roles.
- Real-time updates without page reload (Server-Sent Events under the
  hood). We get this for free via our existing IPC stream.

### What they do badly / miss

- Function rows are **horizontal table rows**, not visual cards. Status
  density is good, scannability is okay, but there's no place for a
  one-line "current action summary" per row — you have to click in.
  We can do better by putting summary text directly on active cards.
- The "currently running" indication is a small numeric badge + dot.
  Not as glanceable as a full border-color shift.
- No dedicated live-action panel for the orchestrator (Inngest doesn't
  really have an orchestrator concept; functions are independent). So
  this competitor doesn't help us with `CurrentActionBlock` at all.

### References

- Inspecting function runs docs (above)
- Observability metrics docs (above)

---

## Competitor 5 — LangSmith Run Tree / Trace View

- **URL**: <https://docs.smith.langchain.com/observability/concepts>
- **Run views**: <https://docs.smith.langchain.com/observability/how_to_guides/view_traces>

### Their take on this pattern

LangSmith renders an LLM agent's execution as a **collapsible tree of runs**
— top-level chain at the root, sub-chains and tool calls as nested
children. Each node shows its name, type icon (LLM, Tool, Chain), latency,
and status. The tree is the dominant element of the page; on the right
sits a detail pane showing the inputs/outputs of the selected node. Live
traces (via streaming) animate new nodes in as they're created.

### What they do well

- Tool/role-type icons (LLM = sparkle, Tool = wrench, Chain = link) give
  instant visual classification — we already use this pattern with
  `KindIcon`.
- The detail-pane-on-the-right pattern keeps the live tree always visible
  while showing detail. We're using a stacked layout, not side-by-side,
  but the principle (don't lose the overview when drilling down) applies.

### What they do badly / miss

- LangSmith is a **postmortem-first tool**. The default opens to the
  most recent completed trace, not a live view. To get live updates you
  must enable streaming and refresh. Their UX assumes you're debugging
  a finished run.
- No fixed roster. The tree shows whatever nodes were emitted; if your
  agent has zero tool calls, the tree is one node. There is no "team"
  concept.
- Action text in tree nodes is **truncated aggressively** (typically
  ~40 chars with ellipsis). To see the full input/output you must click
  the node. This is the same failure mode as our current `MainAgentStrip`
  — clipping the live action to a single short line. We're explicitly
  fixing this in `CurrentActionBlock`.

### References

- Concepts docs (above)
- Trace viewing docs (above)

---

## Feature comparison table

Rows are the capabilities we care about for this iteration. Columns are
the five competitors plus `agent-viz (proposed)`.

| Capability | GitHub Actions | Vercel Deploy | Temporal | Inngest | LangSmith | **agent-viz (this spec)** |
|---|---|---|---|---|---|---|
| Fixed roster always visible (even when idle) | ✅ (run topology pre-renders) | ✅ (phases) | ❌ | ✅ (functions list) | ❌ | ✅ (5 role cards) |
| Live "current action" panel for orchestrator | ⚠️ (per-job log, not summary) | ✅ (live log, tinted, no truncation) | ⚠️ (pending list, dense) | ❌ | ❌ | ✅ (`CurrentActionBlock`, kind-tinted, 3-line wrap) |
| Multi-active worker support (concurrent) | ✅ (jobs run parallel) | ❌ (sequential phases) | ✅ | ✅ | ✅ | ✅ (`×N` badge) |
| At-a-glance status from across the room | ⚠️ (small spinner) | ✅ (large active row) | ❌ (dense table) | ⚠️ (badge) | ❌ (deep tree) | ✅ (border + dot + name color) |
| Recently-finished cool-down highlight | ❌ (snap) | ❌ (snap) | ❌ | ⚠️ (recent-failed flag) | ❌ | ✅ (30 s soft tint) |
| Full live-action text, no mid-string ellipsis | ✅ (in expanded log) | ✅ (live log wraps) | ⚠️ (truncates) | ⚠️ (truncates) | ❌ (40-char clip) | ✅ (3-line clamp, full in tooltip) |
| Postmortem replay (history view) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ (existing `<SubAgentCardList>` + Flow Replay tab) |
| Local-first, no SaaS dependency | ❌ | ❌ | ⚠️ (self-host possible) | ❌ | ⚠️ (self-host possible) | ✅ (Tauri desktop) |

---

## Our differentiation

Three sentences:

1. We're the only one of the five that ships a **fixed canonical roster
   sourced from the user's own filesystem** (`.claude/agents/*.md`) — the
   roster IS the user's harness configuration, so the page becomes a true
   mirror of their team rather than a generic list of "whatever ran".
2. We're combining the two strongest patterns from the competitive set
   into one page: **Vercel's tinted live-log panel** (for the main agent's
   current action) + **Inngest's always-visible registered-function list**
   (for the subagent roster), in a single situational-awareness console
   that no single competitor offers today.
3. We're explicitly fixing the "live action gets ellipsis-clipped" failure
   that LangSmith, Inngest, and our own previous iteration all share —
   the most-important text on the page (what is happening right now) is
   the text we render most prominently and never truncate mid-string.

If we couldn't articulate a real differentiation, we'd flag the feature
back to Lead. We can — proceed.
