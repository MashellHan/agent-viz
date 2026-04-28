# swimlane-retire

**Status**: DRAFT (PM, iteration 1) · **Priority**: P0 · **Target version**: v0.4.4 hotfix
**Decision**: **A — Kill outright**
**Deliverable size**: small — single Dev pass, ~14 ACs

<!-- SECTION-1 -->

<!-- SECTION-2 -->

<!-- SECTION-3 -->

<!-- SECTION-4 -->

<!-- SECTION-5 -->

<!-- SECTION-6 -->

<!-- SECTION-7 -->

## Decision summary (TL;DR)

Delete the Swimlane page. The user has complained three times across iter-1/2/3 ("still cluttered" after sidechain join, perf passes, sub-lane work). The surface no longer has a unique job:

| Job swimlane was supposed to do | Today done by |
|---|---|
| "Of N parallel sessions, who is busy/stalled/waiting?" | Sidebar `Active \| Idle \| Ended` tabs (shipped in `session-agent-detail`) with derived titles + `liveCount` pill |
| "Live per-session topology / what's running now" | ⌘3 Overview / Agent Island (shipped in `agent-overview-island`) |
| "Single-session deep replay of dot-flow" | ⌘1 Flow (shipped in `replay-node-graph` iter-3) with ScrubMap |
| "What is each sub-agent doing in this session" | session-agent-detail SubAgentRollup + cards |
| "Forensic timeline of a single session" | Flow ScrubMap + Step Inspector |

**Nothing left for swimlane to do.** Keeping it costs (a) recurring user complaints, (b) the only remaining laggy surface (Q-PERF-1), (c) two right-panel surfaces competing for identity in `flow-layout-redesign`, (d) ongoing test/screenshot maintenance. Two-way door — code stays in git history (`e8a6295`, `7804c59`, `3c8add4`); resurrectable if a future user actually needs it.

**Reject B/C/D rationale:**

- **B (hide behind dev flag)** — defers the call. Dead-code rot, still imports, still ships in the bundle, ⌘2 still bound. Adds a half-state to test.
- **C (demote to "Lab")** — invents a UX surface (Lab menu) that doesn't exist anywhere else, just to preserve a feature the user said to remove. Worst of both worlds.
- **D (replace with a new aerial view)** — competitive scan (LangSmith, Datadog APM, Temporal UI, Langfuse) shows **nobody ships a multi-session aerial timeline** — they all converge on `trace list + drill-down + service map` (topology, not timeline). That confirms swimlane invented a primitive nobody validated. Reject.


## Problem

User-verbatim, 2026-04-28: **"考虑删除swimlane 现在看这个页面仍然很乱 或者隐藏页面"** ("Consider deleting the swimlane page — it still looks cluttered. Or hide the page.")

Third complaint after three remediation iterations:

- iter-1 (`3c8add4`) typed-dot multi-lane wall-clock view. Cluttered on real corpus.
- iter-2 (`7804c59`) elastic-gap, sub-lane, burst popover, keyboard nav. Still cluttered.
- iter-3 (`e8a6295`) sidechain join (814 jsonl files → 271 parent sessions). Still cluttered + still laggy (Q-PERF-1 → `swimlane-perf-pass`).

After iter-3 the harness shipped two replacement surfaces today (2026-04-28):

- ⌘1 Flow iter-3 (`fd18cd3`) — single-session deep flow with ScrubMap.
- ⌘3 Overview / Agent Island (`1890067`) — live per-session topology with morph springs.
- session-agent-detail (`f4ca672`) — single-session agent + sub-agent rollup, sidebar Active/Idle/Ended tabs replace "wall of dots" triage.

Each replacement was sized against a specific user job. Swimlane was always "look at everything at once," which is the exact frame the user calls "cluttered." The problem is not implementation polish — the primitive doesn't fit a concrete job we still care about.

**Cost of keeping it:**
- Every iteration of `flow-layout-redesign` and `Inspector` work has to thread a `mode === 'swimlane'` branch (`App.tsx:373` ternary, `Inspector.tsx` mode-aware switching, ModeTabs ⌘2 binding).
- Q-PERF-1 logged Sev2 — never closed. Removing the surface closes it for free.
- Right-panel identity work has to support a third mode the user wants gone.
- ~2,400 LOC across 16 files in `src/swimlane/` plus `swimlane.css` always-imported.

