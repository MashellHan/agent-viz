#!/bin/bash
# SessionStart hook — give Lead an instant view of in-flight pipelines + open questions.
# Output goes into Lead's session context.
#
# CC passes the trigger reason via stdin JSON (.matcher field): "startup" | "compact" | "clear" | "resume".
# We branch slightly: on "compact", we surface the LAST-COMPACT.md snapshot + LEAD-SCRATCHPAD.md
# that the PreCompact hook just wrote — those contain volatile state that disk-only resume
# would otherwise miss.

set -e
REPO="/Users/mengxionghan/workspace/agent-viz"
cd "$REPO"

# Try to read trigger reason from stdin; fall back to "startup"
INPUT=$(cat 2>/dev/null || true)
TRIGGER=$(echo "$INPUT" | jq -r '.matcher // .reason // "startup"' 2>/dev/null || echo "startup")

echo "=== agent-viz Lead session resume (trigger: $TRIGGER) ==="
echo

# On compact, hoist the pre-compact snapshot + scratchpad to the very top
if [ "$TRIGGER" = "compact" ]; then
  echo "## ⚠️  Post-compact resume"
  echo
  echo "PreCompact hook fired before this session was compacted."
  echo "Read these BEFORE any other action:"
  echo
  found_snapshot=0
  for snap in docs/features/*/LAST-COMPACT.md; do
    [ -f "$snap" ] || continue
    case "$snap" in *"/_template/"*) continue;; esac
    found_snapshot=1
    feat=$(dirname "$snap" | xargs basename)
    echo "- \`$snap\` — pre-compact snapshot for **$feat**"
    scratch="docs/features/$feat/LEAD-SCRATCHPAD.md"
    [ -f "$scratch" ] && echo "- \`$scratch\` — Lead's volatile-state notes"
  done
  [ "$found_snapshot" = "0" ] && echo "(no pre-compact snapshots — likely first compact or no in-flight feature)"
  echo
fi

# In-flight features
echo "## In-flight features"
found=0
for state in docs/features/*/PIPELINE-STATE.json; do
  [ -f "$state" ] || continue
  # Skip the template folder
  case "$state" in *"/_template/"*) continue;; esac
  status=$(jq -r '.status // "unknown"' "$state" 2>/dev/null)
  if [ "$status" != "shipped" ] && [ "$status" != "aborted" ]; then
    found=1
    slug=$(jq -r '.slug' "$state")
    phase=$(jq -r '.current_phase' "$state")
    iter=$(jq -r ".phases[\"$phase\"].iteration // 1" "$state")
    echo "- **$slug** — phase=$phase iter=$iter (state: $state)"
  fi
done
[ "$found" = "0" ] && echo "(none — clean to start a new feature)"
echo

# Today's milestone
TODAY=$(date +%Y-%m-%d)
MILESTONE="docs/milestones/$TODAY.md"
echo "## Today's milestone log ($TODAY)"
if [ -f "$MILESTONE" ]; then
  cat "$MILESTONE"
else
  echo "(not yet started)"
fi
echo

# Open questions across features
echo "## Open questions across features"
oq_found=0
for oq in docs/features/*/OPEN-QUESTIONS.md; do
  [ -f "$oq" ] || continue
  oq_found=1
  echo "### $(dirname "$oq" | xargs basename)"
  cat "$oq"
done
[ "$oq_found" = "0" ] && echo "(none)"
echo

# ROADMAP top items (only on cold startup; on compact we already have plenty of context)
if [ "$TRIGGER" != "compact" ]; then
  echo "## ROADMAP head"
  if [ -f docs/ROADMAP.md ]; then
    head -40 docs/ROADMAP.md
  fi
fi
