# Pre-compact snapshot — main-agent-strip-counters-split

_Captured: 

This file was written by the PreCompact hook just before Lead's context
was compacted. The post-compact Lead session should read this first to
understand what was in flight.

## PIPELINE-STATE.json (snapshot)

```json
{
  "$schema_note": "Pipeline state for one feature. Lead writes after every phase transition. Source of truth — survives Lead context compaction.",
  "slug": "main-agent-strip-counters-split",
  "brief": "v0.4.12 hotfix on MainAgentStrip counter row. (1) Split MAIN vs SUB tokens (real session: MAIN 30.8M / SUB 81.3M / 1 QA dispatch alone ). (2) Use pew-style weighted token math + show $X.XX cost (current flat sum overcounts cacheRead 50%). (3) Show both wall-clock AND active-duration (current 25h session = ~1.35h actual). (4) Exclude acompact snapshots from counts (~22% inflation). (5) Files counter splits MAIN vs SUB. See ROADMAP §main-agent-strip-counters-split L731-806.",
  "started_at": "2026-05-07T18:35:00Z",
  "status": "in_progress",
  "_status_values": "in_progress | shipped | aborted | blocked",
  "current_phase": "pm",
  "_phase_values": "pm | designer | dev | qa | reviewer | shipped",
  "phases": {
    "pm": {
      "status": "in_progress",
      "_status_values": "pending | in_progress | done | reject",
      "doc": "00-spec.md",
      "summary": "",
      "started_at": "2026-05-07T18:35:00Z",
      "completed_at": null,
      "iteration": 1
    },
    "designer": {
      "status": "pending",
      "doc": "02-design.md",
      "summary": "",
      "started_at": null,
      "completed_at": null,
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
      "at": "2026-05-07T12:17:22Z",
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

## unknown @ 2026-05-07T12:17:22Z

(empty — subagent returned no text)
```

## OPEN-QUESTIONS.md

(none)

## Resume protocol

1. Read `PIPELINE-STATE.json` for exact `current_phase`.
2. Read this file's HANDOFFS tail for the last subagent's verdict.
3. Read the current-phase doc (e.g. `03-tech.md` if Dev just finished).
4. Read `LEAD-SCRATCHPAD.md` for any pre-compact notes the previous Lead left.
5. Resume from `current_phase` — do NOT re-run completed phases.
