# swimlane-live-view

**Status**: DRAFT (PM, iteration 1) · **Priority**: P0 · **Target version**: v0.2 hero

> First user-facing visualization on top of `session-foundation`. Per-session
> horizontal swimlane with `AgentAction` dots flowing left → right in real time.
> One glance answers PRD US-1: of N parallel Claude Code terminals, **who is
> busy, who is stalled, who is waiting for input**.

---

## Problem

The user has 3–8 Claude Code sessions running across worktrees, and ~200
ended sessions in `~/.claude/projects/`. Today they `alt-tab` between iTerm
tabs to find out who needs attention. The two coping strategies in the wild are:

- `tail -f session.jsonl` in N terminals — hostile, no semantics, no liveness.
- agents-observe (P2 in `101-Claude-Code-Session-Replay-Landscape.md`) — the
  closest analogue. Browser-tab dashboard, dot-flow swimlane, but its dots are
  hook-shaped (PreToolUse/PostToolUse) and untyped, so all activity looks the
  same color. Skill / MCP / sub-agent calls disappear into a generic "tool"
  blob.

`session-foundation` (just shipped) gives us what no other tool has: a
**typed** stream of 19 `AgentAction` variants — with `skill_invoke`,
`mcp_tool_call`, `subagent_dispatch`, `hook_fired` as first-class kinds. That
typing is wasted unless the swimlane is the surface that exposes it.

This feature is the answer to **US-1** (quoting the PRD verbatim):

> 「我同时开了 5 个终端跑 Claude，谁忙谁闲、谁卡住了？」

Not solving US-1 in v0.2 leaves the v0.2 release as "we shipped a list," which
is what `claude-code-log` and `Stargx/claude-code-dashboard` already give for
free. Swimlane is the v0.2 ship-bar.

---

## User & Use Case

**Persona** — "Multi-worktree Mei". Senior IC, 5–8 concurrent Claude sessions
across worktrees / repos. One does codegen on a long-running refactor; one is
running tests; two are debugging in tight edit-run loops; one is waiting on her
to approve a destructive bash command. Currently she Cmd-` cycles through iTerm
tabs every 30 seconds to see who needs her.

**Scenario in scope**:

> Mei opens agent-viz. The window shows one horizontal lane per active session,
> sorted with the most-recently-active on top. Each lane has a stream of small
> dots flowing right-to-left across a wall-clock time axis (now on the right
> edge). She sees:
>
> - lane A is producing a steady cadence of teal `mcp_tool_call` dots → the
>   API-research session is healthy
> - lane B has been silent for 8 minutes and its lane background is gently
>   dimmed → stalled, probably needs nudging
> - lane C has an amber pulsing approval pip pinned to its right edge → it's
>   waiting on her right now
> - lane D's most recent dot is orange (`subagent_dispatch`) and its lane has a
>   nested child strip showing 3 small orange dots — a sub-agent is running
>
> She clicks lane C → its right-pane span list (the existing
> session-foundation right pane) opens, she scans the pending bash command,
> and approves in her terminal. Total elapsed: ~6 seconds.

**Scenarios explicitly out of scope** (preserved for later versions):

- Step-through replay of a single session with pause/speed controls — that's
  v0.3 `replay-node-graph` (PRD F2).
- Skill/MCP frequency aggregates and cross-session heatmaps — v0.4 `catalog`.
- Loop / spike detection that *re-colors* dots — v0.5 anomaly detector.

---

## Proposed Behavior

### Layout

The window changes from session-foundation's two-pane (list | spans) to a
**three-pane** layout:

```
┌──────────────┬───────────────────────────────────────────────┬───────────┐
│ Session list │ Swimlane (NEW — main canvas)                  │ Span list │
│ (existing)   │                                               │ (existing)│
│ 240px        │ flex                                          │ 360px     │
└──────────────┴───────────────────────────────────────────────┴───────────┘
                                ↑
                   selecting a lane row OR a session-list row
                   keeps both views in sync (single selection)
