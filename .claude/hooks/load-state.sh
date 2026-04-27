#!/bin/bash
# SessionStart hook — give Lead an instant view of in-flight pipelines + open questions.
# Output goes into Lead's session context.

set -e
REPO="/Users/mengxionghan/workspace/agent-viz"
cd "$REPO"

echo "=== agent-viz Lead session resume ==="
echo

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

# ROADMAP top items
echo "## ROADMAP head"
if [ -f docs/ROADMAP.md ]; then
  head -40 docs/ROADMAP.md
fi
