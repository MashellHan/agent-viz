# Harness Backlog

> Issues with the agent-viz harness itself (not features). Diagnosed 2026-04-28 after `replay-node-graph` iter-2 designer stalled twice in the same place. Root cause: harness drifted from "Lead actively drives" toward "cron rescues passive Lead" — without fixing why Lead stops being driven.
>
> Working principle: **Lead is the persistent driver. cron is last-resort revival, never a substitute for Lead.** Fix the wakeup pipe; do not bolt on a parallel dispatcher.

## Status legend
- `todo` — not started
- `wip` — currently being fixed
- `done` — fixed and verified
- `blocked` — waiting on something
- `won't-fix` — accepted as-is, with reason

---

## P0 — Root causes that make Lead stop driving

### H-001 · `persist-handoff.sh` field names are wrong; 14/14 handoffs are empty
- **Status**: done (2026-04-28)
- **Evidence**: `docs/features/replay-node-graph/HANDOFFS.md` — every entry is `## unknown @ <ts> / (empty — subagent returned no text)`. The hook reads `.subagent_type` and `.response`, but CC's actual SubagentStop payload uses different keys.
- **Why this kills "Lead drives"**: Lead has no idea what subagents returned. Every dispatch decision afterward is blind.
- **Root cause confirmed**: CC SubagentStop payload only has `.session_id .transcript_path .cwd .hook_event_name .stop_hook_active` — no agent identity, no return text. Sidechain entries are NOT in the main transcript JSONL either; they live in `<dirname transcript>/<session_id>/subagents/agent-<agentId>.jsonl`.
- **Fix applied**: Hook now finds latest `agent-*.jsonl` in the per-session subagents dir, reads `agentType` from the `.meta.json` sibling, extracts the final assistant text content. Verified end-to-end: simulated trigger produced `## dev @ 2026-04-28T06:21:00Z` with full real return text.
- **Side effect**: hook now also dumps every payload to `.claude/hook-debug/` for future schema-drift detection.

### H-002 · No size cap on `Write` calls — 60–80KB writes get silently killed by Vertex/proxy idle timeout
- **Status**: done (2026-04-28)
- **Evidence**: Two designer iter-2 runs (`a7a1c740acfa9d7c8` at 13:24, `ae61ac01448722c6c` at 13:54) both stalled immediately after `cp` backup, the action right before a planned 80KB `Write`. JSONL shows last assistant message was `cp` tool_use, then no further server message. socket stays open, process in `S+`.
- **Why this kills "Lead drives"**: subagent never returns → SubagentStop never fires → Lead never wakes.
- **Fix applied**:
  1. New `.claude/hooks/cap-write-size.sh` — `PreToolUse(Write)` hook blocks any payload > 10KB with explicit chunking guidance. Verified: 15KB payload → exit 2 with rerouting message; 5-byte payload → exit 0.
  2. Registered in `settings.json` under `PreToolUse` matcher `"Write"`.
  3. Added "CRITICAL — single-Write size limit" section to `designer.md` and `dev.md` so subagents plan in chunks from the start instead of hitting the hook.
- **Acceptance** (deferred to next live subagent run): no Write > 10KB attempted; designer iter-2 redispatch completes.

### H-003 · `PIPELINE-STATE.json` has no legal state for "shipped, then re-opened for iter-N"
- **Status**: done (2026-04-28)
- **Evidence**: `docs/features/replay-node-graph/PIPELINE-STATE.json` — `status: in_progress`, `current_phase: designer`, but `ship.commit_sha` is populated and all 5 phases show `status: done` for iter-1. State machine is self-contradictory.
- **Why this kills "Lead drives"**: SessionStart's `load-state.sh` keeps listing this as in-flight forever; resumed Lead can't tell whether to start fresh or continue iter-2.
- **Fix applied**:
  1. New schema in `_template/PIPELINE-STATE.json`: added `iterating` to `_status_values`, top-level `current_iteration`, per-phase `iterations: []` array (replaces the single `iteration: N` field), top-level `ships: []` array (replaces the single `ship: {}` block).
  2. Migrated `replay-node-graph/PIPELINE-STATE.json` to new schema — iter-1 entries preserved with their summaries, iter-2 designer/dev/`in_progress` entries added with `retry_count`, `ships[0]` carries the iter-1 commit_sha.
  3. Updated `feature.md` with explicit "Re-opening a shipped feature for iter-N" protocol.
  4. Updated `load-state.sh` to read `current_iteration` + `iterations[].n` (with fallback to old schema for un-migrated features). Verified output: `replay-node-graph — status=iterating phase=designer iter=2 (in_progress)`.
  5. Updated `persist-handoff.sh` to tolerate either schema (only appends `history` if the field exists).