```

- **Left**: session-list shrinks from 360 → 240 px (cwd, badge, last-action
  timestamp only — moves the source-of-truth list out of the way without losing
  it). Designer may move this into a collapsible drawer; not load-bearing.
- **Centre (NEW)**: Swimlane canvas — see § Visual model.
- **Right**: existing span list, unchanged. Selecting a dot in the swimlane
  scrolls + highlights the corresponding span here (live link).

### Visual model — the dot language

#### One lane per session

- A lane is a 48 px tall horizontal band. Title strip on the left edge (96 px
  fixed): badge dot (live/idle/waiting/ended), short session id (8 char), cwd
  basename, span count.
- The remaining width is the **plot area**. Wall-clock time axis runs along it
  (see § Time axis below).
- Lane background colour reflects derived state:
  - `live`        → `--bg-app` (default)
  - `idle`        → `--bg-app` with a 4 % `--warn` overlay
  - `waiting`     → `--bg-app` with a 6 % `--warn` overlay + a slow pulsing
    1px right-edge in `--warn`
  - `ended`       → `--bg-app` with a 6 % `--gray-5` overlay; lane is
    auto-collapsed (see § Density)

#### Dot taxonomy — derived from the canonical kind→color table

The DESIGN-SYSTEM already defines the `AgentAction` → icon + colour mapping.
We reuse those colours directly so that a dot in the swimlane and an icon in
the right-pane span row look like the same thing — that is the entire point.

| `AgentAction.kind`     | Dot fill (token)      | Dot shape | Dot size | Notes |
|------------------------|-----------------------|-----------|---------:|-------|
| `user_message`         | `--text-body`         | square    | 6 px     | Conversation events get a square so they read as "punctuation" against round tool dots. |
| `assistant_text`       | `--text-body`         | square    | 6 px     | Same. |
| `assistant_thinking`   | `--text-secondary`    | hollow circle | 5 px | Visually softer; thinking is interior. |
| `file_read`            | `--text-body`         | circle    | 5 px     | Read-class default. |
| `file_edit`            | `--accent`            | circle    | 7 px     | Side-effecting → bigger + accent. |
| `file_write`           | `--accent`            | circle    | 7 px     | Side-effecting. |
| `bash`                 | `--text-primary`      | circle    | 7 px     | Heavy. Non-zero exit → outlined in `--danger`. |
| `grep` / `glob`        | `--text-secondary`    | circle    | 5 px     | Read-class search. |
| `todo_update`          | `--text-body`         | circle    | 5 px     | |
| `web_fetch` / `web_search` | `--text-body`     | circle    | 6 px     | |
| `mcp_tool_call`        | `--kind-mcp` (teal)   | circle    | 7 px     | First-class — typed colour. Failures outlined `--danger`. |
| `skill_invoke`         | `--kind-skill` (violet) | diamond | 7 px     | First-class — diamond differentiates without relying on colour alone (a11y). |
| `subagent_dispatch`    | `--kind-subagent` (orange) | circle | 8 px  | Spawns a sub-lane (see § Sub-agent). |
| `subagent_return`      | `--kind-subagent` (orange) | circle (hollow) | 8 px | Closes the sub-lane. |
| `hook_fired`           | `--kind-hook` (pink)  | triangle  | 6 px     | Differentiates by shape too. |
| `tool_other`           | `--text-secondary`    | circle    | 5 px     | Catch-all. |
| `unknown`              | `--text-tertiary`     | circle (hollow) | 4 px | Honest about unknown. |

Three shapes (square / circle / diamond / triangle) + colour gives us
**colour-blind safe** discrimination on the four highest-importance kinds
(conversation, MCP, skill, hook).

#### Dot persistence — flowing trail, not pulse-and-fade

Dots **persist** along the lane and scroll out the left edge as time advances.
This is the "DVR for the last N minutes" semantics; it loses its purpose if
old activity vanishes. Default visible window: **the last 10 minutes**, with a
zoom control (1m / 10m / 1h / 6h / "session"). Hovering or selecting a dot
opens a 280 px tooltip with kind label, summary (`SpanRow`'s `summarize()`),
duration, and any token cost.

Newest dots get a **120 ms entrance**: spawn at +6 px size and decay to native
size (see DESIGN-SYSTEM `--motion-micro`). This gives the "real-time pulse"
agents-observe is famous for, **without** sacrificing dot persistence.
`prefers-reduced-motion` clamps the entrance to 0 ms; dots simply appear.

#### Sub-agent visualisation — bracketed sub-lane (decided)

When a `subagent_dispatch` span lands, the parent lane **temporarily expands**
to show a 24 px tall child sub-lane underneath the parent strip. The sub-lane
inherits the parent's time axis (same x-coordinate = same wall-clock moment).
A faint orange bracket connects the dispatch dot to the sub-lane's left edge.
On `subagent_return`, the sub-lane collapses back into the parent (the orange
bracket closes), but a subtle persistent orange tick remains under the parent
lane between dispatch and return — so users can see "there was a sub-agent
here for these 90 seconds" even after collapse.

Why this and not the alternatives:

- **(a) Collapse into parent** — agents-observe does this for compact subagent
  files; it loses fidelity and confuses Mei when 10 dots all look like the
  parent's work.
- **(b) Permanent child lane** — Datadog APM's waterfall does this per service.
  Honest but at 8 sessions × 3 sub-agents each you have 32 lanes; layout
  collapses.
- **(c) Bracketed dot-cluster (no sub-lane, just visual grouping)** — too
  subtle; the user has to count dots to find the boundary.

The bracketed sub-lane is the compromise: high fidelity *while the sub-agent
is alive* (when it matters), low cost when it's done (just a tick mark).

Nested sub-agents (sub-of-sub) are rare in practice; we render up to depth 2.
Beyond depth 2 the spec says: render the deepest two, and add a small "+N"
chip on the parent dot. (Open question — flagged in OPEN-QUESTIONS.md.)

### Time axis — wall-clock by default, with an "elastic gap" mode

This is the design tension the brief flagged. Decision: **wall-clock is
default**, with an **elastic-gap toggle** for replay-style scrubbing. Both,
not one — but the default is the one that's honest about "what happened in
the last 60 seconds."

**Mode A — Wall-clock (default).** X-axis is real seconds. A 5-minute thinking
gap shows as a 5-minute gap. This is what the user wants when the question is
**"is this session healthy right now?"** A silent lane visibly looks silent.

**Mode B — Elastic gap (toggle, ⌘E).** Compresses any continuous silence
> 30 s into a fixed 12 px "gap glyph" (a thin dotted vertical with the
elapsed duration label). All other time is rendered in wall-clock. This makes
sub-second event clusters readable when scrubbing back through a long
historical session.

Why not span-index: agents-observe uses one tick per event. It is dishonest:
40 ms of tool-spam looks the same as 4 minutes of thinking, and the question
"who's stalled?" becomes unanswerable. We reject span-index.

**Time-axis chrome**: bottom of the swimlane area shows a single shared
horizontal axis — minor ticks every 10 s (in the 10m view), labelled major
ticks every minute. Right edge is **"now"** with a 1 px green hairline; this
is the live edge.

### Live ↔ Rewind interaction

- By default every lane is **stuck to live edge**. New dots scroll in from the
  right; the time window slides forward at 1 s/s.
- Dragging the time axis (or scrolling horizontally with `shift+wheel`)
  enters **Rewind**. The right edge unsticks; a "● LIVE" pill appears at the
  top-right of the swimlane and is dim.
- Clicking the "● LIVE" pill (or pressing `End` / `L`) snaps every lane back
  to live edge.
- The right-pane span list follows: in Rewind the span list scrolls to the
  span at the cursor's wall-clock; in Live it stays auto-pinned to newest.
- A dragger (vertical line) appears at the cursor x in Rewind. Clicking it
  selects the dot it intersects on each lane, simultaneously, on the right
  pane (one lane = one span row, the most recent on or before that cursor).

This mirrors agents-observe's `timeline-rewind.tsx` semantics — verified
useful — but without their 318 LoC custom state machine; the simpler "is the
right edge stuck or not" boolean is enough at v0.2 scope.

### Density / scaling — the "30 lanes" question

Default lane height is 48 px (parent strip). At 30 visible lanes that's 1440
px — fits a 16" MBP comfortably; on a 13" laptop the user scrolls vertically.

Collapse rules (applied automatically, in order):

1. **Ended sessions auto-collapse.** Lane height drops to 16 px (just the
   title strip) and the plot area renders as a single thin line of dots at
   reduced alpha. Toggleable per-session by clicking the lane.
2. **"No activity in last visible window" sessions auto-fold to the bottom.**
   E.g., in the 10m view, any lane with zero dots in the last 10 min sinks
   below a "── 12 idle sessions ──" divider; the divider is collapsible.
3. **Manual filter** (see § Filter) hides lanes by source / state / kind.
4. **Density toggle**: keyboard `[` / `]` switches lane height between
   *compact* (32 px), *default* (48 px), *roomy* (72 px). Roomy is what the
   designer should use for screenshots; compact is for "I have 40 sessions
   and want them all on screen."

At >50 lanes we render only the lanes intersecting the viewport (windowed
virtualization, same TanStack Virtual the right pane already uses). Lanes
outside the viewport still buffer their data plane — they just don't paint.

### Filter (minimum useful set)

Top of the swimlane, single-line filter bar. Keyboard `⌘F` focuses it.

- **State**: chips for `live` / `idle` / `waiting` / `ended` (multi-select,
  default = all but `ended`).
- **Source**: `claude-code` / `codex-cli` / `cursor-agent` / `custom`
  (multi-select; only sources with ≥1 session render their chip — defensive
  empty-state hygiene).
- **Kind**: collapsible "show only these dot kinds" subfilter. The 19 kinds
  group into 4 buckets — `conversation`, `file ops`, `tools (bash/grep/...)`,
  `extension (mcp/skill/subagent/hook)`. Default = all.
- **Free-text**: matches against cwd basename + git branch + session id
  prefix.

Filter state is URL-hash-encoded so refresh / hard-reload preserves it. No
filter persistence beyond the session — by design, no surprise saved-state.

### Empty / loading / error states

- **No sessions discovered**: existing session-foundation empty state covers
  it; swimlane shows a centered `"No sessions yet — start `claude` in any
  terminal."` with the same `EmptyState` primitive.
