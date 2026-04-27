#!/bin/bash
# PostToolUse hook — run typecheck on TS edits, cargo check on Rust edits.
# Reads tool input from stdin (JSON). Only runs for Edit/Write touching code files.
# Output goes back to the agent so it can react to errors.

set -e
REPO="/Users/mengxionghan/workspace/agent-viz"

# Read JSON payload from stdin
INPUT=$(cat)
FILE_PATH=$(echo "$INPUT" | jq -r '.tool_input.file_path // ""')

# Bail if no file path (not an Edit/Write)
[ -z "$FILE_PATH" ] && exit 0

cd "$REPO"

case "$FILE_PATH" in
  *.ts|*.tsx)
    echo "[typecheck] checking after edit to $FILE_PATH..."
    if ! out=$(bun run typecheck 2>&1); then
      echo "❌ TypeScript errors:"
      echo "$out" | head -40
      exit 2  # exit code 2 = block + feedback to agent
    fi
    echo "✅ typecheck OK"
    ;;
  *.rs)
    if [ -d src-tauri ]; then
      echo "[cargo check] checking after edit to $FILE_PATH..."
      if ! out=$(cd src-tauri && cargo check --message-format=short 2>&1); then
        echo "❌ Rust errors:"
        echo "$out" | head -40
        exit 2
      fi
      echo "✅ cargo check OK"
    fi
    ;;
esac

exit 0
