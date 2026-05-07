# Pre-compact snapshot — subagent-status-and-roster-fix

_Captured: 

This file was written by the PreCompact hook just before Lead's context
was compacted. The post-compact Lead session should read this first to
understand what was in flight.

## PIPELINE-STATE.json (snapshot)

```json
{
  "$schema_note": "Pipeline state for one feature. Lead writes after every phase transition. Source of truth — survives Lead context compaction.",
  "slug": "subagent-status-and-roster-fix",
  "brief": "v0.4.10 hotfix on Replay SUB-AGENTS tier. Bug 1: all dispatches misclassified as 'stuck' because parser.rs never emits subagent_return — fix tool_result→subagent_return in parser.rs (99.3% join rate verified). Bug 2: roster cards (PM/DESIGNER/DEV/QA/REVIEWER) all empty + every dispatch piles into OTHER ×9+ because parser hardcodes child_session_id:None and never reads agent-*.meta.json — implement layered join (hook-driven .claude/agent-viz-state/dispatches.jsonl primary; agent-*.meta.json reverse-lookup fallback). See ROADMAP §subagent-status-and-roster-fix L542-635.",
  "started_at": "2026-05-07T17:35:00Z",
  "status": "in_progress",
  "_status_values": "in_progress | shipped | aborted | blocked",
  "current_phase": "dev",
  "_phase_values": "pm | designer | dev | qa | reviewer | shipped",
  "phases": {
    "pm": {
      "status": "done",
      "_status_values": "pending | in_progress | done | reject",
      "doc": "00-spec.md",
      "summary": "Two-bug P0 hotfix on Replay SUB-AGENTS tier. Bug 1: parser never emits subagent_return → all dispatches age into 60s 'stuck' bucket; fix = parser branch joining tool_use_id↔tool_result.tool_use_id (99.3% empirical hit). Bug 2: dispatch↔child join never made → every sub-agent into OTHER; fix layered (SubagentStop hook writes .claude/agent-viz-state/dispatches.jsonl primary → meta.json reverse-lookup fallback → dynamic roster via list_agent_roles → OTHER ceiling). 21 ACs (5 Bug-1, 7 Bug-2, 5 regression, 4 real-shell evidence). Differentiation: persona-first roster + layered fail-soft join. Top risk: meta.json schema undocumented (CC-internal, already migrated once) — held to fallback only.",
      "started_at": "2026-05-07T17:35:00Z",
      "completed_at": "2026-05-07T17:41:00Z",
      "iteration": 1
    },
    "designer": {
      "status": "done",
      "doc": "02-design.md",
      "summary": "Small design surface (data-plane fix). Q-DESIGN-1: 8px inset glyph (✓/✕) inside existing role-card dot for non-color disambiguation. Q-DESIGN-2: keep 5-state taxonomy (no new 'unknown') — post-fix existing visuals are legible. Q-DESIGN-3: hide-when-empty for OTHER as the visible proof of the fix. Zero new tokens / components. Hero moment: tablist reads `Done 5 · Failed 0` after a real /feature end-to-end. One Q-DEV-5 (rename aria-label state tokens 'recently-finished'→'done', 'error'→'failed').",
      "started_at": "2026-05-07T17:41:00Z",
      "completed_at": "2026-05-07T17:45:00Z",
      "iteration": 1
    },
    "dev": {
      "status": "done",
      "doc": "03-tech.md",
      "summary": "Bug 1: parser.rs emits subagent_return on tool_result join (Layer 1). Bug 2: layered (Layer 2 = persist-dispatch.sh hook → .claude/agent-viz-state/dispatches.jsonl primary; Layer 3 = meta.json reverse-lookup fallback; OTHER ceiling). roleRoster dynamic via list_agent_roles. Visual: ✓/✕ inset glyphs on role-card dot + SubAgentCard badges; hide-OTHER-when-empty. Q-DEV-5 aria-label rename done. 39 cargo + 724 vitest pass; cargo check + typecheck + build clean.",
      "files_touched": [
        "src-tauri/src/parser.rs",
        "src-tauri/src/model.rs",
        "src-tauri/src/session_index.rs",
        "src/types/agent.ts",
        "src/replay/SubAgentRosterStrip.tsx",
        "src/replay/SubAgentCard.tsx",
        "src/replay/replay.css",
        "src/App.css",
        ".claude/hooks/persist-dispatch.sh",
        ".claude/settings.json"
      ],
      "started_at": "2026-05-07T17:45:00Z",
      "completed_at": "2026-05-07T18:10:00Z",
      "iteration": 1
    },
    "qa": {
      "status": "fail",
      "doc": "04-qa-report.md",
      "summary": "FAIL 14/21. Real Tauri shell on live 448-turn session reads 'Active 0 · All 74 · Done 0 · Failed 74' — AC5/AC18/AC19/AC21 missed. Root cause: persist-dispatch.sh:37-39 field-name aliases don't match actual Claude Code SubagentStop payload schema → empty tool_use_id + empty agentType in dispatches.jsonl. Layer 3 meta.json fallback also fails to promote historical dispatches to 'done'. Regression guard intact (15/15 e2e green).",
      "tests_passing": 786,
      "tests_failing": 0,
      "screenshots": 8,
      "videos": 2,
      "started_at": "2026-05-07T18:10:00Z",
      "completed_at": "2026-05-07T18:23:00Z",
      "iteration": 1
    },
    "dev_iter2": {
      "status": "in_progress",
      "started_at": "2026-05-07T18:23:00Z"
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
      "at": "2026-05-07T10:35:10Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-05-07T10:39:54Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-05-07T10:44:48Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-05-07T10:50:11Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-05-07T10:58:41Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-05-07T11:23:33Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-05-07T11:40:36Z",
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

## unknown @ 2026-05-07T10:35:10Z

(empty — subagent returned no text)

---

## unknown @ 2026-05-07T10:39:54Z

(empty — subagent returned no text)

---

## unknown @ 2026-05-07T10:44:48Z

(empty — subagent returned no text)

---

## unknown @ 2026-05-07T10:50:11Z

(empty — subagent returned no text)

---

## unknown @ 2026-05-07T10:58:41Z

(empty — subagent returned no text)

---

## unknown @ 2026-05-07T11:23:33Z

(empty — subagent returned no text)

---

## unknown @ 2026-05-07T11:40:36Z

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
