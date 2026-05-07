#!/bin/bash
# SubagentStop hook (Layer 2 of subagent-status-and-roster-fix).
#
# Appends ONE jsonl record per sub-agent return to
# `<repo>/.claude/agent-viz-state/dispatches.jsonl`. The Rust parser reads
# this table to fill `(tool_use_id) → (agentType, child_agent_id)` joins
# that the raw Claude Code jsonl never carries on the dispatch line.
#
# Failure-tolerant: any error here logs to stderr and exits 0 so we NEVER
# block the harness on telemetry plumbing.
#
# REAL Claude Code SubagentStop payload schema (verified against
# code.claude.com/docs/en/hooks 2026-05-07):
#
#   {
#     "session_id":      "<parent uuid>",
#     "transcript_path": "/Users/.../.claude/projects/.../<sid>.jsonl",
#     "cwd":             "<absolute path>",
#     "hook_event_name": "SubagentStop",
#     "agent_type":      "dev",
#     "agent_id":        "<child agent id>"
#   }
#
# Notably, `tool_use_id` is NOT in the payload. We recover it by tailing
# the parent transcript for the LAST `Agent`/`Task` tool_use whose
# `subagent_type` matches `agent_type` AND whose tool_use_id has no
# matching `tool_result` line yet (the dispatch that just completed).
#
# iter-2 fix: the previous version of this hook used wrong field names
# (`subagent_type`, `agentType`, `toolUseId`) and was not even wired into
# settings.json. See docs/features/subagent-status-and-roster-fix/03-tech.md.

set -e

REPO="/Users/mengxionghan/workspace/agent-viz"
INPUT=$(cat)

# jq is the harness convention (see persist-handoff.sh). If absent, log + exit.
if ! command -v jq >/dev/null 2>&1; then
  echo "persist-dispatch: jq not on PATH; skipping" >&2
  exit 0
fi

OUT_DIR="$REPO/.claude/agent-viz-state"
mkdir -p "$OUT_DIR" 2>/dev/null || true

# Optional raw-payload debug log (one line per invocation). Useful to verify
# the schema across CC versions without re-instrumenting the hook.
if [ -n "${AGENT_VIZ_DEBUG_HOOK_PAYLOADS:-}" ]; then
  printf '%s\n' "$INPUT" >> "$OUT_DIR/_raw_subagent_stop.jsonl" 2>/dev/null || true
fi

TS=$(date -u +"%Y-%m-%dT%H:%M:%SZ")

# Real CC fields (with legacy aliases as defensive fallbacks).
AGENT_ID=$(echo "$INPUT" | jq -r '.agent_id // .agentId // .child_agent_id // ""')
AGENT_TYPE=$(echo "$INPUT" | jq -r '.agent_type // .agentType // .subagent_type // .agent_name // ""')
PARENT_SID=$(echo "$INPUT" | jq -r '.session_id // .sessionId // .parent_session_id // ""')
TRANSCRIPT=$(echo "$INPUT" | jq -r '.transcript_path // .transcriptPath // ""')

# Recover tool_use_id from the parent transcript. The completed dispatch is
# the LAST `Agent`/`Task` tool_use line whose `subagent_type` matches
# AGENT_TYPE AND whose tool_use_id does NOT yet appear in any later
# `tool_result` line. Tail-scan the file (last 4 MB) to keep the cost
# bounded on long-running parents.
TOOL_USE_ID=""
if [ -n "$TRANSCRIPT" ] && [ -f "$TRANSCRIPT" ] && [ -n "$AGENT_TYPE" ]; then
  # Collect candidate tool_use_ids from Agent/Task dispatches matching the
  # agent type, in order of appearance.
  CANDIDATES=$(tail -c 4194304 "$TRANSCRIPT" 2>/dev/null \
    | jq -r --arg t "$AGENT_TYPE" '
        select(.type == "assistant")
        | .message.content[]?
        | select(.type == "tool_use" and (.name == "Agent" or .name == "Task"))
        | select((.input.subagent_type // "") == $t)
        | .id
      ' 2>/dev/null)

  # Collect already-completed tool_use_ids (those that have a tool_result).
  COMPLETED=$(tail -c 4194304 "$TRANSCRIPT" 2>/dev/null \
    | jq -r '
        select(.type == "user")
        | .message.content[]?
        | select(.type == "tool_result")
        | .tool_use_id
      ' 2>/dev/null)

  # Last candidate that is NOT in COMPLETED is our pick.
  if [ -n "$CANDIDATES" ]; then
    while IFS= read -r cand; do
      [ -z "$cand" ] && continue
      if ! grep -Fxq "$cand" <<< "$COMPLETED"; then
        TOOL_USE_ID="$cand"
      fi
    done <<< "$CANDIDATES"
  fi
fi

# Don't drop the record even if tool_use_id is unknown — Layer 4 (content
# match) and Layer 5 (mtime synthesis) can still rescue this dispatch using
# `agent_id` alone. We do require ONE of (tool_use_id, agent_id) however.
if [ -z "$TOOL_USE_ID" ] && [ -z "$AGENT_ID" ]; then
  exit 0
fi

# Detect failure: real CC payload exposes neither `is_error` nor a
# structured exit code on SubagentStop. We default to "ok"; the parser's
# Layer 1 (which inspects the actual tool_result.is_error) remains the
# authoritative path for distinguishing failed dispatches.
STATUS="ok"

OUT_FILE="$OUT_DIR/dispatches.jsonl"
RECORD=$(jq -nc \
  --arg tuid "$TOOL_USE_ID" \
  --arg cid "$AGENT_ID" \
  --arg at "$AGENT_TYPE" \
  --arg psid "$PARENT_SID" \
  --arg status "$STATUS" \
  --arg ts "$TS" \
  '{tool_use_id:$tuid, child_agent_id:$cid, agentType:$at, parentSessionId:$psid, status:$status, at:$ts}')

printf '%s\n' "$RECORD" >> "$OUT_FILE" 2>/dev/null || {
  echo "persist-dispatch: failed to append to $OUT_FILE" >&2
}

exit 0
