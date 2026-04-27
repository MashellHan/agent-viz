#!/bin/bash
# SubagentStop hook — capture the subagent's final return text into a per-feature
# HANDOFFS.md so it survives Lead context compaction.
#
# Reads JSON from stdin including:
#   - subagent_type
#   - the subagent's final response text (under .response or .content depending on CC version)
# We try a couple of fields and write whatever we find.

set -e
REPO="/Users/mengxionghan/workspace/agent-viz"
INPUT=$(cat)

AGENT=$(echo "$INPUT" | jq -r '.subagent_type // .agent_name // "unknown"')
TS=$(date -u +"%Y-%m-%dT%H:%M:%SZ")

# Pull the response text — field name has shifted across CC versions, try a few
RESP=$(echo "$INPUT" | jq -r '.response // .content // .result // .output // ""')
[ -z "$RESP" ] && RESP="(empty — subagent returned no text)"

# Find the most-recently-modified feature folder; that's our best guess for the active feature.
# Lead can override by setting AGENT_VIZ_ACTIVE_FEATURE env var.
SLUG="${AGENT_VIZ_ACTIVE_FEATURE:-}"
if [ -z "$SLUG" ]; then
  SLUG=$(ls -t "$REPO/docs/features/" 2>/dev/null | grep -v '^_template$' | head -1)
fi

[ -z "$SLUG" ] && exit 0  # No feature in flight — nothing to log

HANDOFF="$REPO/docs/features/$SLUG/HANDOFFS.md"
mkdir -p "$(dirname "$HANDOFF")"

{
  echo ""
  echo "---"
  echo ""
  echo "## $AGENT @ $TS"
  echo ""
  echo "$RESP"
} >> "$HANDOFF"

# Also append a one-liner to PIPELINE-STATE.json's history if it exists
STATE="$REPO/docs/features/$SLUG/PIPELINE-STATE.json"
if [ -f "$STATE" ]; then
  tmp=$(mktemp)
  jq --arg agent "$AGENT" --arg ts "$TS" \
    '.history += [{"agent": $agent, "at": $ts, "handoff_logged": true}]' \
    "$STATE" > "$tmp" && mv "$tmp" "$STATE"
fi

exit 0
