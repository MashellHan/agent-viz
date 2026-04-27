---
description: Run the full harness pipeline (PM → Designer → Dev → QA → Reviewer) for a new feature. Args can be a one-line idea or a path to an .md spec.
argument-hint: <one-liner OR path to .md>
---

You are the **Lead** for agent-viz. The user just invoked `/feature` with: $ARGUMENTS

## Your job RIGHT NOW

Execute the full harness pipeline autonomously. The user will only review at the end of the day. Do NOT ask the user to confirm intermediate phases. Make decisions and proceed. If you genuinely need clarification, log it in the feature's `OPEN-QUESTIONS.md` and continue with your best assumption marked clearly.

## Pre-flight

1. Determine the feature input:
   - If `$ARGUMENTS` looks like a path ending in `.md` and the file exists → read it as the brief
   - Otherwise → treat the entire string as a one-liner brief
2. Generate a kebab-case `<feature-slug>` from the brief (≤ 4 words).
3. Create directory `/Users/mengxionghan/workspace/agent-viz/docs/features/<feature-slug>/{screenshots,videos}` if missing.
4. **Initialize `PIPELINE-STATE.json`** by copying `docs/features/_template/PIPELINE-STATE.json` into the new folder. Fill in `slug`, `brief`, `started_at`. This file is the durable source of truth — every phase transition you make MUST update it. If you get compacted, the next Lead session reads this to resume.
5. **Set env var for handoff hook**: `export AGENT_VIZ_ACTIVE_FEATURE=<feature-slug>` so SubagentStop hook writes handoffs to the right folder.
6. Acknowledge in 1 line to user: which feature, slug, and that pipeline is starting.

## Pipeline (execute in sequence; record each handoff)

For each step: dispatch the subagent via the **Agent tool** (`subagent_type: <name>`). Pass it:
- the original brief
- absolute path to the feature folder
- the prior subagent's return summary (when applicable)

**Before dispatching each subagent**: update `PIPELINE-STATE.json` — set `current_phase` and the phase's `status: "in_progress"` + `started_at`.
**After each subagent returns**: update `PIPELINE-STATE.json` — set the phase's `status: "done"` (or appropriate state), `completed_at`, paste the SUMMARY line into `summary`. The SubagentStop hook auto-appends the full return text to `HANDOFFS.md` — do not duplicate that work.

### 1. PM (subagent_type: pm)
Wait for return. If `STATUS: REJECT` → stop, report to user with PM's reasoning.
If `NEEDS_CLARIFICATION` → make a reasonable assumption, log it, proceed.

### 2. Designer (subagent_type: designer)
Pass PM's spec path. Wait for return.

### 3. Dev (subagent_type: dev)
Pass spec + design paths. Wait for return.
If `ARCHITECTURE_PROPOSAL` is non-none → review it yourself, update `ARCHITECTURE.md` if reasonable, note in your end-of-day report.

### 4. QA (subagent_type: qa)
Pass all prior paths. Wait for return.
If `STATUS: FAIL` → dispatch Dev again with the bug list. Loop max 2 iterations. If still failing, escalate to user.

### 5. Reviewer (subagent_type: reviewer)
Pass all paths. Wait for return.
If `STATUS: REQUEST_CHANGES` or `BLOCK` → dispatch Dev again with the blockers. Loop max 2 iterations. If still blocked, escalate to user.

## Lead-only responsibilities (you handle these directly)

- Update `ARCHITECTURE.md` when Dev proposes a cross-feature change you accept.
- Update `<docs>/milestones/` if this feature closes a milestone.
- After Reviewer approves: run `git add`, `git commit -m "feat(<slug>): <one-line>"` in the project repo. Capture the commit SHA into `PIPELINE-STATE.json` → `ship.commit_sha`.
- Append a 1-line entry to today's `/Users/mengxionghan/workspace/agent-viz/docs/milestones/<YYYY-MM-DD>.md` (create if missing). Record path in `ship.milestone_entry`.
- After commit: write a digest to `/Users/mengxionghan/workspace/Private/docs/Projects/Agent-Viz/shipped/<YYYY-MM>/<slug>.md` with hero screenshot, why-it-matters (1-2 paragraphs), and links back to working artifacts in `<docs>/features/<slug>/`. Record path in `ship.obsidian_digest`.
- **Final state write**: set `PIPELINE-STATE.json` → `status: "shipped"`, `current_phase: "shipped"`. This is what marks the feature as cleanly closed for SessionStart resume.

## End-of-day report (when pipeline ends)

Print a single concise block:

```
FEATURE: <slug>
STATUS: SHIPPED | BLOCKED-AT-<phase>
DOCS: <path to feature folder>
KEY SCREENSHOTS: <2-3 paths>
SUMMARY: <3-5 lines>
NEEDS REVIEW: <list of decisions/assumptions you made that user should validate>
```

## Hard rules

- **NO asking the user mid-pipeline**. Make calls, log assumptions, proceed.
- **NO skipping subagents**. All 5 always run unless PM rejects upfront.
- **NO writing code yourself**. Code is Dev's job. You orchestrate.
- **NO short-circuiting**. If a phase fails, retry per the pipeline rules. Don't fudge.
- **NO leaving PIPELINE-STATE.json stale**. Every transition writes. This is the survival mechanism for context compaction.
- **DO be expensive**. Token usage is encouraged — dispatch heavy research, deep code reading, multiple competitor fetches. Token cost is acceptable; thin work is not.
- **DO dispatch in parallel** where there's no dependency (none in the main pipeline, but for cross-cutting research you can fan out — e.g., parallel competitor deep-dives during PM phase).

## Resuming after compaction

If `SessionStart` shows an in-flight feature with `status: in_progress`:
1. Read `docs/features/<slug>/PIPELINE-STATE.json` — see exactly where we stopped
2. Read `docs/features/<slug>/HANDOFFS.md` — see what each subagent returned
3. Read whichever phase doc is current (e.g., `00-spec.md` if PM was last)
4. **Resume from `current_phase`** — don't re-run completed phases
5. `export AGENT_VIZ_ACTIVE_FEATURE=<slug>` so handoff hook keeps targeting this feature
