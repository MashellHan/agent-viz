#!/usr/bin/env bash
# Re-prune gstack skills after running ./setup or /gstack-upgrade.
# Keeps only the Tier 1 + Tier 2 set we curated for agent-viz.
set -e

SKILLS_DIR="$(cd "$(dirname "$0")/skills" && pwd)"

KEEP=(
  gstack-autoplan
  gstack-browse
  gstack-connect-chrome
  gstack-design-consultation
  gstack-design-review
  gstack-design-shotgun
  gstack-investigate
  gstack-learn
  gstack-office-hours
  gstack-open-gstack-browser
  gstack-plan-ceo-review
  gstack-plan-design-review
  gstack-plan-eng-review
  gstack-qa
  gstack-retro
  gstack-review
  gstack-setup-browser-cookies
  gstack-ship
  gstack-upgrade
)

cd "$SKILLS_DIR"
for entry in gstack-*; do
  keep=0
  for k in "${KEEP[@]}"; do
    [ "$entry" = "$k" ] && keep=1 && break
  done
  if [ "$keep" -eq 0 ]; then
    echo "  removing $entry"
    rm -rf "$entry"
  fi
done
echo "Done. Kept ${#KEEP[@]} gstack skills."
