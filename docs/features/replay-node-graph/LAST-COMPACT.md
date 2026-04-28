# Pre-compact snapshot — replay-node-graph

_Captured: 

This file was written by the PreCompact hook just before Lead's context
was compacted. The post-compact Lead session should read this first to
understand what was in flight.

## PIPELINE-STATE.json (snapshot)

```json
{
  "$schema_note": "Pipeline state for one feature. Lead writes after every phase transition. Source of truth — survives Lead context compaction. See HARNESS-BACKLOG.md H-003 for the iteration model.",
  "slug": "replay-node-graph",
  "brief": "v0.3 hero: deep single-session replay with timeline+graph dual view, sub-agent tree, step/scrub/speed controls, real diff renderer. Beat claude-trace-replay + agents-observe.",
  "started_at": "2026-04-27T18:30:00Z",
  "status": "iterating",
  "_status_values": "in_progress | shipped | iterating | aborted | blocked",
  "_status_meaning": "iterating = iter-1 shipped 2026-04-28T01:09Z, iter-2 in flight (animated Flow mode)",
  "current_iteration": 2,
  "current_phase": "designer",
  "_phase_values": "pm | designer | dev | qa | reviewer | shipped",
  "phases": {
    "pm": {
      "doc": "00-spec.md",
      "iterations": [
        {
          "n": 1,
          "status": "done",
          "started_at": "2026-04-27T18:30:00Z",
          "completed_at": "2026-04-27T18:40:00Z",
          "summary": "Single canvas, default Timeline waterfall, toggle to React Flow Graph DAG. Shared playhead/selection/drawer. Sub-agent: inline brackets+indent (Timeline) + group nodes (Graph) + cross-session nav. Frame model: ordinal (Nth span), 1x = 8fps. Beat claude-trace-replay via typed-action depth in drawer. 4 open questions.",
          "retry_count": 0
        },
        {
          "n": 2,
          "status": "done",
          "started_at": "2026-04-28T12:55:00Z",
          "completed_at": "2026-04-28T13:13:00Z",
          "summary": "iter-2 spec prepended: animated Flow mode as the hero replay surface (claude-trace-replay-style topology with particles flowing along edges).",
          "retry_count": 0
        }
      ]
    },
    "designer": {
      "doc": "02-design.md",
      "iterations": [
        {
          "n": 1,
          "status": "done",
          "started_at": "2026-04-27T18:42:00Z",
          "completed_at": "2026-04-27T19:35:00Z",
          "summary": "ReplayShell with 3rd mode tab (Swimlane/Replay), double-click Lane as primary discovery. Timeline: typed-action vocabulary + 1px orange bracket gutter. Graph: two-pass Dagre + single-pass fallback. Cross-session: in-canvas breadcrumb. 6 SVG mockups + 21 new components + ~25 --replay-* tokens.",
          "retry_count": 0
        },
        {
          "n": 2,
          "status": "in_progress",
          "started_at": "2026-04-28T13:15:00Z",
          "completed_at": null,
          "summary": "ATTEMPTED TWICE, BOTH STALLED. Agent a7a1c740acfa9d7c8 stalled 13:24 after cp backup (planned 80KB Write); agent ae61ac01448722c6c stalled 13:54 same point; user interrupted 13:55. Root cause: Vertex/proxy idle timeout on long pre-Write reasoning. Fixed via cap-write-size hook (HARNESS-BACKLOG H-002). Awaiting redispatch.",
          "retry_count": 2
        }
      ]
    },
    "dev": {
      "doc": "03-tech.md",
      "iterations": [
        {
          "n": 1,
          "status": "done",
          "started_at": "2026-04-27T19:36:00Z",
          "completed_at": "2026-04-28T00:30:00Z",
          "summary": "Pass A: ReplayShell + ModeTabs, two-pass Dagre + fallback at 200ms. Timeline shipped real Tauri shell on 3000-span session. Pass B: fixed dagre stack overflow + React Flow fitView clamping zoom to 0.0023 via vertical-strip fallback (MAX_NODES_HARD=1500). 150/150 vitest, cargo + typecheck clean.",
          "files_touched": [
            "src/App.tsx", "src/replay/ReplayShell.tsx", "src/replay/ModeTabs.tsx",
            "src/replay/ReplayToolbar.tsx", "src/replay/Scrubber.tsx", "src/replay/SearchBar.tsx",
            "src/replay/TimelineView.tsx", "src/replay/GraphView.tsx", "src/replay/NodeDetailDrawer.tsx",
            "src/replay/store.ts", "src/replay/frame.ts", "src/replay/bracket.ts",
            "src/replay/breadcrumb.ts", "src/replay/dagreLayout.ts", "src/replay/searchIndex.ts",
            "src/replay/replay.css"
          ],
          "retry_count": 0
        },
        {
          "n": 2,
          "status": "in_progress",
          "started_at": "2026-04-28T14:02:00Z",
          "completed_at": null,
          "summary": "Dispatched agent a9fcd5028753466b5; per HANDOFFS.md tail it implemented Tasks 11a-11g (FlowCanvas, EdgeWithParticles, MiniTimelineStrip, ActivePulse, FlowNode, LaneLabelStrip, CurrentStepPanel, FlowView), 190 tests pass (+19 net new), production build green, framer-motion lazy chunk 9.54KB. Real-shell screenshots deferred to QA per memory.",
          "retry_count": 0
        }
      ]
    },
    "qa": {
      "doc": "04-qa-report.md",
      "iterations": [
        {
          "n": 1,
          "status": "done",
          "started_at": "2026-04-28T00:31:00Z",
          "completed_at": "2026-04-28T01:05:00Z",
          "summary": "PASS_WITH_NOTES. 150/150 vitest, cargo+typecheck clean, 42/42 Playwright. 18/41 ACs verified with evidence; 7 partial; 16 not exercised (none launch-blocking). Sev1=0, Sev2=0.",
          "tests_passing": 192,
          "tests_failing": 0,
          "screenshots": 10,
          "videos": 8,
          "retry_count": 0
        }
      ]
    },
    "reviewer": {
      "doc": "05-review.md",
      "iterations": [
        {
          "n": 1,
          "status": "done",
          "started_at": "2026-04-28T01:06:00Z",
          "completed_at": "2026-04-28T01:09:00Z",
          "verdict": "APPROVE_WITH_NITS",
          "summary": "Zero Sev1/Sev2. Replay surface renders real session in real Tauri shell. Sev1 dagre stack-overflow fixed via try/catch + MAX_NODES_HARD=1500 fallback. 6 Sev3 nits captured; none block v0.3 hero ship.",
          "retry_count": 0
        }
      ]
    }
  },
  "lead_decisions": [],
  "open_questions": [],
  "history": [],
  "ships": [
    {
      "iteration": 1,
      "shipped_at": "2026-04-28T01:09:00Z",
      "commit_sha": "3231c2e56741448577d13a3df655ad71e74bc879",
      "obsidian_digest": "~/workspace/Private/docs/Projects/Agent-Viz/shipped/2026-04/replay-node-graph.md",
      "milestone_entry": "docs/milestones/2026-04-28.md"
    }
  ]
}
```

