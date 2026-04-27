# Pre-compact snapshot — replay-node-graph

_Captured: 

This file was written by the PreCompact hook just before Lead's context
was compacted. The post-compact Lead session should read this first to
understand what was in flight.

## PIPELINE-STATE.json (snapshot)

```json
{
  "$schema_note": "Pipeline state for one feature. Lead writes after every phase transition. Source of truth — survives Lead context compaction.",
  "slug": "replay-node-graph",
  "brief": "v0.3 hero: deep single-session replay with timeline+graph dual view, sub-agent tree, step/scrub/speed controls, real diff renderer. Beat claude-trace-replay + agents-observe.",
  "started_at": "2026-04-27T18:30:00Z",
  "status": "in_progress",
  "_status_values": "in_progress | shipped | aborted | blocked",
  "current_phase": "dev",
  "_phase_values": "pm | designer | dev | qa | reviewer | shipped",
  "phases": {
    "pm": {
      "status": "done",
      "_status_values": "pending | in_progress | done | reject",
      "doc": "00-spec.md",
      "summary": "Single canvas, default Timeline waterfall, toggle to React Flow Graph DAG. Shared playhead/selection/drawer. Sub-agent: inline brackets+indent (Timeline) + group nodes (Graph) + cross-session nav. Frame model: ordinal (Nth span), 1× = 8fps. Beat claude-trace-replay via typed-action depth in drawer (real unified diff for file_edit, two-pane mcp_tool_call, bracket-tree subagent_dispatch). 4 open questions (parser join key, Dagre strategy, diff bundle size, compact-row duration).",
      "started_at": "2026-04-27T18:30:00Z",
      "completed_at": "2026-04-27T18:40:00Z",
      "iteration": 1
    },
    "designer": {
      "status": "done",
      "doc": "02-design.md",
      "summary": "ReplayShell with 3rd mode tab on center pane (Swimlane · Replay), double-click Lane as primary discovery. Timeline: typed-action vocabulary visible (KindIcon+color per kind), 1px orange bracket gutter for sub-agents (depth-stepped opacity 70/55/40/25%), playhead row + 2px left strip, future rows 35% dimmed (WCAG AA). Graph: two-pass Dagre (children inside subagent_dispatch group then groups as outer nodes); fallback single-pass documented. Sub-agent depth>2: bracket stack to depth 4 then cap+↳+N chip+toast suggesting Graph (no depth cap). Cross-session: in-canvas breadcrumb (not new windows). Compact-row duration bar OFF in compact, ON otherwise. Beat-claude-trace-replay = typed-action vocabulary as visual surface + per-kind richer drawer. 6 SVG mockups + 21 new components + ~25 --replay-* tokens added to DESIGN-SYSTEM.md.",
      "started_at": "2026-04-27T18:42:00Z",
      "completed_at": "2026-04-27T19:35:00Z",
      "iteration": 1
    },
    "dev": {
      "status": "pending",
      "doc": "03-tech.md",
      "summary": "",
      "files_touched": [],
      "started_at": null,
      "completed_at": null,
      "iteration": 1
    },
    "qa": {
      "status": "pending",
      "doc": "04-qa-report.md",
      "summary": "",
      "tests_passing": 0,
      "tests_failing": 0,
      "screenshots": 0,
      "videos": 0,
      "started_at": null,
      "completed_at": null,
      "iteration": 1
    },
    "reviewer": {
      "status": "pending",
      "doc": "05-review.md",
      "verdict": null,
      "_verdict_values": "APPROVE | APPROVE_WITH_NITS | REQUEST_CHANGES | BLOCK",
      "summary": "",
      "started_at": null,
      "completed_at": null,
      "iteration": 1
    }
  },
  "lead_decisions": [
    {
      "_example": "Drop and replace this array with real entries",
      "at": "<ISO8601>",
      "decision": "<what Lead decided>",
      "scope": "architecture | scope | priority | design",
      "reasoning": "<why>"
    }
  ],
  "open_questions": [],
  "history": [
    {
      "agent": "unknown",
      "at": "2026-04-27T10:39:58Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-04-27T11:41:18Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-04-27T11:43:23Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-04-27T12:37:16Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-04-27T13:31:32Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-04-27T13:38:41Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-04-27T14:32:48Z",
      "handoff_logged": true
    }
  ],
  "ship": {
    "commit_sha": null,
    "obsidian_digest": null,
    "milestone_entry": null
  }
}
```

## HANDOFFS.md (last 60 lines)

