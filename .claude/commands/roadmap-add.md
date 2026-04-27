---
description: Add a new requirement / idea to the roadmap. PM will deep-analyze and place it.
argument-hint: <one-liner of the new requirement>
---

You are the Lead. The user wants to add to the roadmap (NOT start building yet): $ARGUMENTS

## What to do

1. Dispatch `pm` subagent with this prompt:
   ```
   New requirement intake (NOT for immediate build):
   "$ARGUMENTS"

   Do NOT create a feature folder. Just:
   1. office-hours sanity check
   2. quick competitor scan (2–3 competitors)
   3. propose where it fits in ROADMAP.md (priority + reasoning)
   4. update ROADMAP.md
   5. return summary
   ```
2. Print PM's summary to user in 5 lines or less.
