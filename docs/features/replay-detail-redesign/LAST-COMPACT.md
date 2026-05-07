# Pre-compact snapshot — replay-detail-redesign

_Captured: 

This file was written by the PreCompact hook just before Lead's context
was compacted. The post-compact Lead session should read this first to
understand what was in flight.

## PIPELINE-STATE.json (snapshot)

```json
{
  "$schema_note": "Pipeline state for one feature. Lead writes after every phase transition. Source of truth — survives Lead context compaction.",
  "slug": "replay-detail-redesign",
  "brief": "Replay tab session detail page redesign: (1) duplicate title between page header and MAIN AGENT block; (2) SUB-AGENTS area defaults to 'active' filter, hiding 9 stuck/done subagents → user sees 'No sub-agents match this filter'. Need: rework info hierarchy to remove duplicate title; smarter default state for subagent list (show all, or auto-pick a non-empty tab); make main agent + all subagents topology/status visible at a glance.",
  "started_at": "2026-05-06T00:00:00Z",
  "status": "in_progress",
  "_status_values": "in_progress | shipped | aborted | blocked",
  "current_phase": "reviewer",
  "_phase_values": "pm | designer | dev | qa | reviewer | shipped",
  "phases": {
    "pm": {
      "status": "done",
      "doc": "00-spec.md",
      "summary": "Surgical UX hotfix: drop duplicated prompt body from MainAgentStrip; add default 'All' pill + auto-recovery when active filter resolves to 0; reset subAgentStatusFilter on session switch. Underlying 'stuck' misclassification flagged separable, added to roadmap as replay-subagent-status-classifier-fix.",
      "started_at": "2026-05-06T00:00:00Z",
      "completed_at": "2026-05-06T06:20:13Z",
      "iteration": 1
    },
    "designer": {
      "status": "done",
      "doc": "02-design.md",
      "summary": "MainAgentStrip slimmed (72→48px, single-row, last-action breadcrumb, counters spans·files·tokens·started). SubAgentRollup gets default-active 'All' chip (dot-less, leftmost). New RollupRecoveryNotice (32px inline notice, 200ms implicit auto-reset + explicit 'Show all' CTA). 'stuck' bucket = hollow-ring dot variant. Per-session filter reset. Zero new tokens.",
      "started_at": "2026-05-06T06:20:13Z",
      "completed_at": "2026-05-06T06:26:41Z",
      "iteration": 1
    },
    "dev": {
      "status": "done",
      "doc": "03-tech.md",
      "summary": "MainAgentStrip slimmed (drops duplicated prompt, adds counters + LAST breadcrumb). SubAgentRollup gets default-active 'All' chip + stuck hollow-ring dot. RollupRecoveryNotice 32px inline + 200ms auto-reset. Per-session filter reset in store.setSelectedSessionId. 33 new tests, 547/547 passing, typecheck clean.",
      "files_touched": [
        "src/replay/selectors/relTime.ts",
        "src/replay/selectors/deriveMainAgentCounters.ts",
        "src/replay/selectors/deriveLastAction.ts",
        "src/replay/RollupRecoveryNotice.tsx",
        "src/replay/MainAgentStrip.tsx",
        "src/replay/SubAgentRollup.tsx",
        "src/replay/SubAgentCardList.tsx",
        "src/replay/store.ts",
        "src/replay/replay.css"
      ],
      "started_at": "2026-05-06T06:26:41Z",
      "completed_at": "2026-05-06T06:37:31Z",
      "iteration": 1
    },
    "qa": {
      "status": "done",
      "doc": "04-qa-report.md",
      "summary": "PASS. Real Tauri shell against user's own session data confirms redesign works end-to-end. All 14 ACs pass, all 5 Dev risks verified. 6 screenshots + 2 videos. 13 Playwright e2e passing.",
      "tests_passing": 13,
      "tests_failing": 0,
      "screenshots": 6,
      "videos": 2,
      "started_at": "2026-05-06T06:37:31Z",
      "completed_at": "2026-05-06T06:45:29Z",
      "iteration": 1
    },
    "reviewer": {
      "status": "in_progress",
      "doc": "05-review.md",
      "verdict": null,
      "_verdict_values": "APPROVE | APPROVE_WITH_NITS | REQUEST_CHANGES | BLOCK",
      "summary": "",
      "started_at": null,
      "completed_at": null,
      "iteration": 1
    }
  },
  "lead_decisions": [],
  "open_questions": [],
  "history": [
    {
      "agent": "unknown",
      "at": "2026-05-06T06:20:07Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-05-06T06:20:13Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-05-06T06:26:41Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-05-06T06:37:31Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-05-06T06:45:29Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-05-06T06:49:20Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-05-06T06:52:01Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-05-06T06:56:04Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-05-06T07:00:25Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-05-06T07:10:49Z",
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

## unknown @ 2026-05-06T06:20:07Z

(empty — subagent returned no text)

---

## unknown @ 2026-05-06T06:20:13Z

(empty — subagent returned no text)

---

## unknown @ 2026-05-06T06:26:41Z

(empty — subagent returned no text)

---

## unknown @ 2026-05-06T06:37:31Z

(empty — subagent returned no text)

---

## unknown @ 2026-05-06T06:45:29Z

(empty — subagent returned no text)

---

## unknown @ 2026-05-06T06:49:20Z

(empty — subagent returned no text)

---

## unknown @ 2026-05-06T06:52:01Z

(empty — subagent returned no text)

---

## unknown @ 2026-05-06T06:56:04Z

(empty — subagent returned no text)

---

## unknown @ 2026-05-06T07:00:25Z

(empty — subagent returned no text)

---

## unknown @ 2026-05-06T07:10:49Z

(empty — subagent returned no text)
```

