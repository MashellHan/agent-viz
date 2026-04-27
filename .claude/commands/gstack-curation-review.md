---
description: Audit gstack curation manifest — surface stale entries, unreviewed skills, and deferred items whose revisit milestone may have arrived
---

# /gstack-curation-review

Run a quarterly (or on-demand) audit of `.claude/gstack-curation.yml`. Lead executes this — no subagent dispatch needed.

## What this does

The curation manifest is a long-lived artifact that decays:
- `last_reviewed` dates drift past 90 days → "is this rationale still true?"
- `deferred` entries pile up → some `revisit_at` milestones have already passed
- Upstream adds skills → they sit in disk as **unreviewed** (prune-gstack.sh leaves them)
- Project state changes → some `curated` skills may no longer be used; some `skipped` may suddenly be relevant

Without this command, the manifest silently rots and the carefully-recorded rationale loses its truth value.

## Steps

1. **Run the upgrade-diff helper** to surface anything new on disk:
   ```bash
   ./.claude/hooks/gstack-upgrade-diff.sh
   ```
   Read `.gstack-UPGRADE-DIFF.md`. For each NEW skill, decide ADOPT / SKIP / DEFER and update the manifest.

2. **Surface stale entries** (last_reviewed > 90 days from today):
   ```bash
   today=$(date +%Y-%m-%d)
   awk -v today="$today" '
     /^  [a-z][a-z0-9-]*:/ { name = $1; sub(/:$/, "", name) }
     /^    last_reviewed:/ {
       d = $2
       cmd = "date -j -f %Y-%m-%d -v-90d \"" today "\" +%Y-%m-%d 2>/dev/null"
       cmd | getline cutoff; close(cmd)
       if (d < cutoff) print name " (last_reviewed: " d ")"
     }
   ' .claude/gstack-curation.yml
   ```
   For each stale entry: re-read the reason, check if it still holds, update `last_reviewed` (or change status if reality shifted).

3. **Surface deferred items past their revisit milestone**:
   ```bash
   grep -B1 "revisit_at:" .claude/gstack-curation.yml
   ```
   For each, ask: "has this milestone arrived?" If yes → adopt or finalize as skipped.

4. **Detect dead curation** (manifest curated, but no usage in repo):
   ```bash
   for name in $(awk '/^  gstack-/ {n=$1; sub(/:$/,"",n); print n}' .claude/gstack-curation.yml); do
     status=$(awk -v t="$name" '/^  [a-z]/ {n=$1;sub(/:$/,"",n);c=n} /status:/ {if(c==t){print $2;exit}}' .claude/gstack-curation.yml)
     [ "$status" = "curated" ] || continue
     # Search for references in agent .md files, slash commands, hooks
     refs=$(grep -rln "$name" .claude/agents .claude/commands .claude/hooks docs/ 2>/dev/null | wc -l | tr -d ' ')
     [ "$refs" = "0" ] && echo "DEAD: $name (curated but referenced 0 times)"
   done
   ```
   Dead curation candidates → demote to `skipped` with reason "no longer used as of <date>".

5. **Write a brief audit log** to `docs/gstack-curation-audits/<YYYY-MM-DD>.md`:
   - What was reviewed
   - What changed (status flips, new adoptions, demotions)
   - Open follow-ups

6. **Commit** the manifest changes and the audit log together. Reference the audit log in the commit message.

## When to run

- **Quarterly** by default (calendar reminder, or piggyback on `/daily-review` on the 1st of each quarter).
- **After every `/gstack-upgrade`** that surfaces NEW skills.
- **When a deferred milestone is reached** (e.g., first deploy → revisit `gstack-careful`, `gstack-canary`).

## What this does NOT do

- It does not auto-modify the manifest. Lead makes every decision; the command surfaces signal.
- It does not run prune. After Lead updates the manifest, run `./.claude/prune-gstack.sh` separately.