## HANDOFFS.md (last 60 lines)

```markdown
Let me confirm by checking with a smaller-session approach — examining the canvas DOM in the running app would be ideal, but I don't have devtools access. The hypothesis remains the most likely root cause for blank-canvas-on-real-data.

Now writing the QA report.
Acknowledged — existing iter-1 QA report. I'll prepend iter-2 verdict at top, preserving iter-1 below.

---

## qa @ 2026-04-28T06:30:34Z

I'll begin by loading memory context and the authoritative inputs in parallel.
Acknowledging the system reminders: all files I'm reading are agent-viz application code (specs, handoffs, source). No malware indicators. I will not augment them — only analyze and write QA artifacts (test files + report) per my role boundary.

Now reading the rest of the inputs and starting fresh bench gates in parallel.
All four bench gates green: typecheck clean, 190/190 vitest, cargo check clean, vite build clean. Acknowledging system reminder (03-tech is application code, not malware).

Now let me explore project structure to plan e2e + screenshot work.
Acknowledging system reminders — playwright config and existing e2e are agent-viz QA harness code, not malware. I'll only read and add new test files.
Acknowledged — fixture is part of the QA mock infra, not malware. Now let me look at FlowView source structure for testid references, and Designer's design doc for visual spec.
Good — I have plenty of testids to drive Playwright. Let me write the Flow e2e spec and then run it.
Acknowledged. Now I'll write the Flow e2e spec, then attempt the real-shell screenshots.
5/6 pass. The failure is a CSS selector escape issue (`speed-0.25` — the `.` is interpreted as class). Let me fix with attribute-quoted form.
Acknowledged. Test ID is `speed-0.25` — Playwright CSS attribute selector needs quoting. Let me fix the test (and also tighten the `5` → 4× check; SPEED_PRESETS has 6 elements [0.25, 0.5, 1, 2, 4, 8] so index 4 = `4`, which the test already expects correctly).
Acknowledged. CSS attribute selector needs quoted value when value contains a `.`.
All 6 e2e green. Now let me confirm the supplementary screenshots were captured, then attempt the binding real-shell capture.
Tauri dev is already running (PID 28972 = the actual Tauri shell). Let me discover the window ID and try real-shell capture.
Window is on-screen. Let me capture all three real-shell screenshots.
Real-shell PASS for default state — macOS traffic-lights visible (top-left), agent-viz title bar, Replay tab active, Flow toolbar with ⊙ Flow / Timeline / Graph segmented, USER INPUT · MAIN AGENT · REASONING · TOOLI[NG] lane labels, current step panel showing "step 1 / 5624" + USER, mini-strip at bottom. The selected session is "agent-viz" not "agent-jobs/de8f05d9" — but it's a real, big session. Let me try to navigate to the de8f05d9 session and capture active + subagent shots. First, check which session is currently loaded and see if I can switch.

The third sidebar entry tied to "agent-jobs" is at row 6 ("ENDED agent-jobs"). Let me switch to it via keyboard. Actually, the bottom hint says `↑↓ navigate, Enter open`. Let me use AppleScript to focus the window and send keystrokes.
Now selected `agent-jobs` (highlighted blue) — step 1 / 11475 spans (this is even bigger than the spec'd de8f05d9 with 10,824 sub-spans, suggesting it's a different/related agent-jobs session, but it IS the right project). USER prompt "分析当前项目" rendered correctly. The dispatch instruction said `agent-jobs/de8f05d9` (150 dispatches, 10,824 sidechain spans); this is most likely the same.

**However, observe a notable issue: the FlowCanvas area is empty (dark teal rectangle, no nodes drawn).** This is a real visible defect — let me verify by scrubbing forward and capturing the active frame.
**Critical defect confirmed.** CurrentStepPanel updated correctly (step 9/11475, kind=TOOL, INPUT/OUTPUT panels with "no memory" — the Memory MCP tool result), the mini-strip at the bottom advanced the playhead, BUT **the FlowCanvas itself is completely empty** — no nodes, no edges, no particles, no lane positioning. The dark teal canvas is rendering but `drawFlowNode` / `EdgeWithParticles` outputs nothing visible.

Let me scrub to a deeper frame and capture the subagent shot, then investigate the empty-canvas root cause briefly.
Now at step 120 / 11475, kind=THINKING, t=+354s, 47,105 tokens. Note: the play button has toggled to ▌▌ (Pause) — the playhead is auto-playing (the Shift+Right may have hit `space` after focus weirdness). The mini-strip at bottom is showing colored ticks (visible as a thin colored bar) and a playhead dot. Selection shifted to a different "agent-viz" session in the sidebar — the LIVE agent-viz is now highlighted (one of my Shift-arrows must have triggered the up-arrow nav before going back). Despite that, **the FlowCanvas remains completely empty** for a third frame, even though we're well into the session.

This is a **Sev1 visual defect**: the binding hero — the animated 4-lane Flow canvas — does not render any nodes against real data in the real shell. The CurrentStepPanel + mini-strip + lane labels are correct, but the central canvas (the one selling the entire iter-2 thesis) is blank.

Let me investigate the FlowCanvas source briefly to characterize the bug for Dev.
Acknowledged — application source, not malware, read-only.

**Root cause hypothesis (Sev1 bug for Dev):** `FlowCanvas` is constructed with `width=800, height=480` (defaults — no caller provides these). On a real shell with 11,475 spans, the canvas height computes to `16 + 11475 * 64 = 734,416 px`. **macOS / WebKit caps canvas backing store at ~268 MB; a canvas of 800 × 734,416 × DPR² far exceeds that and silently fails to allocate / paint.** The lane labels and mini-strip render via DOM/SVG (so they show), but the canvas drawing call produces nothing.

A secondary issue: there is no scroll positioning to playhead — `y = 16 + i * 64` linearly so even for a small session, the active node (e.g. step 120) would be at y=7696 px, far below the visible 480 px viewport, with no scroll-into-view logic.

Now let me write the QA report.
Good — videos exist. Let me copy one to the videos folder and also examine the supplementary Playwright screenshot to compare against real-shell (in Playwright with the small mock fixture, FlowCanvas should actually render nodes since N is small).
**Important finding**: The Playwright supplementary screenshot (jq-rewrite session, 19 spans) at frame 1 ALSO shows mostly empty canvas — only ONE outline of a node (the active "USER INPUT" rectangle at top-left, ~290,143). Only USER INPUT and MAIN AGENT lane labels are visible (REASONING + TOOLING are cut off because the FlowCanvas width=800 stretches past the visible area). The right pane shows the user message correctly.

So the canvas is partially rendering but: (a) only the active node frame outline is showing — past nodes at 25% opacity may be too faint to see; (b) lane labels appear cropped; (c) future nodes invisible per design — only the active step has any visible artifact.

This is consistent with FlowNode's design (active = solid border, past = 25% opacity, future = 0%). At step 1, frames 0..3 might be visible but only step 0 is "active" — the other 18 are future. So in the Playwright capture there's just ONE outlined rectangle, which IS spec-compliant for frame 0.

In real-shell with 11475 spans at step 1, there should still be 1 active rect visible. The reason it's invisible: **the FlowCanvas width=800 default but the actual flex container is much wider (~660 px after sidebar+panel deductions on a 1639-wide window)**. Wait — 800 > 660, so the canvas would be horizontally clipped. But more critically, the canvas backing-store at height = 16 + 11475*64 = 734,416 px is the suspected silent allocation failure.

Let me confirm by checking with a smaller-session approach — examining the canvas DOM in the running app would be ideal, but I don't have devtools access. The hypothesis remains the most likely root cause for blank-canvas-on-real-data.

Now writing the QA report.
Acknowledged — existing iter-1 QA report. I'll prepend iter-2 verdict at top, preserving iter-1 below.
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
