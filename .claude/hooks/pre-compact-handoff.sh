#!/bin/bash
# PreCompact hook — Lead's context is about to be compacted.
# Snapshot Lead-volatile state to disk so the post-compact session can resume cleanly.
#
# What gets preserved that wasn't already:
#   - A timestamped LAST-COMPACT.md per active feature, capturing the current
#     PIPELINE-STATE.json + tail of HANDOFFS.md + a hint of "what Lead was likely
#     thinking about" (last subagent return + open questions).
#   - A LEAD-SCRATCHPAD.md sentinel that the post-compact SessionStart will surface.
#
# This does NOT magically read Lead's in-flight thoughts — CC hooks cannot.
# What it does is: make the disk-of-truth maximally complete the moment before
# compaction, and prompt the resumed Lead to dump anything it still remembers
# into LEAD-SCRATCHPAD.md as its first action.

set -e
REPO="/Users/mengxionghan/workspace/agent-viz"
TS=$(date -u +"%Y-%m-%dT%H:%M:%SZ")

cd "$REPO"

# Find active feature(s) — same logic as persist-handoff.sh
SLUG="${AGENT_VIZ_ACTIVE_FEATURE:-}"
if [ -z "$SLUG" ]; then
  SLUG=$(ls -t docs/features/ 2>/dev/null | grep -v '^_template$' | head -1)
fi

# If there's nothing in flight, just emit a reminder and exit
if [ -z "$SLUG" ] || [ ! -d "docs/features/$SLUG" ]; then
  echo "## Pre-compact notice ($TS)"
  echo
  echo "No active feature detected. After compact, SessionStart will reload state."
  exit 0
fi

FEATURE_DIR="docs/features/$SLUG"
SNAPSHOT="$FEATURE_DIR/LAST-COMPACT.md"
SCRATCHPAD="$FEATURE_DIR/LEAD-SCRATCHPAD.md"
STATE="$FEATURE_DIR/PIPELINE-STATE.json"
HANDOFFS="$FEATURE_DIR/HANDOFFS.md"

# Build the snapshot
{
  echo "# Pre-compact snapshot — $SLUG"
  echo ""
  echo "_Captured: $TS_"
  echo ""
  echo "This file was written by the PreCompact hook just before Lead's context"
  echo "was compacted. The post-compact Lead session should read this first to"
  echo "understand what was in flight."
  echo ""
  echo "## PIPELINE-STATE.json (snapshot)"
  echo ""
  echo '```json'
  if [ -f "$STATE" ]; then
    cat "$STATE"
  else
    echo "(missing)"
  fi
  echo '```'
  echo ""
  echo "## HANDOFFS.md (last 60 lines)"
  echo ""
  echo '```markdown'
  if [ -f "$HANDOFFS" ]; then
    tail -60 "$HANDOFFS"
  else
    echo "(no handoffs yet)"
  fi
  echo '```'
  echo ""
  echo "## OPEN-QUESTIONS.md"
  echo ""
  if [ -f "$FEATURE_DIR/OPEN-QUESTIONS.md" ]; then
    cat "$FEATURE_DIR/OPEN-QUESTIONS.md"
  else
    echo "(none)"
  fi
  echo ""
  echo "## Resume protocol"
  echo ""
  echo "1. Read \`PIPELINE-STATE.json\` for exact \`current_phase\`."
  echo "2. Read this file's HANDOFFS tail for the last subagent's verdict."
  echo "3. Read the current-phase doc (e.g. \`03-tech.md\` if Dev just finished)."
  echo "4. Read \`LEAD-SCRATCHPAD.md\` for any pre-compact notes the previous Lead left."
  echo "5. Resume from \`current_phase\` — do NOT re-run completed phases."
} > "$SNAPSHOT"

# Initialize / append to scratchpad with a prompt for the post-compact Lead
{
  echo ""
  echo "---"
  echo ""
  echo "## Compact event @ $TS"
  echo ""
  echo "Pre-compact Lead, write here BEFORE compaction proceeds:"
  echo "- Subagent currently dispatched (if any) and what you expect back:"
  echo "- Decisions you've made but not yet written to PIPELINE-STATE.json:"
  echo "- Assumptions you've been operating under that aren't in OPEN-QUESTIONS.md:"
  echo "- User instructions from this session that haven't been acted on yet:"
  echo ""
  echo "(If nothing relevant, write \`(no volatile state)\` and proceed.)"
} >> "$SCRATCHPAD"

# Output to Lead's resulting context — this becomes part of the post-compact prompt
cat <<EOF
## ⚠️  Pre-compact handoff for feature: $SLUG ($TS)

Your context is about to be compacted. Before that happens:

1. **Append your volatile state to \`$SCRATCHPAD\`** under the new "Compact event" section.
   List: pending subagent dispatches, unwritten decisions, working assumptions,
   uncommitted user instructions.

2. A complete state snapshot has been written to \`$SNAPSHOT\` —
   the post-compact Lead will be pointed at it automatically by SessionStart.

3. After compact, your first reads should be:
   - \`$SCRATCHPAD\`
   - \`$SNAPSHOT\`
   - \`$STATE\`
   - \`$HANDOFFS\` (tail)

Resume from \`current_phase\` — never re-run completed phases.
EOF

exit 0
