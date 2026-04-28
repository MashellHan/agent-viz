# session-agent-detail (iter-1) — Replay-Page UX Hotfix

> v0.4.1 hotfix on top of `replay-node-graph` v0.4 (Animated Agent Flow as
> default tab) and `swimlane-live-view` v0.2. Triggered by 5 dogfood
> requests after first real use of the shipped Replay page.

## Problem

After v0.4 shipped, the first real dogfood pass exposed five concrete
breakages that make the Replay page **unusable for the actual job** — which
is "I have 5 Claude sessions running in 5 terminals; tell me which one
needs me **right now** and what each one's sub-agents are doing."

Verbatim from the user (2026-04-28):

1. The sidebar is one flat list of every session ever; **default view
   should be only what's currently active**, with tabs for `Idle` and
   `Ended` so I can opt into history.
2. The center pane is a multi-session swimlane — but I'm here because I
   already picked a session. **Show me only the selected session.**
3. For the selected session I want a **status roll-up of its sub-agents**
   (how many active, done, failed, stuck) plus per-sub-agent detail.
4. The timeline is **visually unreadable** — span dots and blocks overlap
   into mush.
5. Sidebar items and sub-agent rows are labelled with opaque ids
   (`agent-jobs/de8f05d9…`). **Give them real titles** like a chat session
   has.

The cost of not solving: the v0.4 ship demo works; real daily use does
not. The Replay page can technically render but cannot answer the
question the user opens it to ask. This makes us look like the structured
log viewers we're supposed to beat (claude-trace-replay, agents-observe).

## User & Use Case

**Persona — "Triage Tina."** Power Claude Code user. Runs 5–10 parallel
sessions across multiple cwd's: `agent-viz`, `gstack`, side-projects.
Each session spawns 1–8 sub-agents (`Task` tool dispatches). She does
something else (writes code, eats lunch, reviews PRs) and tabs back to
agent-viz every 5–15 minutes to triage.

**Scenario.** She opens agent-viz. She wants, in this order, in under
10 seconds:
1. "Which sessions are live right now?" → sidebar Active tab, default.
2. "Of those, which one needs me?" → session row visibly STUCK.
3. "What is *that* session's main agent doing, and which of its
   sub-agents is the one stuck?" → click row → Agent Detail page shows
   main-agent strip + sub-agent cards with per-card status.
4. "What files has it touched so far?" → files-touched panel on the
   same view.
5. Optionally: "Replay the last 30 spans of the stuck sub-agent." →
   `Open in Replay` action on the sub-agent card.

She does **not** want to scroll through ended sessions, see sessions
from yesterday, or stare at a multi-lane swimlane while she's already
focused on one session.

## Proposed Behavior

### Layout overview

```
┌────────────┬───────────────────────────────────────────────┐
│ SIDEBAR    │  AGENT DETAIL (single session, scoped)         │
│ 240px      │                                                │
│ ┌────────┐ │  Session header: title · status chip · cwd ·   │
│ │Active 5│ │                  duration · token count        │
│ │Idle  3 │ │                                                │
│ │Ended 27│ │  ┌─ MAIN AGENT ─────────────────────────────┐ │
│ └────────┘ │  │ status chip · current intent · file count │ │
│            │  └────────────────────────────────────────────┘ │
│ • Build    │                                                │
│   OAuth    │  SUB-AGENTS  [3 active · 2 done · 1 stuck · 0 │
│   ⚠ stuck  │                                       failed] │
│            │  ┌──────────────────────────────────────────┐ │
│ • Refactor │  │ ⚠ STUCK · dev · "implement OAuth2 token  │ │
│   parser   │  │ refresh"                                  │ │
│   ● live   │  │ 8m elapsed · 132 spans · NO ACTIVITY 2m14s│ │
│            │  │ Files touched: src/auth/token.ts, …       │ │
│ • Doc pass │  │ [Open in Replay →]  [Why stuck?]          │ │
│   ● live   │  └──────────────────────────────────────────┘ │
│            │  ┌──────────────────────────────────────────┐ │
│            │  │ ● ACTIVE · qa · "run e2e suite"          │ │
│            │  │ 1m elapsed · 14 spans                    │ │
│            │  └──────────────────────────────────────────┘ │
│            │  ⋯                                             │
│            │                                                │
│            │  ▾ FILES TOUCHED (12)                          │
│            │     src/auth/token.ts    write · 4× · 8s ago   │
│            │     src/auth/oauth.ts    edit  · 2× · 32s ago  │
│            │     ⋯                                          │
│            │                                                │
│            │  ── activity mini-strip (last 60s, 40px) ──    │
└────────────┴───────────────────────────────────────────────┘
```