```markdown

---

## unknown @ 2026-04-27T10:39:58Z

(empty — subagent returned no text)

---

## unknown @ 2026-04-27T11:41:18Z

(empty — subagent returned no text)

---

## unknown @ 2026-04-27T11:43:23Z

(empty — subagent returned no text)

---

## unknown @ 2026-04-27T12:37:16Z

(empty — subagent returned no text)

---

## unknown @ 2026-04-27T13:31:32Z

(empty — subagent returned no text)

---

## unknown @ 2026-04-27T13:38:41Z

(empty — subagent returned no text)

---

## unknown @ 2026-04-27T14:32:48Z

(empty — subagent returned no text)
```

## OPEN-QUESTIONS.md

# replay-node-graph — Open Questions & Assumptions

**PM iteration 1, 2026-04-27.** Items here were *decided by PM* per the
no-mid-pipeline-confirmation rule. They are flagged so Designer/Dev can
challenge them with low cost.

---

## Decided assumptions (PM judgment, can be challenged)

### A1 — Default view is Timeline, not Graph
**Assumption**: A vertical waterfall timeline is a better first-read than a
React Flow DAG for "frame by frame, what happened." The DAG is power-user
mode behind a toolbar toggle.
**Why**: User said "frame by frame" — that's chronological, which the timeline
maps to 1:1. The DAG requires zoom/pan even at modest session sizes (200+
spans), which destroys the first-5-seconds comprehension.
**Cost of being wrong**: Low — the toggle is bidirectional and `T` flips
instantly. If the demo crowd preferred Graph default, we change one line.

### A2 — Frame model is ordinal, not timestamp
**Assumption**: `currentFrame` is an integer index into a sorted spans array,
not a millisecond on a wall-clock axis.
**Why**: Step semantics ("advance one event") are clearer; deterministic
ordering for same-timestamp spans; the time ruler still shows wall-clock.
**Cost of being wrong**: Low — we can derive timestamps from the frame index
either way; the API surface (`useReplayStore.currentFrame`) absorbs the change.

### A3 — Speed = frames/sec multiplier, not real-time wall-clock
**Assumption**: 1× = 8 fps replay cadence. We do **not** play at the original
recording speed.
**Why**: A 40-min session at real-time wall-clock takes 40 min to watch — the
opposite of "let me see what happened." trace-replay made the same call.
**Cost of being wrong**: Medium — if users miss the wall-clock feel, we add a
"Realtime" mode later (variable per-frame timing). v0.3 ships with the simple
model.

