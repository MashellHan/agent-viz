#!/bin/bash
# PreToolUse hook for Bash — block destructive / out-of-scope shell commands.
# Reads JSON from stdin. Exit 2 = block; exit 0 = allow.

set -e
INPUT=$(cat)
CMD=$(echo "$INPUT" | jq -r '.tool_input.command // ""')

# Patterns that should never run unattended
deny_patterns=(
  'rm -rf /'
  'rm -rf ~'
  'rm -rf \*'
  'git push.*--force'
  'git push.*-f($| )'
  'git reset --hard origin'
  'git checkout \.'
  'git clean -fd'
  '> /dev/sda'
  'mkfs\.'
  'dd if=.* of=/dev/'
  ':(){ :|:& };:'
)

for p in "${deny_patterns[@]}"; do
  if echo "$CMD" | grep -qE "$p"; then
    echo "❌ Blocked dangerous command pattern: $p"
    echo "   Command was: $CMD"
    echo "   If you genuinely need this, ask the user to run it manually."
    exit 2
  fi
done

exit 0