- **Migration plan for other features**: `session-foundation` and `swimlane-live-view` still on old schema — non-breaking, but should migrate when next touched.

---

## P1 — Make Lead self-resuming from disk (no memory required)

### H-004 · `LEAD-INTENT.md` — Lead's own todo file, written before every dispatch
- **Status**: done (2026-04-28)
- **Why**: Currently Lead has no disk-persisted "what I was about to do next." After SubagentStop wakes it, it has to re-derive intent from PIPELINE-STATE, which only records past, not future.
- **Fix applied**:
  1. New `_template/LEAD-INTENT.md` — append-only log with format `<ts> | <STATE> | <action>` where STATE ∈ INTENT/DISPATCHED/RESOLVED/FAILED/STALLED/ABANDONED.
  2. Backfilled `replay-node-graph/LEAD-INTENT.md` with the known iter-2 history (designer 2× stall, dev jump-ahead).
  3. Updated `feature.md`: every `Agent` dispatch now requires INTENT line first, then DISPATCHED after success, then RESOLVED/FAILED on return.
  4. Resume protocol updated: read LEAD-INTENT tail FIRST, before PIPELINE-STATE.

### H-005 · `load-state.sh` adds explicit "What you should do RIGHT NOW" section
- **Status**: done (2026-04-28)
- **Fix applied**: load-state.sh now scans every in-flight feature's LEAD-INTENT.md tail and prints a directive for each:
  - `INTENT` → "execute it now"
  - `DISPATCHED` → "verify subagent still alive (TaskList)" + age in minutes
  - `STALLED` → "REDISPATCH the failed agent"
  - `RESOLVED/FAILED/ABANDONED` → "consult PIPELINE-STATE.json + advance"
  - missing LEAD-INTENT → "create one before next dispatch"
- **Verified**: simulated SessionStart printed `**replay-node-graph**: tail is INTENT — execute it now` followed by the actual intent line.

### H-006 · SubagentStop hook auto-flips PIPELINE-STATE phase status
- **Status**: done (2026-04-28)
- **Why**: Today, only Lead writes PIPELINE-STATE. If Lead is dead between subagent return and the next session, state is stale.
- **Fix applied**: `persist-handoff.sh` now (after writing HANDOFFS) maps `agentType → phase`, finds the latest `iterations[]` entry with `status=in_progress`, flips it to `done` + sets `completed_at`. For reviewer, also extracts `STATUS: APPROVE_WITH_NITS` → `verdict` field. Tolerates old (`.status` flat) and new (`iterations[]`) schemas. Idempotent.
- **Verified**: bash -x trace shows hook reaches the flip branch with correct phase derivation.

---

## P2 — Demote cron to last-resort revival; remove its dispatch authority

### H-007 · cron prompt currently dispatches subagents — strip that authority
- **Status**: done (2026-04-28)
- **Evidence**: `.claude/scheduled_tasks.json` cron prompt step 4: *"If `current_phase=dev` for replay-node-graph and no Dev agent is running and Designer iter-2 is done → dispatch Dev iter-2 immediately"*. This makes cron a parallel Lead.
- **Fix applied**: Old cron job `6a0005af` deleted; new job `367f492f` created with rewritten prompt that does exactly:
  1. Lock-owner check (skip if not owner).
  2. `TaskList` enumeration.
  3. Per-agent stall detection (>10 min no growth + no in-flight tool_use).
  4. On stall: `TaskStop` + append `STALLED` line to that feature's `LEAD-INTENT.md`.
  5. Healthy/empty → exit with `[watchdog OK <ts>]`.
  Hard rules in prompt: NEVER `Agent` dispatch, NEVER write PIPELINE-STATE, NEVER hardcode slugs.

