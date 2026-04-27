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

### session-foundation — v0.2 foundation
- **Why**: every later view (Swimlane, Replay, Catalog, Insights) consumes the
  same Session list and the same `AgentAction` event stream. Building those
  views before the data plane forces five incompatible parsers.
- **Owner-ish hint**: cross-cutting (Rust file watcher + jsonl parser, TS IPC
  client, minimal two-pane UI to validate end-to-end).
- **Complexity**: M.
- **Source**: PRD §3 (data model) + landscape gap analysis (only agents-observe
  unifies live+ended; nobody has first-class Skills/MCP variants).
- **Spec**: `docs/features/session-foundation/00-spec.md`

---

## Next (P1 — queued)

### swimlane-live-view — v0.2 user-facing
- **Why**: PRD F1. Once the foundation lands, the swimlane is the v0.2 hero
  view: per-session lane, dots flowing in real time, Live↔Rewind toggle. Maps
  to PRD US-1 ("5 terminals, who's busy?"). Reference: agents-observe (P2).
- **Owner-ish hint**: UI-heavy (DotContainer perf is a known cliff per P2's
  notes). Backend reuses session-foundation IPC subscriptions.
- **Complexity**: L.
- **Source**: PRD F1 + agents-observe demo gif as north star.

### replay-node-graph — v0.3 hero
- **Why**: PRD F2. Single-session deep replay with React Flow + step/pause/speed.
  Maps to US-2 ("40-min session, what happened?"). Reference: claude-trace-replay (P1).
- **Owner-ish hint**: UI-heavy + animation. Reuses `Span.parentId` tree from
  session-foundation.
- **Complexity**: L.
- **Source**: PRD F2.

---

## Later (P2 — backlog, idea-stage)

- **catalog-skills-mcp** (v0.4 ⚡ killer) — PRD F4. The differentiation point.
  Frequency / success-rate views over Skills, MCP servers, built-in tools, and
  sub-agents. **Strongly enabled by** session-foundation's first-class
  `mcp_tool_call` / `skill_invoke` / `subagent_dispatch` variants.
- **anomaly-detector** (v0.5 ⚡ killer) — PRD F5. Loop / token-spike / stale /
  approval-pending detection + macOS notifications. Requires hook-bridge
  ingestion (PRD F8.2) for sub-second latency.
- **menubar-notifications** (v0.5) — PRD F7.1, F7.2. Tauri-native menubar +
  desktop notifications. Independent of data-plane work; can parallel anomaly.
- **insights-usage** (v0.6) — PRD F3. Token / cost / cache / model breakdown.
  Adopts ccusage's pricing math.
- **session-compare** (v1.0) — PRD F6. Side-by-side A/B + AI retrospective.
- **codex-cursor-adapters** (post-v1.0) — `source: 'codex-cli' | 'cursor-agent'`
  adapters using the same `AgentAction` schema. Enabled, not blocked by, the
  schema choice in session-foundation.

---

## Recently added

- **2026-04-27** — `session-foundation` inserted as Now/P0; queued
  `swimlane-live-view` (P1) and `replay-node-graph` (P1); seeded `Later` from
  PRD §2.2–2.7 to make sequencing legible. Nothing bumped (roadmap was empty).

---

## Recently shipped

_(empty)_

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