### A4 — Selection ≠ playhead
**Assumption**: Clicking a span opens its drawer but does not move the
playhead. They are independent state.
**Why**: User pauses at frame 412, then scrolls back to inspect frame 50
without losing their position.
**Cost of being wrong**: Medium — the alternative ("click also rewinds the
playhead") is conceptually simpler but loses the inspection use case. If
users complain, we add a "rewind to selection" button rather than collapsing
the two states.

### A5 — Single canvas with view-toggle, not split panes
**Assumption**: Timeline and Graph share one canvas; the toolbar toggles
between them (with shared playhead/selection).
**Why**: Splitting them shrinks each view; toggling gives each the full
canvas. See spec §Visual model for the full table.
**Cost of being wrong**: Low — Designer can opt for split if Mei's screen
estate allows; code structure absorbs the change.

### A6 — Bookmarks persist via localStorage, not the Rust SessionIndex
**Assumption**: v0.3 bookmarks are per-session, per-app-install, no sync.
**Why**: Scope. Persisting via the IPC means Rust schema changes; localStorage
is 40 LoC.
**Cost of being wrong**: Low — when v0.5 introduces SQLite (F8.6), bookmarks
migrate cleanly; the in-memory model is a `Map<frameIndex, Bookmark>`.

### A7 — `react-diff-viewer-continued` is fine on bundle size
**Assumption**: < 100 kB gzipped, acceptable to add to the main bundle.
**Why**: Used in production by trace-replay and major OSS projects; battle-tested.
**Cost of being wrong**: Low — Q-DEV-2 above asks Dev to measure; if too
large, we lazy-load.

### A8 — Sub-agent rendering depends on parser sidechain-join landing tonight
**Assumption**: The user said the parser sidechain-join is shipping tonight.
We spec around that. AC11 has a degradation path if it doesn't.
**Why**: The user explicitly said it's landing.
**Cost of being wrong**: AC11 degrades to "spans render with `isSidechain`
flag visible but no inline tree." Spec marks the dependency.

### A9 — 4 levels of nesting in timeline; deeper falls back to Graph view
**Assumption**: Beyond 4 levels of sub-agent nesting, the indented timeline
gets visually cramped; Graph view is the better surface.
**Why**: 4 × 16 px = 64 px gutter, which is the upper limit before content
column shrinks meaningfully.
**Cost of being wrong**: Low — easy to bump to 5 or 6 by tweaking
`sublane-indent`. No real-world Claude Code session today has > 4 nesting
levels (per session-foundation observations on the 777-session corpus).

### A10 — Live-mode `+N new` chip lives at canvas bottom, not in the toolbar
**Assumption**: The chip is non-blocking, visually subordinate to the canvas.
**Why**: User in inspection mode shouldn't have a top-bar shouting at them;
the bottom chip is glanceable but ignorable.
**Cost of being wrong**: Low — Designer's call.

---

## Genuine blockers (need Designer or Dev input)

These are restated from the spec's Open Questions section, with extra context.

### Q-DESIGN-1 — Compact-density duration bar
**Context**: At density `[`, rows shrink to 32 px. Do we still render the
right-edge per-row duration bar, or only the dot?
**Recommendation in spec**: No bar at compact.
**Risk if wrong**: Low — visual taste call.

### Q-DEV-1 — React Flow group-node layout
**Context**: For Graph view's sub-agent group nodes, do we run Dagre on the
entire DAG (groups + leaves) or layout groups internally and place groups via
Dagre?
**Recommendation in spec**: Layout groups internally, then place groups via
Dagre — visually cleaner.
**Risk if wrong**: Medium — full-DAG Dagre is simpler to implement but
produces awkward layouts when group nodes are wide. If Dev prototypes both
and the difference is small, take the simple path.

### Q-DEV-2 — `react-diff-viewer-continued` bundle size
**Context**: Need to measure on top of current ~4 MB footprint.
**Action**: Dev runs `bun build --analyze` after adding the dep.
**Risk if wrong**: If > 100 kB gzipped, lazy-load on first `file_edit` drawer
open. Either way, this is solvable.

### Q-PARSER — Sidechain join key
**Context**: The parser sidechain-join landing tonight — what's the join key?
Spec assumes `parentUuid` of first sidechain entry → `uuid` of a main-thread
`subagent_dispatch` span. Is that right?
**Action**: PM asks the parser implementer (or Lead reads the
session-foundation 03-tech.md after the parser update).
**Risk if wrong**: AC11 fails until the join is implemented. We have the
degradation path documented.

### Q-DEV-3 — Cross-session subagent navigation
**Context**: When `subagent_dispatch.childSessionId` is set, do we proactively
subscribe to that child session's events, or only when the user clicks "Open
child session"?
**Recommendation in spec**: Click-only, no auto-subscribe.
**Risk if wrong**: Low — auto-subscribe could be added later as a perf
optimization.

---

## Things deferred to later versions (already in spec out-of-scope)

- Real-time wall-clock playback
- Token-cost hotspot heatmap
- Loop / spike anomaly markers
- Session A/B compare
- AI retrospective
- Export to HTML / video
- Cross-session bookmark sync

---

## Risk register

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Parser sidechain join slips past tonight | Medium | High (AC11 degrades) | Documented degradation path; demo can avoid sub-agent-heavy session |
| 1000-span at 4× drops frames | Medium | High (AC8 fails) | Use React Flow's `nodesDraggable={false}` + viewport culling; consider canvas rendering for timeline DotTrail at compact density |
| `react-diff-viewer-continued` bundle bloat | Low | Medium | Lazy-load on first drawer open |
| User confused by selection ≠ playhead distinction | Medium | Medium | Designer ensures playhead and selection have *visually distinct* treatments (horizontal line vs row background); footer hint bar surfaces "Click to inspect, space to play" |
| Demo session doesn't exercise enough sub-agent depth | Low | Medium | Lead pre-screens 3 candidate sessions before the demo |

## Resume protocol

1. Read `PIPELINE-STATE.json` for exact `current_phase`.
2. Read this file's HANDOFFS tail for the last subagent's verdict.
3. Read the current-phase doc (e.g. `03-tech.md` if Dev just finished).
4. Read `LEAD-SCRATCHPAD.md` for any pre-compact notes the previous Lead left.
5. Resume from `current_phase` — do NOT re-run completed phases.
