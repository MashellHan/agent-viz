# OPEN QUESTIONS — session-agent-detail iter-1

> Append-only. PM logs assumptions; Designer/Dev resolve and update.

## Assumptions PM is making (proceeding without blocking)

- A1 — `Span.parentId` + `Span.isSidechain` already correctly link sub-agent
  spans to their dispatch (delivered by `session-foundation`). We rely on
  this; if broken, sub-agent cards collapse into an unstructured list.
- A2 — `subagent_dispatch.agentType` is parsed and present on the dispatch
  span. Q-DEV-2 below verifies. If absent, the sub-agent card title falls
  back to ordinal (`subagent #1`).
- A3 — `Session` shape from `session-foundation` either already includes the
  first user_message preview (e.g. `Session.summary` or `firstUserMessage`)
  OR can be augmented in a one-line parser change. Spec assumes available.
- A4 — `lastActivityAt` is per-sub-agent reachable by walking the sub-agent's
  span set and taking `max(span.timestamp)`. No new IPC.
- A5 — Tauri `revealItemInDir` command is wired (used by v0.4 NodeBody for
  file_edit). If not, file-row click degrades to copy-path-to-clipboard.
- A6 — STUCK threshold = 60 s is correct as a default. Will revisit after
  dogfood.
- A7 — Bash file-op extraction (`rm/mv/touch/cp/mkdir`) is best-effort and
  failures are silent. We do not block card render on argv parse failure.

## Open questions for Designer

- Q-DESIGN-1 — Sub-agent card layout at narrow widths (< 1024 px center pane).
- Q-DESIGN-2 — Files-touched panel placement (under cards vs persistent
  right-side panel).
- Q-DESIGN-3 — Visual treatment of the STUCK chip — should it be a sustained
  pulse (attention-grabbing) or a one-shot transition (calm)? Spec says
  one-shot; Designer can override if dogfood says it gets missed.

## Open questions for Dev

- Q-DEV-1 — Live re-derivation cost on `onSessionUpdated`. If sub-agent
  state recompute >100 ms, memoize per-sub-agent.
- Q-DEV-2 — Verify `agentType` on `subagent_dispatch`. If missing, add
  parser line.
- Q-DEV-3 — Bash argv parsing safety; degrade silently on quoted paths or
  exotic shell.
- Q-DEV-4 — File-mtime read for the >24 h "really ended" heuristic at corpus
  scale. If slow, drop the heuristic (Q-PM-1 fallback).

## PM-side calls (logged so they're not silently re-decided)

- Q-PM-1 — `ended` heuristic: `derivedState === 'ended'` AND log file
  unmodified > 24 h. Fallback: drop the mtime check.
- Q-PM-2 — STUCK threshold = 60 s. May need to raise to 120 s after
  dogfood. Per-sub-agent gap, not per-session.
- Q-PM-3 — Status taxonomy is exactly 5 buckets: active, done, failed,
  stuck, idle. No "warning", no "approval pending" (the latter is a
  parent-level concept handled by `swimlane-live-view`).
