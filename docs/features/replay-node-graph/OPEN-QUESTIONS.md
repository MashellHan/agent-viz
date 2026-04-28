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

---

## Iter-3 open questions (2026-04-28)

Items below were specced (PM judgment) but flagged for Designer/Dev to challenge.

1. **Q-DEV-3-1 (DOM vs Canvas2D for nodes)** — iter-3 § 4 recommends DOM-rendered nodes layered over a Canvas2D lane background (escapes the CSS-variable trap and the icon-overlay coordination problem in one move). Dev to validate this hits the iter-1 perf ACs (1000-span replay at 4× without dropping frames). Fallback: stay Canvas2D + add `KIND_META_HEX` literal-hex table.

2. **Q-DESIGN-3-1 (Panel title wording)** — "STEP INSPECTOR" is PM's placeholder. Designer to pick the final string (≤ 18 chars, all-caps, plain English, no jargon). Candidates considered: STEP INSPECTOR / CURRENT STEP / NOW PLAYING / WHAT'S HAPPENING. Whichever Designer picks must score on the 3-second discoverability AC (#88 in 00-spec.md).

3. **Q-DESIGN-3-2 (Actions row visual treatment)** — Buttons inside a 380px panel can stack 2 wide. Designer to choose chip vs full-width button vs icon-row. Constraint: room for 4 buttons in the worst case (mcp_tool_call: copy args, copy result, prev step, next step).

4. **Q-DEV-3-2 (Particle stability)** — Verify that switching the SVG path id from `useId()` to a deterministic hash of `(prevFrameIdx, currentFrameIdx)` actually keeps `<animateMotion>` from resetting on every render. If WebKit still remounts on `d` attribute change, switch to a Canvas2D particle pass driven by `requestAnimationFrame`.

5. **Q-DESIGN-3-3 (Scrub map at top of layout)** — Moving the strip above the canvas (iter-3 § 4) is a strong inversion of the iter-2 placement. Designer to validate this does not collide visually with the toolbar/breadcrumb stack already at the top of the shell. Alternative if conflict: keep strip at bottom but extend it full-width across canvas + panel zones, and add a 2px playhead pin that crosses both as the unifying element.
