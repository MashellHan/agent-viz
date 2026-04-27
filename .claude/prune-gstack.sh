#!/usr/bin/env bash
# Re-prune gstack skills using .claude/gstack-curation.yml as the source of truth.
#
# Behavior change vs the old hardcoded KEEP=() list:
#   - Reads gstack-curation.yml: keeps anything with status=curated, removes
#     anything with status=skipped or status=deferred.
#   - Skills present on disk but absent from the yml are reported as
#     UNREVIEWED and left in place (so /gstack-curation-review can triage them
#     without losing data).
#   - Curated skills missing on disk are reported as DEAD CURATION (yml says
#     keep but the symlink is gone — usually means upstream removed the skill).
#
# Why: the old script silently deleted any skill not in its hardcoded list,
# which meant new upstream skills disappeared without anyone noticing. This
# version makes "what to do with new things" an explicit Lead decision.

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
SKILLS_DIR="$SCRIPT_DIR/skills"
MANIFEST="$SCRIPT_DIR/gstack-curation.yml"

if [ ! -f "$MANIFEST" ]; then
  echo "ERROR: $MANIFEST not found. Cannot prune without curation manifest." >&2
  exit 1
fi

# Parse yml without yq dependency: extract "  <name>:" entries and their status.
# Format assumption (validated by writing the manifest ourselves):
#   <2 spaces><skill-name>:
#     status: <value>
parse_manifest() {
  awk '
    /^  [a-z][a-z0-9-]*:[[:space:]]*$/ {
      name = $1; sub(/:$/, "", name); current = name; next
    }
    /^    status:/ {
      status = $2
      print current "\t" status
    }
  ' "$MANIFEST"
}

# Build a tab-separated lookup table (name<TAB>status) once, then look up by grep.
# Avoids bash 4 associative arrays so this runs on macOS default bash 3.2.
LOOKUP="$(parse_manifest)"

status_of() {
  echo "$LOOKUP" | awk -F'\t' -v n="$1" '$1 == n { print $2; exit }'
}

cd "$SKILLS_DIR"

removed=0
kept=0
unreviewed=()
dead=()

for entry in gstack-*; do
  [ -e "$entry" ] || continue
  s="$(status_of "$entry")"
  case "$s" in
    curated)
      kept=$((kept + 1))
      ;;
    skipped|deferred)
      echo "  removing $entry (status=$s)"
      rm -rf "$entry"
      removed=$((removed + 1))
      ;;
    "")
      unreviewed+=("$entry")
      ;;
  esac
done

# Detect curated-in-manifest-but-missing-on-disk
while IFS=$'\t' read -r name status; do
  [ "$status" = "curated" ] || continue
  [ -e "$name" ] || dead+=("$name")
done <<< "$LOOKUP"

echo ""
echo "Pruned: $removed   Kept: $kept"

if [ "${#unreviewed[@]}" -gt 0 ]; then
  echo ""
  echo "⚠️  UNREVIEWED skills (present on disk, not in manifest):"
  for u in "${unreviewed[@]}"; do echo "    - $u"; done
  echo "    Run /gstack-curation-review to triage these."
fi

if [ "${#dead[@]}" -gt 0 ]; then
  echo ""
  echo "⚠️  DEAD curation (manifest says curated, but skill is missing):"
  for d in "${dead[@]}"; do echo "    - $d"; done
  echo "    Likely upstream removed it. Update manifest or restore."
fi
