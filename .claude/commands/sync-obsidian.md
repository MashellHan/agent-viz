---
description: Refresh the human-readable Obsidian vault digests (Harness, Product-Positioning, Competitive-Landscape) from the current state of the code repo.
---

You are the Lead. The user wants to refresh the Obsidian knowledge vault so it reflects the current state of the project.

## Source of truth

- **Code repo (operational, agent-owned)**: `/Users/mengxionghan/workspace/agenthub/`
  - `.claude/agents/`, `.claude/commands/`, `.claude/skills/` — current harness wiring
  - `docs/ROADMAP.md` — current priorities
  - `docs/features/<slug>/00-spec.md` + `01-competitors.md` — per-feature truth
  - `docs/ARCHITECTURE.md`, `docs/DESIGN-SYSTEM.md`

- **Obsidian vault (human digest, you write here)**: `/Users/mengxionghan/workspace/Private/docs/Projects/Agent-Viz/`
  - `Harness.md` — current architecture of the agent team
  - `Product-Positioning.md` — what we are, who for, why now
  - `Competitive-Landscape.md` — cross-feature competitive view + whitespace
  - `shipped/<YYYY-MM>/<slug>.md` — written by `/feature` after each ship; you don't touch these

## What to do

1. **Harness.md** — diff against current `.claude/agents/` + `.claude/commands/` + `.claude/skills/`. If team roles, pipeline, or skill counts changed, rewrite the relevant sections. Keep it scannable (TL;DR + table + ASCII pipeline).

2. **Product-Positioning.md** — scan all `docs/features/*/00-spec.md` for the "Problem" and "User & Use Case" sections. Synthesize:
   - What is AgentHub (1 paragraph)
   - Who it's for (concrete personas)
   - Why now (what changed in the agent landscape)
   - What we're NOT (explicit non-goals)
   - 3 sentences a stranger would understand
   - Tagline candidates

3. **Competitive-Landscape.md** — read every `docs/features/*/01-competitors.md`. Build:
   - Direct competitors table (deduped across features)
   - Adjacent / inspiration table
   - Whitespace patterns competitors collectively miss
   - Pricing snapshot if applicable
   - Sources list

## Hard rules

- **Only write inside the Obsidian vault.** Never edit code-repo docs from this command.
- **Never invent facts.** If a section has no source material in the code repo, leave the placeholder.
- **Preserve `102 - Agent-Viz-PRD.md` and `101-...landscape.md`** — those are user-authored.
- **Don't touch `shipped/`** — those are append-only feature digests.

## Output

Print a short summary: which of the 3 files you updated, and a 1-line diff per file.
