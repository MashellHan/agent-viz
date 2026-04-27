#!/bin/bash
# PreToolUse hook for Edit/Write — enforce role asset boundaries.
# Reads JSON from stdin: contains tool_input.file_path and (when invoked from a subagent)
# the agent identity in $CLAUDE_AGENT_NAME (Claude Code passes this for subagents).
# Exit 2 = block.

set -e
INPUT=$(cat)
FILE_PATH=$(echo "$INPUT" | jq -r '.tool_input.file_path // ""')
AGENT="${CLAUDE_AGENT_NAME:-lead}"

[ -z "$FILE_PATH" ] && exit 0

# Normalize to repo-relative
REPO="/Users/mengxionghan/workspace/agent-viz"
REL="${FILE_PATH#$REPO/}"

# Role asset whitelists (paths each role MAY write to)
case "$AGENT" in
  pm)
    allow='^(docs/ROADMAP\.md|docs/features/[^/]+/(00-spec|01-competitors|OPEN-QUESTIONS)\.md|docs/research/)'
    ;;
  designer)
    allow='^(docs/DESIGN-SYSTEM\.md|docs/features/[^/]+/(02-design|OPEN-QUESTIONS)\.md|docs/research/design-references/)'
    ;;
  dev)
    # Dev can touch source + own tech doc, but NOT roadmap/design-system/architecture/spec
    deny='^(docs/(ROADMAP|DESIGN-SYSTEM|ARCHITECTURE)\.md|docs/features/[^/]+/(00-spec|01-competitors|02-design|04-qa-report|05-review)\.md)'
    if echo "$REL" | grep -qE "$deny"; then
      echo "❌ Role boundary violation: dev may not write to $REL"
      echo "   Propose changes back to Lead via your return summary instead."
      exit 2
    fi
    exit 0
    ;;
  qa)
    allow='^(tests/|docs/features/[^/]+/(04-qa-report\.md|screenshots/|videos/)|playwright\.config)'
    ;;
  reviewer)
    allow='^docs/features/[^/]+/05-review\.md'
    ;;
  lead|*)
    # Lead has broad access; only block subagent-owned single-source docs
    exit 0
    ;;
esac

# For roles with explicit allow-lists, check
if [ -n "$allow" ]; then
  if ! echo "$REL" | grep -qE "$allow"; then
    echo "❌ Role boundary violation: $AGENT may not write to $REL"
    echo "   Allowed pattern: $allow"
    exit 2
  fi
fi

exit 0
