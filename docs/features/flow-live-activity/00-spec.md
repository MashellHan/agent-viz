# flow-live-activity — Spec (v1)

> **Status**: PM draft 2026-04-28. Author: PM subagent.
> **Sequencing**: v0.5 hero. Splits the existing `Flow` tab (⌘1) into two
> distinct surfaces: `Flow` becomes a live "agent ops cockpit" pinned to
> the *current* moment; `Replay` (⌘2) inherits all full-history rendering.
> **Hard combine with**: `perf-monitoring` (commit b7b874a) — same
> `recordPhase` / `emit_phase` substrate; live render budget enforced via
> `perf-budgets.json`.
> **Reuse mandate**: `src-tauri/src/watcher.rs` (notify-debouncer-full live
> tail), `src/inspector/Inspector.tsx`, `src/replay/store.ts` selection
> atom + Zustand wiring, the canonical 19-kind taxonomy and kind-aware
> body renderers, the perf primitives. Dev must justify any greenfield
> alternative in `03-tech.md`.

---

## 1. Problem

The Flow tab today renders the entire selected session as a static replay
— it loads every span, lays them out via dagre, and asks the user to scrub
backwards to understand "what is the agent doing right now". The user's
verbatim feedback (Chinese, paraphrased): *"Flow should not be a
sub-agent replay. Flow is the **whole picture** of how the main agent is
working — what it is doing right now, what subagents it spawned, what
tools they're calling. It is **what is happening**, not the history."*

Concretely, three failure modes today:

1. **Wrong temporal frame.** Flow's mental model is "rewind a finished
   thing"; the user wants "watch the live thing". Sessions with 50k+
   spans force the user to scroll to the right edge every time just to
   reach *now*.
2. **Wrong unit of attention.** Flow renders spans (atomic events).
   The user thinks in *agents* (the main loop, each spawned subagent
   as a live entity with its own model, token budget, current tool
   call). Spans are the substrate; agents are the cockpit's tiles.
3. **Missing perf/state surfaces.** With perf-monitoring shipped we now
   have token usage, model name, and (derivable) context-window
   consumption, but Flow does not expose any of it. The user explicitly
   called these out: *"包含token等的状态可视化 包括subagent的model context等
   信息 都展示出来"*.