## User & Use Case

Same "Multi-worktree Mei" persona as the original swimlane spec, but today three other surfaces already do her jobs:

- "Who is busy?" — **Active** sidebar tab. 1 second.
- "What is this one session doing right now?" — ⌘3 Overview. Picture, not log.
- "What did this session just do?" — ⌘1 Flow. Animated playhead.

Swimlane was the v0.2 hero when none of those existed. They all exist now.

**Scenario after retirement:** Mei opens agent-viz. ⌘1 lands in Flow on the most-recent active session. ⌘3 shows live agent topology. ⌘2 routes to Overview (preserves muscle memory). Q-PERF-1 disappears.


## Proposed Behavior

### Surface changes the user sees

1. **Tab strip (`ModeTabs.tsx`) loses the "Swimlane" button.** Only `Flow (⌘1)` and `Overview (⌘3)` remain. Display order: Flow, Overview.
2. **⌘2 routes to Overview** — preserves muscle memory; no dead key. Tooltip on Overview tab reads `Overview (⌘2 / ⌘3)`.
3. **Default mode persistence** — `localStorage['agent-viz.mode'] === 'swimlane'` is migrated to `'replay'` on next launch (one-time migration in App.tsx mode loader).
4. **`?mode=swimlane` URL param** is honored as `?mode=replay` (silent redirect).
5. **Footer / status chrome** unchanged.

### Code changes (Dev's job — listed for QA scope)

| Surface | Action |
|---|---|
| `src/swimlane/` (16 files) | DELETE |
| `src/App.tsx:10` `import { Swimlane }` | REMOVE |
| `src/App.tsx:25` `import './swimlane/swimlane.css'` | REMOVE |
| `src/App.tsx:63-72` `centerMode` initializer | strip `'swimlane'` from union; migrate `'swimlane'` → `'replay'` |
| `src/App.tsx:142-150` ⌘1/⌘2/⌘3 handler | ⌘2 → `setCenterMode('overview')` |
| `src/App.tsx:253-257` `centerMode === 'swimlane'` exitReplay effect | REMOVE |
| `src/App.tsx:373` `centerMode === 'swimlane' ? <Swimlane …>` ternary | REMOVE branch |
| `src/replay/ModeTabs.tsx` | remove `'swimlane'` from `CenterMode` union; remove Swimlane button; tooltip on Overview → `(⌘2 / ⌘3)` |
| `src/inspector/Inspector.tsx` | remove `mode === 'swimlane'` branches if present |
| `tests/e2e/swimlane*.spec.ts` | DELETE |
| `tests/*.test.ts*` matching `swimlane.iter*` | DELETE |
| `docs/features/swimlane-live-view/screenshots/` | KEEP (historical; do not delete shipped screenshots) |
| Rust `session_index::ingest_file` sidechain-join logic | KEEP — data-plane, Overview + Flow + AgentDetail depend on it |

### Out of scope (explicit)

- No new UI primitive. Designer rubber-stamps the keybinding shuffle; no new components ship.
- No archival "Lab" menu.
- No Rust changes. Sidechain join stays.
- No bundle-size advertising — drop is a side effect, not a QA target.
- No removal of `docs/features/swimlane-live-view/` — stays as shipped-then-retired record. Roadmap marks it RETIRED.

### Migration / non-breakage

- `localStorage['agent-viz.mode'] === 'swimlane'` → silently overwritten to `'replay'` on next read. No toast, no prompt.
- URL `?mode=swimlane` → coerced to `'replay'`.
- ⌘2 still does something (routes to Overview). No keyboard regression.


## Acceptance Criteria

> 14 ACs. QA verifies each on the **real Tauri shell** (per `feedback_real_app_launch_qa`).

