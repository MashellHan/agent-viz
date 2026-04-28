#!/bin/bash
# PreToolUse hook for Write — cap single-call payload size.
#
# Why: Vertex/proxy idle-read timeouts (~60–90s) silently kill the SSE stream
# during long model reasoning that precedes large tool_use payloads. Two
# `replay-node-graph` designer iter-2 runs stalled in exactly this window
# (cp backup → 80KB Write planned → no further server message ever arrives).
# See docs/HARNESS-BACKLOG.md H-002 for the full diagnosis.
#
# Cap: single Write payload may not exceed MAX_WRITE_BYTES bytes (~10KB).
# Files needing more must be assembled with a small initial Write + multiple
# Edits (each Edit's old/new strings are short, so reasoning stays brief).
#
# Exit codes: 0 allow, 2 block + feedback to agent.

set -e
INPUT=$(cat)
FILE_PATH=$(echo "$INPUT" | jq -r '.tool_input.file_path // ""')
CONTENT=$(echo "$INPUT" | jq -r '.tool_input.content // ""')

# Not a Write or no content — let it through
[ -z "$FILE_PATH" ] && exit 0
[ -z "$CONTENT" ] && exit 0

MAX_WRITE_BYTES=${MAX_WRITE_BYTES:-10000}
SIZE=$(printf '%s' "$CONTENT" | wc -c | tr -d ' ')

if [ "$SIZE" -gt "$MAX_WRITE_BYTES" ]; then
  cat <<EOF
❌ Write blocked: payload is $SIZE bytes (limit $MAX_WRITE_BYTES).

Why: large single Write calls trigger long model reasoning, which has
caused Vertex/proxy idle-read timeouts to silently kill subagent runs
(see HARNESS-BACKLOG.md H-002).

Required pattern for large files:
  1. Write a short skeleton (≤ ${MAX_WRITE_BYTES} bytes) with section headers
     or placeholders.
  2. Use Edit to fill each section, one at a time. Each Edit is brief, so
     reasoning between calls stays short and the proxy never times out.
  3. For pure additions, you can also Read the file then Edit-append.

Target file: $FILE_PATH
EOF
  exit 2
fi

exit 0
