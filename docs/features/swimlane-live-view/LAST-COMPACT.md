# Pre-compact snapshot — swimlane-live-view

_Captured: 

This file was written by the PreCompact hook just before Lead's context
was compacted. The post-compact Lead session should read this first to
understand what was in flight.

## PIPELINE-STATE.json (snapshot)

```json
{
  "$schema_note": "Pipeline state for one feature. Lead writes after every phase transition. Source of truth — survives Lead context compaction.",
  "slug": "swimlane-live-view",
  "brief": "v0.2 hero view: per-session swimlane with real-time AgentAction dots flowing left→right; Live↔Rewind toggle; the 'who's busy across my 5 terminals' answer (PRD F1, US-1).",
  "started_at": "2026-04-27T09:30:00Z",
  "status": "in_progress",
  "_status_values": "in_progress | shipped | aborted | blocked",
  "current_phase": "dev",
  "_phase_values": "pm | designer | dev | qa | reviewer | shipped",
  "phases": {
    "pm": {
      "status": "done",
      "_status_values": "pending | in_progress | done | reject",
      "doc": "00-spec.md",
      "summary": "Per-session 48px lane with persistent dot trail on wall-clock axis; 19 AgentAction kinds → kind-color + shape (a11y). Sub-agent = bracketed temporary sub-lane (expand on dispatch, collapse on return, persistent orange tick). ⌘E toggles elastic-gap mode (silences >30s compress to 12px). Top competitor agents-observe — steal dot-flow + Live↔Rewind, reject span-index axis. Key ACs: jsonl→dot p95 <500ms, 30 lanes × 60min ≥30fps, ≥3 simultaneously-live demo video.",
      "started_at": "2026-04-27T09:29:45Z",
      "completed_at": "2026-04-27T09:36:00Z",
      "iteration": 1
    },
    "designer": {
      "status": "done",
      "started_at": "2026-04-27T09:36:30Z",
      "doc": "02-design.md",
      "summary": "Three-pane layout (200 SessionList | 880 Swimlane | 360 RightPane) at 1440 wide. SessionList shrinks but stays — kbd nav matters. Confirmed PM's bracketed sub-lane. Burst clusters = 22×12 capsule tinted by dominant kind (capsule, not bar). 30+ lane density: ended → 16px strip, idle-no-activity → collapsible '── N idle ──' divider, [ for compact (32px). Recommended Zustand for state. Added 6 SVG mockups + ~30 new tokens + 18 new components to DESIGN-SYSTEM.md. Risks: rAF stampede, slide/spawn collision, small-dot light-mode legibility, sub-lane layout shift, incremental burst recompute.",
      "completed_at": "2026-04-27T09:51:29Z",
      "iteration": 1
    },
    "dev": {
      "status": "in_progress",
      "started_at": null,
      "doc": "03-tech.md",
      "summary": "",
      "files_touched": [],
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
      "at": "2026-04-27T09:29:45Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-04-27T09:38:05Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-04-27T09:51:29Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-04-27T09:56:46Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-04-27T09:59:55Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-04-27T10:07:58Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-04-27T10:11:22Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-04-27T10:12:47Z",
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

## unknown @ 2026-04-27T09:29:45Z

(empty — subagent returned no text)

---

## unknown @ 2026-04-27T09:38:05Z

(empty — subagent returned no text)

---

## unknown @ 2026-04-27T09:51:29Z

(empty — subagent returned no text)

---

## unknown @ 2026-04-27T09:56:46Z

(empty — subagent returned no text)

---

## unknown @ 2026-04-27T09:59:55Z

(empty — subagent returned no text)

---

## unknown @ 2026-04-27T10:07:58Z

(empty — subagent returned no text)

---

## unknown @ 2026-04-27T10:11:22Z

(empty — subagent returned no text)

---

## unknown @ 2026-04-27T10:12:47Z

(empty — subagent returned no text)
```

## OPEN-QUESTIONS.md

# swimlane-live-view — Open Questions

> Documented per CLAUDE.md: PM does not ask the user mid-pipeline. Each
> question has a working assumption; Designer / Dev proceed on the
> assumption. Revisit at `04-qa-report.md` time.

---

## Q1 — Sub-lane depth > 2

**Assumption**: cap visible sub-lanes at depth 2; deeper dispatches collapse
to a `+N` chip on the parent dispatch dot. None of the 777 corpus sessions
exhibit depth > 2.

**Risk**: low.
**Revisit if**: a real session in dogfood goes 3-deep and the chip is
unreadable.

---

## Q2 — Burst clustering at the live edge

**Assumption**: dots within < 2 px of each other (i.e., sub-second clusters
in the 10-min view) collapse to a "stacked dot" with a numeric chip
(e.g., `⊙3`). Hover expands to a vertical inline strip.

**Risk**: medium — Designer needs to draw this. If the chip eats too much
visual weight we should consider a thin vertical bar instead.
**Revisit at**: `02-design.md`.

---

## Q3 — Lane sort policy in Rewind

**Assumption**: in Rewind mode, lane order stays *frozen* at whatever it was
when Rewind started — don't re-sort by recency-as-of-cursor. Mei's mental
model is "the lanes were laid out like this when I clicked back; let me
trace across them spatially."

**Risk**: low.
**Revisit if**: dogfood shows users expecting the lanes to re-sort.

---

## Q4 — Bash failure outline vs. v0.5 anomaly outline

**Assumption**: bash failures own `--danger` outlined dot today. v0.5
anomaly detector will use a distinct treatment (likely small `!` glyph or
`--warn` overlay). PM-for-anomaly inherits this constraint.

**Risk**: low — strictly forward-compatible.

---

## Q5 — Per-lane state store: Zustand vs. roll-our-own

**Assumption**: per-lane state (`spans`, `lastSeenTimestamp`, scroll/pan
position) is held in a Zustand store. session-foundation didn't introduce a
global store; this is the first feature that needs cross-component sharing
(swimlane lane ↔ session-list selection ↔ right-pane span list). Per
ARCHITECTURE.md note from session-foundation, "reach for Zustand before
Redux."

**Risk**: low — a documented architectural decision.
**Revisit at**: Dev's `03-tech.md`. Lead may want to mirror the choice into
ARCHITECTURE.md once Dev confirms.

---

## Q6 — Filter persistence beyond URL hash

**Assumption**: filter state lives in URL hash only (good for refresh; lost
across app restarts). No localStorage persistence in v0.2; intentionally no
"saved view" surface.

**Risk**: low.
**Revisit if**: dogfood shows users repeatedly typing the same filter.

---

## Q7 — Dot tooltip vs. right-pane span row click target

**Assumption**: hovering a dot shows a 280 px tooltip (kind, summary,
duration, token cost). Clicking the dot scrolls + highlights the
corresponding row in the right-pane span list. Right-click is reserved for
v0.3 (no menu in v0.2).

**Risk**: low.

## Resume protocol

1. Read `PIPELINE-STATE.json` for exact `current_phase`.
2. Read this file's HANDOFFS tail for the last subagent's verdict.
3. Read the current-phase doc (e.g. `03-tech.md` if Dev just finished).
4. Read `LEAD-SCRATCHPAD.md` for any pre-compact notes the previous Lead left.
5. Resume from `current_phase` — do NOT re-run completed phases.