1. **`src/swimlane/` directory does not exist** in the working tree after the Dev pass.
2. **No file under `src/` imports from `./swimlane/`** — verified by `grep -r "from .*swimlane" src/` returning zero matches.
3. **ModeTabs renders only `Flow` and `Overview` buttons.** Visual snapshot of the tab strip in the real Tauri shell shows two tabs.
4. **⌘2 routes to Overview.** In the real Tauri shell, pressing ⌘2 from any starting mode lands on Overview (`data-testid="overview-island"` mounts).
5. **⌘1 still routes to Flow, ⌘3 still routes to Overview** — no regression.
6. **`localStorage` migration**: a fresh launch with `localStorage.setItem('agent-viz.mode', 'swimlane')` boots into Flow (`replay`); the localStorage value is rewritten to `'replay'` after first render.
7. **URL `?mode=swimlane` boots Flow** — no white-screen, no console error, mode store equals `'replay'`.
8. **No console error or warning** mentioning "swimlane", "Swimlane", or any removed identifier on cold launch in the real Tauri shell.
9. **Tooltip on Overview tab reads `Overview (⌘2 / ⌘3)`** — verified by hovering in the real Tauri shell.
10. **Inspector renders the correct kind-aware body** in both Flow and Overview modes (no regression from removing the `mode === 'swimlane'` branch).
11. **Q-PERF-1 (`swimlane-perf-pass`) is marked OBVIATED** in `docs/features/agent-overview-island/PIPELINE-STATE.json` open_questions.
12. **No swimlane Playwright tests run** (`bun run test:e2e` reports zero swimlane spec files matched, no flake from missing tests).
13. **Roadmap entry for `swimlane-live-view` is moved** out of "Recently shipped" into a new `## Retired` section with one-line rationale + pointer to this feature.
14. **Real-shell hero screenshot** captured by QA showing the new two-tab strip and Overview reachable via ⌘2 — saved to `docs/features/swimlane-retire/screenshots/01-two-tab-strip-real-shell.png`.

## Migration notes (for Lead's ship digest)

- **Two-way door**: code is in git history at `e8a6295`. To resurrect: `git checkout e8a6295 -- src/swimlane/ tests/e2e/swimlane*.spec.ts` plus restore App.tsx/ModeTabs branches.
- **Existing screenshots** in `docs/features/swimlane-live-view/screenshots/` are preserved as historical evidence.
- **Obsidian digest**: Lead writes a "retired" digest at `~/workspace/Private/docs/Projects/Agent-Viz/shipped/2026-04/swimlane-retire.md` linking back to the three iter ship digests.
- **`docs/ARCHITECTURE.md`**: drop "Swimlane is the v0.2 hero / multi-session aerial view" — replace with "multi-session triage = sidebar Active tab; live per-session topology = Overview."


## Out of Scope (re-asserted)

- Any new UI primitive
- Any change to the data plane (Rust parser, IPC, schema)
- Removal of historical screenshots / videos / specs under `docs/features/swimlane-live-view/`
- Bundle-size optimization passes
- A "settings → enable experimental views" preference
- Codex / Cursor adapter work (still v1.0+)

## Open Questions

Logged in `OPEN-QUESTIONS.md`:

1. **Q-DEV-1 [Sev3]** — Keep `App.tsx:253-257` swimlane exitReplay effect as defensive code? PM assumption: no — strip it; lazy `useState` initializer migration runs synchronously before first render.
2. **Q-DESIGN-1 [Sev3]** — Overview tab tooltip: `(⌘2 / ⌘3)` vs `(⌘3)` only? PM picks `(⌘2 / ⌘3)` — discoverability beats minimalism.
3. **Q-PM-1 [Sev3 / backlog]** — Future "bring back the timeline" request: revive from git, build minimal new, or decline and point at sidebar Active tab? PM default: decline until ≥3 distinct users ask.

## Priority

**P0 — actively building.** Direct user request after three remediation cycles. Cleans up in-flight `flow-layout-redesign` work. Closes Q-PERF-1 for free. Tiny single Dev pass. Two-way door.

## Success Metrics

- Tab strip drops 3 → 2 tabs.
- `src/` LOC drops by ~2,400 (16 files in `src/swimlane/`).
- Q-PERF-1 marked OBVIATED in `agent-overview-island/PIPELINE-STATE.json`.
- Zero new swimlane complaints in next dogfood cycle (trivially true — surface gone).
- Zero regressions on ⌘1 Flow or ⌘3 Overview verified by existing Playwright suites + real-shell QA.