The cost of not solving this: the demo answer to *"what is my agent
doing right now?"* is still `tail -f ~/.claude/projects/.../*.jsonl |
jq`. We ship a session viewer; we do not ship an agent monitor.

---

## 2. Vision

**Flow tab = live agent ops cockpit.** A single screen that, for the
currently-attached session, answers four questions in under one
second of glance:

1. **Who is alive?** Main agent + every spawned subagent rendered as a
   live entity tile. Spawn animates in; exit fades out (kept on screen
   for a configurable grace period so the user can see what just
   finished).
2. **What is each one doing right now?** The currently-running tool
   call (or "thinking" / "awaiting input" / "idle") shown on each
   tile. If a tile has multiple in-flight tool calls (rare but
   possible for the main agent batching tools), they stack.
3. **How loaded is each one?** Per-tile token meter (cumulative input
   + output for that agent's lifetime in this session), model name
   (e.g., `claude-opus-4-7`), and an estimated context-window-used %
   bar. Color crosses warning thresholds at 70 % / 90 %.
4. **What files are being touched?** A persistent "Files ticker" rail
   along the bottom (or right; Designer decides) groups recent
   Read/Edit/Write/Glob/Grep activity by path within the live window.
   Click a path → Inspector opens with the file's recent operations.

**Replay tab = the full-history surface.** Inherits everything Flow
does today (whole-session dagre, scrubber, ScrubMap). Slow loads are
acceptable. We will *split, not rebuild* — Replay's content is largely
the existing Flow code moved over, with cosmetic re-labeling for the
new identity. The redesign budget for Replay is intentionally small;
the hero work in this feature is the live cockpit.

**Live-vs-frozen affordance.** Top-right of Flow shows a `LIVE` badge
(green dot, pulsing) when the live tail is attached. A `Pause` button
freezes the view at T (badge becomes `T-12s`). Resuming snaps back to
the leading edge. This mirrors Datadog's Live Tail and Chrome
DevTools' "preserve log" mental model.

**Recommended visual model** (Designer will refine):

- **Main agent** as a large card at the top.
- **Subagents** as a swimlane row under it, ordered left-to-right by
  spawn time. Each subagent is a card the same width as the main
  agent's tool slot; if more than ~6 are alive, the row scrolls
  horizontally (live-tail re-anchors to the most recent).
- We picked **swimlane row over DAG** because (a) most sessions have a
  single main agent that fans out 1–N subagents (no deep nesting), so
  a DAG degenerates to a star; (b) Inspector already handles
  parent/child drilldown when the user clicks a tile; (c) horizontal
  scroll naturally surfaces "the new ones" via the live-tail re-anchor.
  This decision is provisional — Designer may upgrade to a true DAG if
  they spot a 2-level fan-out pattern in the corpus.

---

## 3. User & Use Case

**Persona.** Mengxiong, dogfooding Claude Code on a long-running
refactor session. Has the agent currently running in another window;
checks agent-viz to see if anything is stuck, what tools are firing,
how close the main loop is to a context-window auto-compact.

**Scenario.** Opens agent-viz → ⌘1 Flow. Sees the main agent is mid
`Bash(cargo test --workspace)` (highlighted, pulsing). Sees three
subagents alive: one finished 4 s ago (Glob), one running an Edit on
`src/parser.rs` (token meter at 38k / 200k = 19 %), one just spawned
(Task tool, "thinking…"). Files ticker shows 11 paths touched in the
last 30 s, top of which is `src/parser.rs` (12 ops). Decides nothing
is stuck. Clicks the `src/parser.rs` row → Inspector shows the last
3 Edit diffs. Closes the window.

Total time from launch to confidence: target **≤ 3 s**. Replay would
take ≥ 10 s on the same session because it must hydrate the full log.

---

## 4. Proposed Behavior

### 4.1 Tab routing
- ⌘1 Flow → new live cockpit.
- ⌘2 Replay → existing Flow content (full-history dagre + scrubber +
  Inspector), re-headered as "Replay · full session".
- ⌘3 Overview → unchanged (multi-session topology).

### 4.2 Flow data window
- **Default live window**: max(last 200 spans, last 60 seconds). PM
  decision; documented for QA. Rationale: 200 spans is roughly 30–90 s
  of an active main agent doing tool work; 60 s ensures slow human-
  paced sessions (e.g., the agent waiting on a 45 s Bash) still show
  context. The wider of the two wins — we never narrow below either
  bound.
- **Hard cap**: 500 spans materialized at any time, regardless of
  window. When the cap would be exceeded, the oldest spans evict
  (FIFO) but their *aggregations* (per-subagent token totals, files-
  ticker counters) survive. This is the load-budget guarantee.
- **Cold render contract**: opening Flow on a session whose backing
  jsonl is 50 MB MUST NOT read more than the file's last ~256 KB
  during initial render. Dev implements with a tail-from-EOF read
  rather than full parse; old spans referenced by aggregations are
  paged in on demand only when the user clicks back through the
  Inspector breadcrumb. Asserted via instrumentation (`bytes_read`
  perf marker).

### 4.3 Per-agent tile (main + each subagent)
Each tile shows:
- **Header**: agent role label (`MAIN AGENT` / `Task: <subagent
  type>`), spawn relative time (`+0s` / `+4.2s after spawn`).
- **Status line**: one of `running <tool name>` / `thinking` /
  `awaiting tool result` / `idle (last activity Xs ago)` / `exited
  (Xs ago)`. Color-coded with the canonical kind palette.
- **Active tool slot(s)**: the live tool call(s). If running, a
  spinner + elapsed time. If just completed (within the live window),
  a fading checkmark + duration.
- **Token meter**: `input + output` cumulative. Format:
  `42.1k → 8.3k` (input arrow output).
- **Model + context bar**: e.g., `opus-4 · 38k / 200k (19 %)`. The
  denominator comes from a static model→context-window table (see
  § 4.6); when unknown, render `38k / ?`. Bar tints amber at 70 %,
  red at 90 %.
- **Click target**: opens Inspector with the agent as the selection
  root (Inspector then offers per-tool-call drilldown using existing
  19-kind body renderers).

### 4.4 Files ticker
- Persistent rail along the bottom of the cockpit.
- Groups by **absolute path** (relative to project root when
  inferable). Each row: `path · op-mix-glyphs · count · last-touched
  Xs ago`. Op-mix-glyphs are the kind icons (R / E / W / G / Gr) for
  Read / Edit / Write / Glob / Grep, scaled by share.
- Sorted by `last-touched DESC` by default; toggle sorts by `count
  DESC`.
- Cap at 50 visible rows; "+N more" affordance opens a sheet listing
  the rest (still bounded by the live window, so the sheet is also
  small).
- Click a row → Inspector opens with that path's recent ops as the
  selection.

### 4.5 Live tail control
- `LIVE` badge in the top-right of the cockpit. Green dot, 1 Hz pulse
  when actively tailing.
- `Pause` button next to the badge. Click → tail freezes; badge
  changes to `PAUSED · T-12s` (relative offset from real now).
- `Resume` button (replaces `Pause` when paused) → re-attach to live
  edge; if new spans arrived while paused, a `+34 new` chip appears
  briefly and fades.
- Spacebar toggles pause/resume when Flow is focused (consistent with
  Replay's playback control).

### 4.6 Model / context-window table
Hardcoded in `src/perf/modelContext.ts` (Dev location, hint only):

| Model substring               | Context window |
| ----------------------------- | -------------- |
| `claude-opus-4`               | 200_000        |
| `claude-sonnet-4`             | 200_000        |
| `claude-haiku-4`              | 200_000        |
| `claude-3-5-sonnet`           | 200_000        |
| `claude-3-5-haiku`            | 200_000        |
| `claude-3-opus`               | 200_000        |
| `gpt-4o` / `gpt-4-turbo`      |  128_000       |
| `gemini-1.5-pro`              | 1_000_000      |
| (default fallback)            | unknown → "?" |

PM decision rationale: this table is small, ships in-tree, and is
trivial to extend. We deliberately avoid pulling from a remote
registry (offline-first). A model not in the table renders the
numerator with a `?` denominator rather than guessing.

### 4.7 Empty / degraded states
- **No active session**: cockpit shows a dimmed mock with copy
  *"No live session attached. Pick one in the sidebar — or open
  Replay (⌘2) to inspect a finished session."*
- **Session attached but no activity in the live window**: copy
  *"Quiet for the last 60 s. Last activity: <kind> on <path> Xs
  ago."* Tiles still render in their last-known state.
- **Session ended**: `LIVE` badge becomes `ENDED`, tiles freeze,
  banner offers a one-click jump to Replay at the same session.

### 4.8 Perf integration
- The cockpit emits four phase markers via `recordPhase`:
  `flow.live.cold_render`, `flow.live.tail_tick`,
  `flow.live.tile_repaint`, `flow.live.files_ticker_repaint`. Visible
  in PerfHud.
- `perf-budgets.json` gains four new entries (Dev sets baseline values
  in iter-1, mirroring perf-monitoring AC18 discipline). PM mandates
  the *kind* of budget; Dev mandates the *number*:
  - `flow.live.cold_render` → p95 < TBD ms on a 50 k-span session
    (target order: ≤ 800 ms).
  - `flow.live.tail_tick` → p95 < TBD ms per tail batch (target order:
    ≤ 16 ms — must not jank a 60 fps frame).
  - `flow.live.tile_repaint` → p95 < TBD ms (target order: ≤ 8 ms).
  - `flow.live.files_ticker_repaint` → p95 < TBD ms (target order:
    ≤ 8 ms).

---

## 5. Acceptance Criteria

> Numbered for QA. Every AC must be testable; every AC's verification
> path is named.

**Surface split**

1. ⌘1 Flow renders the new live cockpit (tile grid + files ticker +
   LIVE badge); does NOT render the dagre graph or session-wide
   scrubber. Verified by Playwright snapshot + real-Tauri-shell
   screenshot.
2. ⌘2 Replay renders the full-history surface previously living at
   ⌘1 (dagre graph, scrubber, ScrubMap, Inspector drilldown), re-
   headered as "Replay · full session". Verified by Playwright snap
   + real-shell screenshot.
3. ⌘3 Overview is unchanged. Verified by visual-regression baseline
   match against the `agent-overview-island` shipped baseline.

**Load budget**

4. Opening ⌘1 Flow on a session whose backing jsonl is ≥ 50 MB reads
   ≤ 256 KB from disk during initial render. Verified by a Vitest
   harness that wraps the watcher's read path with a counter and
   asserts the bound.
5. Materialized span count in Flow's working store never exceeds 500
   regardless of how long the user leaves the cockpit open. Verified
   by a long-running Vitest test that streams 10 k synthetic spans
   into the store and asserts `store.getSnapshot().spans.length <=
   500`.
6. Opening ⌘2 Replay on the same 50 MB session is *allowed* to read
   the full file; it must show a progress affordance (existing
   skeleton is fine) until hydrated. Verified by Playwright +
   visible-text assertion.

**Live tail behavior**

7. New spans appearing in the underlying jsonl reach the cockpit
   within 1 s p95. Verified by a Tauri integration test that
   appends a synthetic span to a watched file and asserts the
   tile state mutation timestamp.
8. The `LIVE` badge pulses at 1 Hz when tailing; switches to
   `PAUSED · T-Xs` when the user clicks Pause; switches back to
   `LIVE` on Resume. Verified by Playwright DOM assertion +
   visual-regression baselines for all three states.
9. Spacebar with Flow focused toggles pause/resume. Verified by
   Playwright keyboard event + state assertion.
10. While paused, newly arriving spans accumulate in a pending
    queue (do not mutate visible tiles); on Resume, a `+N new` chip
    appears and fades within 2 s. Verified by Playwright timing test.

**Per-agent tile**

11. Each spawned subagent renders as its own tile within 1 s p95 of
    its spawn span arriving. Verified by integration test.
12. Each tile shows: role label, status line, active tool slot(s),
    token meter (`input → output`), model name, context bar with %.
    Verified by Playwright DOM assertions on a fixture session.
13. Tiles for exited subagents persist for a configurable grace
    period (default 30 s) showing `exited (Xs ago)`, then fade.
    Verified by integration test with synthetic exit + clock advance.
14. Token meter aggregates only spans owned by that agent (matched
    via `parentId` / `isSidechain` heuristics from session-foundation).
    Verified by unit test on a mixed fixture.
15. Context bar tints amber ≥ 70 %, red ≥ 90 %. Verified by visual
    regression on three fixtures (50 %, 75 %, 92 %).
16. Tiles for models not in the static table render `<used> / ?`.
    Verified by unit test against an `unknown-model-1.0` fixture.

**Files ticker**

17. Files ticker shows up to 50 paths touched within the live window,
    grouped by absolute path, default-sorted by `last-touched DESC`.
    Verified by Playwright + fixture.
18. Each row shows op-mix glyphs (R / E / W / G / Gr) scaled by share
    of operations on that path. Verified by visual regression.
19. Toggle sorts by `count DESC`. Verified by Playwright click +
    DOM order assertion.
20. Clicking a row opens Inspector with that path's recent ops as the
    selection root. Verified by Playwright + Inspector DOM assertion.
21. Files ticker re-renders within `flow.live.files_ticker_repaint`
    budget on every tail tick. Verified by perf harness.

**Inspector reuse**

22. Clicking any tile opens the existing `<Inspector>` (NOT a new
    drilldown component) with the agent as the selection root.
    Verified by import-path assertion in the source diff + Playwright
    DOM check that the inspector shell matches the shipped baseline.
23. The Inspector continues to work for parent/child drilldown using
    the canonical 19-kind body renderers. Verified by Playwright
    walkthrough on a fixture with 3 subagents and 5 tool kinds.

**Empty / degraded states**

24. No-active-session state shows the dimmed mock + the prescribed
    copy (§ 4.7). Verified by visual regression.
25. Quiet-window state shows the prescribed copy + last-activity
    timestamp. Verified by Playwright on a fixture with a single
    span 90 s in the past.
26. Session-ended state freezes tiles, swaps `LIVE` → `ENDED`, and
    surfaces a one-click Replay jump button that lands the user on
    ⌘2 with the same session selected. Verified by Playwright.

**Perf integration**

27. PerfHud (`?perf=hud`) shows the four new phase markers with live
    p50/p95 once the cockpit has run for ≥ 10 s. Verified by
    Playwright + DOM scrape.
28. `perf-budgets.json` contains the four new entries with non-null
    baseline values, established by Dev's iter-1 baselining run on
    the dogfood corpus (mirrors perf-monitoring AC18). Verified by
    a CI job that asserts the keys exist and are numeric.
29. Vitest perf harness fails when any of the four budgets regresses
    by > 10 % on a fixture session. Verified by a deliberate
    regression PR that confirms CI red.

**Reuse audit (Reviewer's responsibility)**

30. Live tail wiring uses `src-tauri/src/watcher.rs` (no new file
    watcher). Verified by Reviewer reading the diff.
31. Selection state lives in the existing `src/replay/store.ts`
    selection atom (no new selection store). Verified by Reviewer.
32. Tile rendering uses the canonical kind→color/icon/label tables
    from `DESIGN-SYSTEM.md`. Verified by Reviewer.

**QA discipline (mirrors session-agent-detail / perf-monitoring)**

33. The primary acceptance evidence is a real-Tauri-shell screenshot
    on a ≥ 5 000-span live session that has at least one subagent
    spawned and at least one in-flight tool call at capture time.
    Playwright/jsdom is supplementary. Verified by QA producing the
    artifact in `screenshots/`.

---

## 6. Out of Scope

- **Rebuilding Replay from scratch.** Replay inherits today's Flow
  content with cosmetic re-headering only. Replay-side feature work
  (e.g., new diff viewer modes, search-overlay polish) is not in this
  feature.
- **Cross-session live cockpit.** Flow attaches to *one* session at a
  time. A multi-session live wall is conceivable but is the Overview
  tab's job; we will not duplicate it here.
- **DAG view of subagent fan-out.** Provisional decision is swimlane
  row + Inspector drilldown (§ 2). Designer may upgrade if they spot
  a 2-level fan-out pattern; otherwise out of scope this iteration.
- **Anomaly detection** (loop / token-spike / stale / approval-pending)
  — that's the v0.5 `anomaly-detector` feature on the roadmap. Flow
  will wire the visual slot (a status pill on each tile) but the
  detector itself is out of scope.
- **Cost / pricing surfaces** — that's `insights-usage` (v0.6). Tokens
  are exposed as raw counts only.
- **Notifications** (menubar / desktop) when something interesting
  happens live — that's `menubar-notifications` (v0.5).
- **Editing the static model→context table from the UI.** Ship the
  hardcoded table; revisit only if a model lands that we want to
  configure without a release.

---

## 7. Open Questions

### Q-DESIGN
- **Q-DESIGN-1**: Tile grid layout above breakpoints. Is the main-
  agent card always full-width with the subagent row below, or do we
  switch to a 2-column layout when the window is wide and there are
  ≤ 2 subagents? PM hint: keep it simple — main full-width always,
  subagent row below. Designer to confirm.
- **Q-DESIGN-2**: Files ticker placement — bottom rail vs. right
  column. PM leans bottom (matches the "live tail" mental model;
  keeps tile column wide). Designer to validate against a 13" MBA
  viewport.
- **Q-DESIGN-3**: Token meter visualization — text only (`42.1k →
  8.3k`) vs. text + sparkline of last-window deltas. PM hint: text
  only this iteration; sparkline lands with `insights-usage`.
- **Q-DESIGN-4**: Color treatment of the `LIVE` badge and the
  pulsing dot. Must not collide with the canonical kind palette;
  pick from the neutral-status family.
- **Q-DESIGN-5**: Exited-subagent grace period (default 30 s) — is
  the fade animation distracting on a busy session? Designer to
  pick the easing curve and propose a discoverable way to disable.

### Q-DEV
- **Q-DEV-1**: Tail-from-EOF read implementation. The current
  `watcher.rs` reads on file change events; does it already support
  a "start at EOF, read forward only" mode, or do we need a new
  read mode? Dev to investigate before estimating.
- **Q-DEV-2**: Aggregation persistence across span eviction (AC 5
  + § 4.2). When a span evicts from the materialized cap, its
  contribution to per-subagent token totals and files-ticker
  counters must persist. Dev to design the aggregation store
  separate from the span buffer.
- **Q-DEV-3**: Subagent identity. Today's session-foundation parser
  emits `subagent_dispatch` and `subagent_result` variants — is
  there a stable subagent id we can key tiles on, or do we need
  to derive one (e.g., parent span id + sequence number)? Dev to
  confirm and document in `03-tech.md`.
- **Q-DEV-4**: Pause-queue memory bound. While paused, incoming
  spans accumulate; the user could leave the cockpit paused
  overnight. Cap the pause queue at the same 500-span budget;
  on overflow, drop oldest with a `+N dropped` annotation on
  Resume. Dev to confirm feasibility.
- **Q-DEV-5**: Perf-budget baseline corpus. Which session do we
  baseline against? Suggest the same dogfood session
  perf-monitoring used (consistency); Dev to confirm it has at
  least 1 spawned subagent so the tile-paint marker is exercised.

### Q-PM (self-hold)
- **Q-PM-1**: If the live tail latency budget (AC 7, 1 s p95) turns
  out to be unachievable on the dogfood machine due to debouncer
  flush intervals, do we relax the budget or rework the
  debouncer? PM intent: rework the debouncer (the cockpit's
  promise is real-time; a 2 s lag breaks the value prop).

---

## 8. Priority

**P0** — v0.5 hero. The user's brief framed this as a redesign of the
flagship tab; without it the app's primary surface continues to
mis-answer the user's primary question ("what is happening right
now?"). The split-and-rebuild risk is contained because (a) Replay
inherits today's Flow content nearly as-is, so we do not lose the
shipped value, and (b) the new live cockpit reuses Inspector,
selection store, perf primitives, and watcher — there is no
greenfield infrastructure.

Combines with the just-shipped `perf-monitoring` (v0.4.2) to give the
new cockpit a token-meter / context-bar that have real data backing
them from day one.

---

## 9. Forcing-questions self-check (inline, no skill)

> PM ran the gstack-office-hours forcing-questions inline rather than
> the interactive skill (per Lead's hard rule).

- **Who hurts today and how much?** The user, every session. Cost is a
  daily switch to `tail -f | jq` to answer "is my agent stuck".
- **What is the status quo solution?** `tail -f` plus reading
  `~/.claude/projects/.../*.jsonl` directly. Or our own Replay tab
  (which loads slowly and shows the wrong frame).
- **Why now?** `perf-monitoring` just shipped — the data substrate
  for token / model / context-bar is finally present. Without
  perf-monitoring this feature would be 60 % of the value.
- **What is the unique angle?** Local-first live tail of a Claude
  Code agent's spawned-subagent fan-out, with per-subagent context-
  window meter. None of the SaaS observability tools (LangSmith,
  Datadog, Langfuse, Phoenix) ship this because (a) they don't have
  Claude Code's spawned-subagent semantics first-class, (b) they
  treat sessions as finished traces, not live processes you watch.
- **What is the 10× version?** The 10× is "ambient agent ops dock"
  — a always-on macOS menubar widget that surfaces just the LIVE
  badge + active-tool count + worst context-bar %. That is exactly
  the next-stage `menubar-notifications` feature (v0.5). This
  feature builds the data + visual primitives that the menubar will
  consume.
- **What is the smallest test that disproves it?** Ship the cockpit;
  run a real session; ask the user "did you have to open Replay to
  answer 'is my agent stuck'?". If yes ≥ 30 % of the time, the
  cockpit failed.
- **What forces us to lose?** (a) Tail latency > 2 s (kills the
  "live" promise). (b) Subagent identity drift (wrong tiles light
  up). (c) Perf regression on cold render (we ship a tab that's
  slower than the one it replaces). All three are addressed by
  ACs above.

Conclusion: passes the bar. Proceed to Designer.