### Sidebar — tabs

Three tabs across the top of the 240px sidebar:

| Tab    | Default | Source filter                                  |
|--------|---------|------------------------------------------------|
| Active | ✅ yes  | `derivedState ∈ { live, waiting }`             |
| Idle   |         | `derivedState === 'idle'`                       |
| Ended  |         | `derivedState === 'ended'` (Q-PM-1 heuristic)  |

Counts in the tab pill update live as sessions transition. Empty tab
shows a 1-line affordance ("No active sessions — running Claude Code in
a terminal will populate this.").

### Sidebar — row

Each row: title (1 line, 14px, ellipsis), status dot, last-activity
relative-time. Click selects the session and scopes the center pane.
Selection persists across tab switches if the session still matches the
filter; otherwise center pane shows an empty-state.

### Title derivation (sessions AND sub-agents)

Resolved by `deriveTitle(span_set)` in priority order:
1. **First user_message text**, trimmed, ≤ 80 chars, single-line. (For
   sub-agents: the `Task` tool's `prompt` argv that dispatched it.)
2. Else **cwd basename** of the session (sub-agents inherit parent's
   cwd → for them, fall through).
3. Else **session id short** (`agent-jobs/de8f05d9…` → `de8f05d9`).

Fallbacks are silent. No "Unnamed session" placeholder unless the span
set is genuinely empty.

### Center pane — Agent Detail

Replaces the iter-2 multi-session Animated Agent Flow when a session is
selected. (The multi-session swimlane visualization moves to its own
top-level tab, ⌘2 — see Out of Scope.)

Components, top to bottom:

1. **Session header.** Title · derivedState chip (live/waiting/idle/
   ended) · cwd · duration · model · cumulative input/output tokens.
2. **Main-agent strip.** One band representing the main agent.
   - Status chip (matches main-agent state).
   - Current intent (last user_message OR last assistant tool_use
     description, whichever is more recent).
   - Live counters: spans · files touched · tokens.
3. **Sub-agent roll-up bar.** `[3 active · 2 done · 1 stuck · 0 failed]`.
   Each segment is clickable; clicking filters the cards below. A 5th
   "idle" bucket exists but is collapsed by default (not in the bar
   header) since it is rarely actionable.
4. **Sub-agent cards** (one per `subagent_dispatch` in this session):
   - Status chip (active / done / failed / stuck / idle).
   - `agentType` from dispatch (e.g. `dev`, `qa`, `general-purpose`).
     If absent, ordinal `subagent #3`.
   - Task summary (derived title).
   - Elapsed time · span count.
   - "NO ACTIVITY Xm Ys" line if STUCK.
   - Files touched: top 3 paths inline; "+ N more" expands the panel
     below.
   - Actions: `Open in Replay →` (deep-links to ⌘1 Animated Agent Flow
     scoped to this sub-agent's span range) · `Why stuck?` (only on
     STUCK, opens drawer with last 5 spans).
5. **Files-touched panel** (collapsible, default-open if ≤10 files):
   aggregated across main + all sub-agents, deduped, sorted by
   last-modified-by-agent desc. Each row: path · op (edit/write/touch/
   delete/move) · count · "Xs ago" · click to reveal in Finder.
6. **Activity mini-strip** (40px, full-width, fixed-bottom). Last 60s
   of all spans across the session, time-axis left→right, dot color =
   kind, dot column = sub-agent (main = top column, sub-agents stacked
   below). Replaces the over-dense main timeline. **This is the
   "declutter" answer** — the dense per-second view is shrunk to a
   thin strip; full-density inspection happens in the ⌘1 Replay tab.

### STUCK definition (precise — Dev MUST implement exactly)

A sub-agent is STUCK if and only if:

```
parent_session.derivedState ∈ { live, waiting }
  AND  sub_agent.spans does NOT contain any subagent_return span
  AND  Date.now() - max(sub_agent.spans[*].timestamp) > 60_000  // ms
```

When STUCK toggles on, fire a one-shot transition (subtle pulse for
~600ms then settle) — not a sustained pulse. (Q-DESIGN-3 may override.)

### Status taxonomy (exhaustive — 5 buckets)

| Status | Definition                                                       |
|--------|------------------------------------------------------------------|
| active | Has at least one span in last 60s, no `subagent_return` yet.     |
| done   | Has a `subagent_return` span. Terminal.                          |
| failed | Has a `subagent_return` whose payload indicates error/non-zero.  |
| stuck  | See STUCK definition above.                                      |
| idle   | Parent session is idle/ended; sub-agent never returned.          |

### Files-touched data shape

```ts
type FileOp = 'edit' | 'write' | 'touch' | 'delete' | 'move' | 'mkdir' | 'cp';

interface FilesTouched {
  path: string;            // absolute or cwd-relative as observed
  op: FileOp;              // last op (most recent wins for the chip)
  opCounts: Record<FileOp, number>;
  byAgent: 'main' | string;  // sub-agent id, or 'main'
  firstAt: number;
  lastAt: number;
  count: number;
}
```

Aggregation rules:
- `file_edit` / `file_write` → direct mapping.
- `bash` whose command matches `^(rm|mv|touch|cp|mkdir)\s` → parse argv
  best-effort, extract path. On parse failure, drop silently (no error
  surfaced; AC-30).
- Dedup by `path`. `op` field on the merged row = the most-recent op.

## Acceptance Criteria

### Sidebar tabs
- [ ] AC1 — Three tabs render: `Active`, `Idle`, `Ended`.
- [ ] AC2 — Default selected tab on app open is `Active`.
- [ ] AC3 — Each tab pill shows a live count.
- [ ] AC4 — Switching tab re-filters the row list within ≤16ms (1 frame).
- [ ] AC5 — Empty tab shows the affordance copy (no blank pane).
- [ ] AC6 — Counts update without a tab re-click when sessions
  transition state.

### Sidebar titles
- [ ] AC7 — Sessions with a first user_message show that text (≤80 ch).
- [ ] AC8 — Sessions without user_message fall through to cwd basename.
- [ ] AC9 — Sessions without either fall through to short id.
- [ ] AC10 — Title row is single-line with ellipsis at 240px width.
- [ ] AC11 — Tooltip on hover shows full title.

### Center pane scope
- [ ] AC12 — Selecting a session shows ONLY that session's content.
- [ ] AC13 — No other session's spans, lanes, or dots are visible.
- [ ] AC14 — No session selected → empty-state with "Select a session…".
- [ ] AC15 — The multi-session swimlane visualization is reachable via
  ⌘2 (separate top-level tab) and is unchanged by this iter.

### Session header
- [ ] AC16 — Shows derived title, derivedState chip, cwd, duration,
  model, cumulative input/output token counts.
- [ ] AC17 — Header re-renders within 1 frame when new spans arrive.

### Main-agent strip
- [ ] AC18 — Status chip color matches DESIGN-SYSTEM kind table.
- [ ] AC19 — Current intent text updates with last user_message OR last
  assistant tool_use description (whichever timestamp is newer).
- [ ] AC20 — Counters (spans, files, tokens) update live.

### Sub-agent roll-up bar
- [ ] AC21 — Renders `[N active · N done · N stuck · N failed]`.
- [ ] AC22 — Counts sum to the rendered card count (excluding idle).
- [ ] AC23 — Clicking a segment filters cards below; click again clears.
- [ ] AC24 — Roll-up updates within 1s of any span ingest event.

### Sub-agent cards
- [ ] AC25 — One card per `subagent_dispatch` span in the session.
- [ ] AC26 — Card title uses derived title (Task prompt argv).
- [ ] AC27 — `agentType` rendered when present; `subagent #N` when not.
- [ ] AC28 — STUCK card shows "NO ACTIVITY Xm Ys" line.
- [ ] AC29 — STUCK transition fires a one-shot pulse, not sustained.
- [ ] AC30 — Top-3 file paths inline; "+ N more" expands files panel.
- [ ] AC31 — `Open in Replay →` deep-links to ⌘1 scoped to span range.
- [ ] AC32 — `Why stuck?` only renders on STUCK cards.

### Files-touched panel
- [ ] AC33 — Aggregates main + all sub-agents, deduped by path.
- [ ] AC34 — Sorted by lastAt desc.
- [ ] AC35 — Bash file-ops (`rm/mv/touch/cp/mkdir`) included.
- [ ] AC36 — Bash argv parse failure does not error or render placeholder.
- [ ] AC37 — Click row reveals file in Finder via `revealItemInDir`.
- [ ] AC38 — Defaults open ≤10 files; collapsed default >10.

### Activity mini-strip
- [ ] AC39 — Renders last 60s of spans, full-width, 40px tall, fixed bottom.
- [ ] AC40 — Dot color matches DESIGN-SYSTEM kind table.
- [ ] AC41 — Dot column = sub-agent lane (main on top).
- [ ] AC42 — Replaces the dense main timeline (no overlapping dots in the
  primary view).

### Live updates
- [ ] AC43 — All counters/chips/cards update within 1s of span ingest
  via existing `onSessionUpdated` IPC.

### Backward compat
- [ ] AC44 — ⌘1 Replay (Animated Agent Flow) continues to work
  unchanged for already-selected session.
- [ ] AC45 — ⌘2 Swimlane (multi-session) continues to work unchanged.

### Performance
- [ ] AC46 — Tab switch <16ms; selection switch <100ms; sub-agent
  re-derive <100ms for a 5k-span session (memoize if needed, Q-DEV-1).

### Demo bar
- [ ] AC47 — Hero screenshot shows Active tab with a STUCK sub-agent
  card visible and the status roll-up bar populated.

## Out of Scope

- Multi-session swimlane visualization in the Replay center pane (lives
  in ⌘2 only; preserved unchanged).
- Per-sub-agent token/cost breakdown (deferred to `insights-usage` v0.6).
- AI-generated "why stuck" diagnosis (Q-DESIGN-3 stub only this iter; no
  LLM call).
- Anomaly detection beyond the 60s STUCK heuristic (deferred to
  `anomaly-detector` v0.5).
- Search across sessions (deferred).
- Session-compare side-by-side (`session-compare` v1.0).
- Kanban board with state transitions (10× v0.5+ trajectory; out of iter-1).

## Open Questions

See `OPEN-QUESTIONS.md` for the full append-only log:
- Q-PM-1 — `ended` heuristic (derivedState + 24h mtime fallback).
- Q-PM-2 — STUCK threshold = 60s; revisit after dogfood.
- Q-PM-3 — Status taxonomy locked to 5 buckets; no "warning" / "approval".
- Q-DESIGN-1 — Sub-agent card layout at narrow widths.
- Q-DESIGN-2 — Files-touched panel placement.
- Q-DESIGN-3 — STUCK pulse: one-shot vs sustained.
- Q-DEV-1 — Live re-derivation cost; memoize if >100ms.
- Q-DEV-2 — Verify `agentType` parsed on `subagent_dispatch`.
- Q-DEV-3 — Bash argv parsing safety for quoted/exotic shell.
- Q-DEV-4 — File-mtime read at corpus scale for Q-PM-1 fallback.

## Priority

**P0 hotfix** — v0.4.1. The shipped v0.4 demo works but daily-use does
not; this fix is the difference between "we shipped a Replay page" and
"we shipped a Replay page Tina actually opens 20× a day." All 5 user
requests are concrete, blocking, and testable.

## 10× trajectory (NOT in scope, logged so it's not lost)

Iter-1 ships the diagnostic page. The 10× version (v0.5+) is a
**Sub-Agent Kanban**: columns = status buckets, cards = sub-agents, drag
= cancel/restart, dependency arrows between sub-agents, per-sub-agent
cost+token sparkline. Iter-1's status taxonomy and `FilesTouched` shape
are designed to be that Kanban's data plane unchanged.