### H-008 · cron is not `durable: true` — will vanish across compact/restart
- **Status**: done (2026-04-28)
- **Fix applied**: New cron `367f492f` created via `CronCreate` with `durable: true`. Verified persisted to `.claude/scheduled_tasks.json` with no `recurring: false` field (defaults to recurring).

### H-009 · cron may wake into a *new* Lead session, racing the live one
- **Status**: done (2026-04-28)
- **Fix applied**: Step 0 of new cron prompt: read `.claude/scheduled_tasks.lock`, compare its `sessionId` to current session id, exit immediately with `[watchdog skipped: not lock owner <ts>]` if mismatch. Prevents two Leads ever writing concurrently.

### H-010 · cron frequency too high (every 12 min) once it's no longer driving — drop to hourly
- **Status**: done (2026-04-28)
- **Fix applied**: Cron expression changed from `7,19,31,43,55 * * * *` (5×/hour) to `17 * * * *` (1×/hour, off-the-:00 to avoid fleet pile-up).

### H-011 · cron prompt hardcodes `replay-node-graph` slug
- **Status**: done (2026-04-28)
- **Fix applied**: New prompt iterates `docs/features/*/PIPELINE-STATE.json` to identify the active feature on stall. Zero feature slugs in cron prompt. Verified.

---

## P3 — Defensive guardrails

### H-012 · No retry budget per phase — Lead can re-dispatch the same broken designer forever
- **Status**: done (2026-04-28)
- **Fix applied**:
  1. `_template/PIPELINE-STATE.json` `_iteration_entry_schema` now includes `max_retries: 3` alongside `retry_count`.
  2. `feature.md` got a "Retry budget (H-012)" section: before redispatch, Lead reads `retry_count` vs `max_retries`; on hit → write OPEN-QUESTIONS, append FAILED+ABANDONED to LEAD-INTENT, set iteration `status: "reject"`, surface in end-of-day report.
- **Acceptance**: 4th retry of any phase is blocked with an OPEN-QUESTIONS entry.

### H-013 · No global `Write` size guard at the hook layer (pure prompt enforcement is unreliable)
- **Status**: done (2026-04-28, folded into H-002)
- **Fix**: `.claude/hooks/cap-write-size.sh` registered as `PreToolUse(Write)`. Limit `MAX_WRITE_BYTES=10000`, overridable via env var.

### H-014 · `HANDOFFS.md` grows append-only forever; no per-iteration separation
- **Status**: done (2026-04-28)
- **Fix applied**: `persist-handoff.sh` now reads `current_iteration` from PIPELINE-STATE.json and compares against the latest `# Iter N` header in HANDOFFS.md. If they differ (or no header yet), appends a fresh `# Iter N` section header before the new entry. Iter rolls happen automatically when Lead bumps `current_iteration`.
- **Acceptance**: Iter-2 handoffs visually separated from iter-1.

---

## Out of scope / explicit non-fixes

- **N-001**: We do NOT add per-subagent watchdogs. Memory `feedback_lead_watchdog.md` rule: ONE watchdog (Lead), one cron, no proliferation.
- **N-002**: We do NOT switch from cron to per-dispatch one-shot crons. Same reason.
- **N-003**: We do NOT make cron the dispatcher. P2 explicitly removes that authority.

---

## Execution order

Strictly P0 first (H-001, H-002, H-003), then P1 (H-004, H-005, H-006), then P2 (H-007 → H-011), then P3.

P0 is what restores the "Lead drives" property. Without P0, P1–P3 are decoration.