## OPEN-QUESTIONS.md

# replay-detail-redesign — OPEN QUESTIONS

PM-seeded. Designer / Dev append answers as they go.

## Q-DESIGN-1 — counter set in MainAgentStrip
Spec calls for `<spans> · <files> · <tokens> · started <relative>`.
Is this the right four for the metadata line, or do we want
`<messages> · <tools> · <files> · <duration>`? Either is in-data.
Owner: Designer.

## Q-DESIGN-2 — "All" pill visual treatment
Same chip style as bucket pills (neutral color, e.g. `--color-fg-secondary`)
or a subtler text-only treatment to signal "no filter"? Spec accepts either;
Designer to pick.

## Q-DESIGN-3 — last-action breadcrumb format
Format proposed in spec: `last: Bash → npm test (12s ago)`. Designer to
confirm separator (`→` vs `·`), tense, and truncation rule for long argv.

## Q-DEV-RESET-FILTER — where to reset filter on session switch
AC7 requires `subAgentStatusFilter` resets to `null` when the user picks a
new session. Locus options:
- a) `useReplayStore.setSelectedSessionId` reducer (clean, central)
- b) `<AgentDetail>` mount/effect (local, easier to revert)
Spec defers to Dev. Acceptance is observable behavior, not implementation.

## Q-DEV-STUCK-CLASSIFIER — separate ticket, NOT in this feature's scope
`deriveSubAgentStatus.ts` buckets a Task subagent as `stuck` when:
- parent is live, AND
- no `subagent_return` span seen on parent timeline, AND
- max(span.timestamp) > 60_000ms ago

For Task subagents whose completion event lives on the *child* session's
JSONL (not synthesized into the parent's spans), this fires false-positive
"stuck" forever. Possible fixes (out of scope here):
- a) Synthesize a `subagent_return` on the parent when child session ends.
- b) Cross-reference child session terminal status during derivation.
- c) Add a 6th bucket "completed-elsewhere" for this specific case.

Owner: Dev, after this redesign ships. Tracked in roadmap as
`replay-subagent-status-classifier-fix`.

## Resume protocol

1. Read `PIPELINE-STATE.json` for exact `current_phase`.
2. Read this file's HANDOFFS tail for the last subagent's verdict.
3. Read the current-phase doc (e.g. `03-tech.md` if Dev just finished).
4. Read `LEAD-SCRATCHPAD.md` for any pre-compact notes the previous Lead left.
5. Resume from `current_phase` — do NOT re-run completed phases.