- **Loading (cold start)**: skeleton lanes (3 grey strips at default height)
  fade in for the first 250 ms while `list_sessions` returns. After that, real
  lanes animate in via the standard 200 ms motion.
- **Filtered to zero**: "No sessions match" + a "Clear filter" link.
- **Partial-parse banner**: existing `PartialParseBanner` from
  session-foundation shows above the swimlane area when any visible lane has
  `unparsedCount > 0`, summed across visible lanes ("23 entries unparsed
  across 3 sessions · View raw").
- **IPC error**: red 24 px banner at the top, `--danger`, with the error
  text + a `Retry` button hooked to `rescan()`.

### Connection to existing IPC

This feature **adds zero new Tauri commands**. It consumes:

- `listSessions()` — for the lane roster.
- `getSessionSpans(sessionId, since?)` — backfill for each visible lane on
  first paint, then incremental polls keyed off the `since` cursor.
- `onSessionListChanged` — re-fetches `listSessions()`; reorders lanes.
- `onSessionUpdated(sessionId)` — diff-fetches new spans for that lane via
  `getSessionSpans(id, since=lastSpanTimestamp+1)`.

Per-lane state is `{ spans: Span[], lastSeenTimestamp: number }` held in a
TS-side store (Zustand recommended — first time the architecture proposes it;
left to Designer + Dev to confirm).

### Performance budget

- 30 lanes, 60-min visible window, ~6 spans/sec aggregate (worst observed in
  real corpus): ≥ 30 fps scroll and pan; ≥ 50 fps when only Live edge is
  advancing.
- New jsonl write → visible dot: < 500 ms p95 (the file watcher already gives
  us 250 ms debounced + ~50 ms IPC; budget is the render).
- Cold start to first painted lanes: < 1.5 s on the 777-session corpus.
- Memory: < 250 MB RSS with 30 lanes × 60 min visible.

---

## Acceptance Criteria

> Numbered for QA traceability. Every AC is a thing QA verifies in
> `04-qa-report.md` against the **real Tauri shell** (per the
> `feedback_real_app_launch_qa` memory — Playwright with mocks is supplementary).

1. **Lane roster correctness**. On launch, every session in `listSessions()`
   produces exactly one lane (modulo filter). Lanes are sorted by
   `lastActivityAt` desc by default.

2. **Wall-clock axis is honest**. In a fixture with a 5-minute thinking gap,
   the visible distance between the dot before the gap and the dot after the
   gap matches the time-axis tick scale within ±2 px.

3. **Dot taxonomy is exhaustive**. Every one of the 19 `AgentActionKind`
   variants renders a visible dot in the swimlane (verified by a fixture that
   produces all 19). No kind silently disappears.

4. **Sub-agent bracketed sub-lane** appears within 100 ms of a
   `subagent_dispatch` arriving and collapses within 100 ms of the matching
   `subagent_return`. The post-collapse orange tick mark persists for the rest
   of the session lifetime and the rest of the visible time window.

5. **Live → Rewind transition** happens on shift-scroll or time-axis drag;
   "● LIVE" pill goes dim. Pressing `End` (or clicking the pill) returns to
   live within 200 ms. In Rewind, the dragger line + per-lane span selection
   stays in sync with cursor x at 60 fps.

6. **Density: 30 lanes × 60-min span without UI lag**. With a fixture of 30
   sessions, each containing 60 min of spans averaging 6 spans/min, vertical
   scroll maintains **≥ 30 fps** measured via `performance.now()` deltas
   exposed in dev mode. (Roomy density mode allowed to drop to 20 fps; default
   density must hold 30.)

7. **Latency: jsonl-write → visible dot < 500 ms p95**. Measured by a test
   harness that appends a synthetic span to a fixture jsonl and times until the
   corresponding dot's `data-test-spawn-time` attribute is observed in DOM.
   Run 100 trials; p95 < 500 ms on macOS APFS.

8. **Cold start < 1.5 s** to the first painted lane on the real
   `~/.claude/projects/` corpus (777 sessions today).

9. **Filter set works**. Each of state / source / kind / free-text reduces
   the visible lane count and re-renders within 100 ms. URL hash updates.

10. **Density toggle** `[` / `]` cycles compact/default/roomy and persists to
    the URL hash for the session.

11. **Sticky-live default**. After cold start, all lanes' right edges advance
    at 1 s/s; new spans appear at the right edge without manual interaction.

12. **Sub-lane depth cap honored**. A fixture with 4 levels of nested Task
    spawns shows the deepest 2 sub-lanes inline + a `+2` chip on the parent
    dot of the 3rd-level dispatch. No layout breakage.

13. **Idle visible state**. A lane whose `derivedState === 'idle'` renders
    with the 4 % warm overlay; a `waiting` lane renders the right-edge pulse.
    Verified at the boundary frames (29 s post-last-activity = live; 31 s =
    idle).

14. **Empty filter state** and **partial-parse banner** both render per spec.

15. **Acceptance demo (the v0.2 ship gate)**: a screen recording, archived in
    `docs/features/swimlane-live-view/videos/`, shows ≥ 3 *live* sessions
    producing dots **simultaneously** (not staged sequentially), including at
    least one `mcp_tool_call`, one `skill_invoke`, and one `subagent_dispatch`
    that opens and closes a sub-lane. ≥ 60 s long. This is the artifact Lead
    embeds in the Obsidian ship digest.

16. **Accessibility**: keyboard navigation reaches every lane (`↑`/`↓`/`j`/`k`
    moves the focused lane); `Enter` opens its span list to focus; dot shapes
    discriminate `mcp` / `skill` / `hook` independently of colour
    (color-blind safe). Pulse animations respect `prefers-reduced-motion`.

17. **Real-shell launch evidence**. QA captures ≥ 3 hero screenshots from the
    real Tauri shell window (not headless Chromium): default density,
    Rewind-mode with cursor on a sub-agent dispatch, and a 30-lane stress
    fixture. Plus the AC15 video.

---

## Out of Scope

- **Single-session step/pause/speed replay** — that is v0.3 `replay-node-graph`
  (PRD F2). The swimlane Rewind is *scrubbing* a multi-lane wall-clock, not
  a node-graph step debugger.
- **Skill/MCP frequency aggregates, success rates, sankey** — v0.4 `catalog`
  (PRD F4).
- **Loop / spike / stale auto-detection that re-colours dots or fires
  notifications** — v0.5 `anomaly-detector` (PRD F5). The visual hook for it
  exists in the dot taxonomy (an outlined dot is "failed"; we leave room for
  "loop-suspect" decoration in v0.5) but the detection logic is not in v0.2.
- **Token / cost overlay on lanes** — v0.6 `insights-usage`. We expose token
  cost in the per-dot tooltip only.
- **Compare lanes side-by-side as A/B** — v1.0 `session-compare`.
- **macOS menubar count of "live" lanes** — v0.5 `menubar-notifications`.
  The data is ready (derived state); the platform shell is not.
- **Codex / Cursor actual adapters** — schema is ready (Source filter chip
  exists), but no adapter ships in v0.2.

---

## Open Questions

Documented in `OPEN-QUESTIONS.md` with working assumptions; **none block Dev or
Designer**.

1. **Sub-lane depth > 2.** Nested-of-nested-of-nested Task spawns are rare in
   our corpus (none observed in 777 sessions). Assumption: cap at 2 visible
   sub-lanes + `+N` chip. If real users hit this, we re-spec for v0.3.

2. **Dot density at the live edge during multi-tool bursts.** Claude Code can
   emit 6+ tool calls in <1 s; at the default 10-min view that's < 1 px
   between dots. Assumption: cluster dots <2 px apart into a "stacked dot"
   with a small numeric label (e.g., `⊙3`); hovering expands to a vertical
   inline strip. Needs Designer's eye in `02-design.md`.

3. **Lane sort policy after Rewind.** Sticky-live sorts by recency. In Rewind,
   should lanes re-sort by recency *as of the cursor time*, or stay frozen?
   Assumption: stay frozen (matches the user's mental "I was here when…"
   model). Revisit after dogfood.

4. **Bash failure dot styling vs. v0.5 anomaly outline.** Both use a `--danger`
   outline. Decision: bash failures keep `--danger`. v0.5 anomaly will use a
   distinct treatment (likely a small `!` glyph, TBD). Logged for v0.5 PM.

---

## Priority

**P0 — actively building.** This is the v0.2 hero ship. Reasoning:

- Foundation is shipped; without the swimlane the user-visible v0.2 release is
  "we shipped a list," which competitors give for free.
- The PRD's success metric **"启动到看见第一条 dot 的时间 < 3s"** is a swimlane
  metric, not a list metric. The product literally cannot hit its v0.5 goal
  without this.
- Differentiation per `01-competitors.md`: typed dot taxonomy + sub-agent
  bracketed sub-lane + Tauri-native is unoccupied. Six months of agents-observe
  catching up means we need to ship the typed version *now*.

---

## Success Metrics

- Cold start to first painted lane: **< 1.5 s** (real corpus, 777 sessions).
- jsonl-write → visible dot: **p95 < 500 ms**, p50 < 300 ms.
- Frame rate: **≥ 30 fps** vertical scroll at 30 lanes default density.
- Acceptance demo (AC15) recorded and embedded in the Obsidian ship digest.
- "Did the swimlane reduce my alt-tab count?" — qualitative dogfood note in
  the next milestone, target: ≥ 50 % reduction in self-reported tab cycling.
