# Agent-Viz · Roadmap

> PM owns this file. Updated when new requirements come in (`/roadmap-add`) or when priorities shift after a milestone.

---

## Vision

agent-viz is the **activity monitor + DVR for Claude Code agents** — a Tauri-native
macOS desktop app that unifies live session monitoring, historical replay, asset
catalog (Skills / MCP / sub-agents), and usage analytics in one place. Local-first.
Zero-config. Reference PRD lives in the Obsidian vault at
`/Users/mengxionghan/workspace/Private/docs/Projects/Agent-Viz/102 - Agent-Viz-PRD.md`.

The roadmap below sequences the PRD's feature catalog into shippable slices.

---

## Now (P0 — actively building)

### swimlane-live-view — v0.2 hero
- **Why**: PRD F1 + US-1. session-foundation gave us the typed event stream;
  the swimlane is the user-visible visualization that turns 5+ parallel
  Claude Code terminals into a single glanceable wall-clock dot-flow. Without
  this view, v0.2 ships only "a list" — which `claude-code-log` and
  `Stargx/claude-code-dashboard` already give for free.
- **Owner-ish hint**: UI-heavy. Dev consumes existing IPC
  (`listSessions` / `getSessionSpans` / `onSessionUpdated`) — no new Tauri
  commands. Performance cliff to watch: 30 lanes × 60-min span @ 30 fps.
- **Complexity**: L.
- **Source**: PRD F1 (US-1) + agents-observe as visual reference (and
  competitive target — we differ on time axis and dot typing; see
  `docs/features/swimlane-live-view/01-competitors.md`).
- **Spec**: `docs/features/swimlane-live-view/00-spec.md`

---

## Next (P1 — queued)

### replay-node-graph — v0.3 hero
- **Why**: PRD F2. Single-session deep replay with React Flow + step/pause/speed.
  Maps to US-2 ("40-min session, what happened?"). Reference: claude-trace-replay (P1).
- **Owner-ish hint**: UI-heavy + animation. Reuses `Span.parentId` tree from
  session-foundation; swimlane Rewind is *not* a substitute (multi-lane
  scrubbing vs. single-session step-debugging).
- **Complexity**: L.
- **Source**: PRD F2.

---

## Later (P2 — backlog, idea-stage)

- **catalog-skills-mcp** (v0.4 ⚡ killer) — PRD F4. The differentiation point.
  Frequency / success-rate views over Skills, MCP servers, built-in tools, and
  sub-agents. **Strongly enabled by** session-foundation's first-class
  `mcp_tool_call` / `skill_invoke` / `subagent_dispatch` variants and by the
  swimlane's typed dot vocabulary.
- **anomaly-detector** (v0.5 ⚡ killer) — PRD F5. Loop / token-spike / stale /
  approval-pending detection + macOS notifications. Will re-color swimlane
  dots; the visual slot is reserved (see `swimlane-live-view` Q4).
- **menubar-notifications** (v0.5) — PRD F7.1, F7.2. Tauri-native menubar +
  desktop notifications. Hooks the swimlane's derived live-lane count into
  a menubar number.
- **insights-usage** (v0.6) — PRD F3. Token / cost / cache / model breakdown.
  Adopts ccusage's pricing math.
- **session-compare** (v1.0) — PRD F6. Side-by-side A/B + AI retrospective.
- **codex-cursor-adapters** (post-v1.0) — `source: 'codex-cli' | 'cursor-agent'`
  adapters using the same `AgentAction` schema. The swimlane's source filter
  chip already accommodates these from day one.

---

## Recently added

- **2026-04-27** — `swimlane-live-view` promoted to Now/P0 (was Next/P1) as
  the v0.2 hero ship. session-foundation moved to Recently shipped. No items
  bumped from Now (session-foundation completed and freed the slot).
- **2026-04-27** — `session-foundation` inserted as Now/P0; queued
  `swimlane-live-view` (P1) and `replay-node-graph` (P1); seeded `Later` from
  PRD §2.2–2.7 to make sequencing legible. Nothing bumped (roadmap was empty).

---

## Recently shipped

- **2026-04-27** — `session-foundation` (v0.2 foundation). Rust file watcher,
  19-variant typed `AgentAction` parser (0.00% unknown rate on 777-session
  real corpus), in-memory `SessionIndex`, Tauri IPC surface
  (`list_sessions` / `get_session_spans` / `subscribe_*`), TS schema mirror,
  minimal two-pane UI to validate the data plane end-to-end. Iter-2 fixed a
  Sev1 white-screen on lucide-react icon rename + null-unsafe `summarize`.
  53→74 tests, real-shell launch verified. See
  `docs/features/session-foundation/03-tech.md`.

---

## Notes for PM

- When inserting a new item, always include:
  - **Why** (1-line problem statement)
  - **Owner-ish hint** (UI-heavy / backend / cross-cutting)
  - **Estimated complexity** (S / M / L)
  - **Source** (user idea / competitor gap / tech debt / bug)
- When bumping items, leave a 1-line note explaining the swap.
- Keep the PRD (`Projects/Agent-Viz/102 - Agent-Viz-PRD.md`) as the source of
  intent; this roadmap sequences it.
