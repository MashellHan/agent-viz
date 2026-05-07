# Claude Code (official) vs agent-viz — Competitive Analysis

**Date:** 2026-05-07
**Author:** PM (subagent), dispatched by Lead
**Audience:** agent-viz project owner — single-person decision support
**Tone:** honest. No soft-pedal.

---

## TL;DR

The official Claude Code desktop app (Mac/Windows, redesigned April 2026) shipped a **multi-session parallel sidebar with status filters, a subagent pane, a tasks pane, verbose transcript view, diff viewer with line comments, usage ring, CI auto-fix, and Routines (scheduled cloud agents)**. It is no longer "just a CLI." Several agent-viz features are now **direct overlap** with a built-in offering shipped by the platform vendor.

agent-viz still wins on: **historical/post-hoc replay (time-travel through completed sessions), cross-session aggregation (Catalog of Skills/MCP/Tools/Sub-agent usage frequency + success rate), anomaly/loop detection with desktop notifications, fixed-roster monitoring, and the read-only observer stance** (Claude Code is a creator-tool — it doesn't visualize *how the agent ran*; it lets you *run* the agent).

agent-viz **risks subsumption** on: live multi-session sidebar (already lost), live single-session inspector ("Verbose" + subagent pane partially covers this), per-session cost (`/cost` + usage ring), and parallel agent monitoring (Tasks pane + subagent pane).

**Verdict: pivot the positioning, not the codebase.** Drop "live activity monitor" framing as the primary value prop — the platform vendor now ships that. Double down on **post-hoc forensics + cross-session aggregation + anomaly alerts** — three places where Anthropic structurally won't compete (because their product is an in-session creator tool, not a multi-session retrospective tool).

---

## 1. agent-viz inventory (today)

### Shipped (`PIPELINE-STATE.json` status = `shipped`)
- `session-foundation` — Rust file watcher, 19-variant typed `AgentAction` parser, in-memory `SessionIndex`, Tauri IPC (`list_sessions` / `get_session_spans` / `subscribe_*`), TS schema mirror. 0% unknown rate on 777-session/394 MB corpus.
- `swimlane-retire` — removed multi-session aerial timeline after 3 polish iterations failed; converged on list + drilldown + topology.
- `replay-node-graph` (v0.4 core) — animated Agent Flow with 4 fixed lanes (USER INPUT / MAIN AGENT / REASONING / TOOLING), glowing rounded-rect nodes, concentric pulse on active, Bezier edges with traveling light dot, camera auto-pan, Step Inspector right panel.
- `agent-overview-island` — live topology view (⌘3 Overview).
- `flow-layout-redesign`, `flow-live-activity` — Flow tab split into live cockpit + replay.
- `session-agent-detail` — Active/Idle/Ended sidebar tabs, single-session Agent Detail center pane, sub-agent status taxonomy (active/done/failed/stuck), 60s STUCK heuristic, files-touched aggregator, 40px activity mini-strip.
- `perf-monitoring` — three-layer (always-on phase markers + on-demand Tracy + checked-in `perf-budgets.json` + Vitest CI guard).
- `replay-detail-redesign` + `replay-page-refactor-v2` + `replay-two-tier-layout` + `inspector-agent-conversation` + `replay-content-density` — five surgical hotfixes May 6 wiring up the parent-agent + sub-agent topology page (CurrentActionBlock, SubAgentRosterStrip 5-role roster sourced from `.claude/agents/`, two-tier layout, Inspector with MAIN/SUB badges + transcript scrollback, lazy-fetched child sessions).
- `sidebar-title-project` — sidebar shows real titles + project, not opaque IDs.
- `window-default-fullscreen` — opens maximized; sidebar 225 / inspector clamp(560, 0.42 × vw, 1100); min-widths spec'd.

### In-flight
- `swimlane-live-view` (status = retired but JSON still says in_progress), `replay-detail-redesign` (reviewer phase), `menu-bar-entry`, `window-default-fullscreen` (just specced).

### Architecture summary
Tauri 2 + React 19 + Vite + TS. Rust backend with `notify-debouncer-full` watcher → `RwLock<HashMap<SessionId, Session>>` → typed IPC. Frontend uses derived selectors (`src/replay/selectors/*`) over `Session + Span[]`. No SQLite yet (in-memory only, premature optimization deferred). Cold-start ~2.0s on 776-session corpus — headroom is thin.

### Stated PRD positioning
> "Claude Code agent's **activity monitor + DVR** — Tauri-native macOS desktop, simultaneously providing swimlane live stream, node-graph replay, usage analysis, Skills/MCP asset view. Local-first. Zero-config."

Killer features per PRD: **Catalog (F4: Skills/MCP/Tools/Sub-agent frequency + success rate)** + **Anomaly detection + macOS notifications (F5)** + **menu-bar persistence (F7)**. Both Catalog and Anomaly are still **Later/P2** in `ROADMAP.md` — i.e., the differentiating ones haven't shipped yet. Everything shipped to date is in the "table-stakes" bucket.

---

## 2. Claude Code (official) — surface area as of May 2026

Sources confirmed via `code.claude.com/docs/en/desktop`, `whats-new`, MacRumors, VentureBeat, Reddit announcement.

### Desktop app (Mac + Windows, NOT Linux)
- **Three top-level tabs**: Chat / Cowork (Dispatch + long-running) / **Code** (this is the relevant one).
- **Sidebar**: lists all sessions (active + recent), filter by status / project / environment, group by project, run multiple in parallel. Click + Cmd to view two sessions side-by-side.
- **Per-session panes** (drag-and-drop arrangement): chat, diff, preview, terminal, file editor, plan, **tasks**, **subagent**.
- **Tasks pane**: shows background work running inside the current session — subagents, background shell commands, workflows. Click any entry to see output in the **subagent pane** or stop it.
- **Transcript view modes**: Normal (collapsed tool calls) / **Verbose (every tool call, file read, intermediate step)** / Summary (only final responses + changes).
- **Usage ring**: context window usage + plan usage for the period. `/usage` and `/cost` slash commands.
- **Diff viewer**: file-by-file, line-level comments (Cmd+Enter to submit batch). `Review code` button runs in-line code review.
- **CI status bar + Auto-fix + Auto-merge** (uses `gh` CLI to poll checks).
- **Preview pane**: embedded browser for dev server, persists cookies, takes screenshots, auto-verifies changes.
- **Side chats** (Cmd+;): ask question against session context without polluting the main thread.
- **Computer use** in Desktop (research preview).
- **Routines** (Week 16): scheduled/triggered cloud agents from the web app.
- **Session recap** (Week 17): summarizes what happened while terminal was unfocused.
- **Custom themes** (Week 17), **Auto mode** (Week 13), **transcript search** (Week 13).
- **Continue in...**: push local session to web/cloud or open in IDE.
- **Dispatch**: phone-initiated sessions appear in Code sidebar with badge, push notifications.
- **Worktree-per-session**: each session gets a Git worktree for isolation.

### Web app (`claude.ai/code` / `code.claude.com`)
- Async cloud sessions, sandboxed envs, network allow-lists, repo config (`CLAUDE.md`, `.claude/*`) loaded automatically.
- Sessions sidebar redesign + drag-and-drop layout (Week 17).
- `/teleport` and `--remote` for moving sessions between web ↔ terminal.

### CLI
- `/cost`, `/usage`, `/context`, `/compact`, `/btw`, `/loop`, `/ultrareview`, `/team-onboarding`, `/autofix-pr`, `/effort`, `/theme`, transcript search via `/`.
- Native binaries (Week 16), conditional `if` hooks (Week 14), per-tool MCP result-size override.
- The **Monitor tool** (Week 15) streams background events into the conversation so Claude can tail logs and react live.

### What's structurally absent (May 2026)
- **No historical replay/scrub through past completed sessions.** Sessions are conversations, not archived runs you re-watch. Closing a session preserves chat history but there's no time-travel UI.
- **No cross-session aggregation/analytics dashboard.** No "which Skills did I use most this week," no MCP success-rate matrix, no per-tool frequency. `/usage` shows plan token totals only.
- **No anomaly/loop detection.** No proactive notification for stale sessions, token spikes, or repeated-failure loops.
- **No menu bar persistence with live counters** (only the Desktop window).
- **No unified history across surfaces** (CLI/Desktop/Web/VS Code) — closed as duplicate of #42050/#28791/#44063, no Anthropic response, no timeline.
- **No hook-fired event timeline** (hooks run, but their fire history isn't visualized).
- **No multi-machine roll-up.** Each Desktop install is its own world.

### Third-party tooling already targeting Claude Code
- `claude-replay` (es617) — converts sessions to embeddable HTML
- `agents-observe` (simple10) — swimlane live dashboard, 507 stars
- `claude-trace-replay` (harrylettering) — node-graph replay, 71 stars
- `claude-code-dashboard` (ek33450505) — full dashboard
- `ccusage` (ryoppippi) — **13,375 stars**, the de-facto cost CLI
- `claude-code-log` (daaain) — 971 stars, static HTML reports
- `Agent Flow` (Reddit-popular) — VSCode-integrated visualizer

The Catalog/anomaly/menu-bar gap is **also unfilled by third parties** — every existing tool sits in either "session viewer" or "cost CLI" buckets. Confirms agent-viz's PRD differentiation thesis.

---

## 3. Capability matrix

| # | Capability | Claude Code (official) | agent-viz today | Notes / Delta |
|---|---|---|---|---|
| **Session list + parallel monitoring** ||||
| 1 | List active sessions | ✅ Sidebar, filterable | ✅ Sidebar Active/Idle/Ended tabs | Tied. Official has filter-by-environment which agent-viz lacks. |
| 2 | List historical sessions | 🟡 Recent only, conversation-centric | ✅ Full corpus from `~/.claude/projects/` | **agent-viz wins**. Official treats sessions as live conversations; agent-viz scans 777+ historical. |
| 3 | Cross-machine session view | ❌ | ❌ | Both miss. Open GitHub issue #49775 (unified history) closed unanswered. |
| 4 | Run two sessions side-by-side | ✅ Cmd+click | 🟡 Single-session detail only | Official wins. agent-viz never specced two-detail split. |
| 5 | Filter by status/project/env | ✅ All three | 🟡 Status only | Official wins. |
| 6 | Group by project | ✅ | 🟡 Sidebar shows project but no grouping | Official wins (small). |
| **Single-session inspection** ||||
| 7 | Verbose transcript (every tool call) | ✅ View mode toggle | ✅ Inspector + AgentConversationBody | Tied. agent-viz has more visual chrome (kind colors, badges); official is denser/textual. |
| 8 | Subagent pane | ✅ Tasks + subagent panes | ✅ SubAgentRosterStrip + SubAgentCardList + drilldown | **Tied — direct overlap**. Official shipped this Apr 2026; agent-viz shipped May 6 (yesterday). |
| 9 | File diff with line comments | ✅ Built-in, with `Review code` | ❌ | Official wins big. agent-viz has files-touched list, no diff renderer. PRD F2.1 deferred. |
| 10 | Bash terminal cards (exitCode highlight) | 🟡 In transcript text | ❌ | Both weak. Official surfaces in chat; agent-viz has typed `bash` action but no styled card. |
| 11 | Hook-fired event timeline | ❌ Hooks run silently | ❌ | Both miss. Hooks visible only in `tool_use` if they print. Open opportunity. |
| **Replay / time-travel** ||||
| 12 | Step / pause / speed scrub through past run | ❌ | ✅ replay-node-graph (Bloom node graph + scrub strip) | **agent-viz wins**. Official has zero replay. |
| 13 | Camera auto-pan / animated transitions | ❌ | ✅ | **agent-viz wins.** |
| 14 | Frame-by-frame agent flow viz | ❌ | ✅ | **agent-viz wins.** |
| 15 | Per-frame Step Inspector with prev/next context | ❌ | ✅ | **agent-viz wins.** |
| **Live activity / "what's happening NOW"** ||||
| 16 | Per-session live status indicator | ✅ Sidebar status | ✅ Active/Idle/Ended + live badges | Tied. |
| 17 | Live current-action display | ✅ In chat | ✅ CurrentActionBlock with kind tint | Tied. agent-viz reads better at-a-glance; official requires reading scrolling text. |
| 18 | Fixed-roster status board (5 named roles) | ❌ | ✅ SubAgentRosterStrip (pm/designer/dev/qa/reviewer from `.claude/agents/`) | **agent-viz wins** — but only if the user has a defined harness with named roles. Niche. |
| 19 | Session recap (what happened while away) | ✅ Week 17 ship | ❌ | **Official wins.** |
| **Cost / token observability** ||||
| 20 | In-session cost/token total | ✅ `/cost`, usage ring | ❌ | Official wins. PRD F3 still Later. |
| 21 | Plan-period usage tracking | ✅ Usage ring | ❌ | Official wins. |
| 22 | Per-turn token hotspot chart | ❌ | ❌ | Both miss. ccusage (third-party) has it. |
| 23 | 30-day cost trend / cache breakdown | ❌ in app | ❌ | Both miss. Anthropic's Console (web) has admin-only; ccusage (13k stars) is the de-facto solution. |
| 24 | Per-Skill / per-MCP-tool usage breakdown | ❌ | ❌ (PRD F4, Later) | **Both miss — open opportunity confirmed.** |
| **Catalog / asset visualization (PRD's "killer")** ||||
| 25 | Skill invocation frequency + success rate | ❌ | ❌ (PRD F4.1) | Open opportunity. |
| 26 | MCP server/tool matrix | ❌ | ❌ (PRD F4.2) | Open opportunity. |
| 27 | Built-in tool heatmap (Bash/Read/Edit/...) | ❌ | ❌ (PRD F4.3) | Open opportunity. |
| 28 | Sub-agent dispatch graph + per-type metrics | 🟡 Per-session subagent pane | 🟡 Roster cards + drilldown | Both partial. Neither does cross-session aggregation. |
| 29 | Reverse-lookup: "show me last 10 sessions that used skill X" | ❌ | ❌ (PRD F4.5) | Open opportunity. |
| **Anomaly / intelligence** ||||
| 30 | Loop detection (modify→fail→retry N times) | ❌ | ❌ (PRD F5.1, Later) | Open opportunity. |
| 31 | Token spike alert | ❌ | ❌ (PRD F5.2) | Open opportunity. |
| 32 | Stale session detection | ❌ | 🟡 STUCK heuristic exists | agent-viz has the building block (60s STUCK), no notification yet. |
| 33 | Approval-pending desktop notification | 🟡 CI/PR notifications only | ❌ (PRD F5.4 Later) | Open opportunity. |
| **Native / OS integration** ||||
| 34 | Menu-bar persistent indicator | ❌ | ❌ (in-flight: `menu-bar-entry`) | Open opportunity. |
| 35 | Desktop notifications | 🟡 CI-only | ❌ | Mostly open. |
| 36 | macOS-native shell (Tauri) | ❌ Electron | ✅ Tauri 2 | **agent-viz wins** structurally — smaller footprint. (User-invisible.) |
| 37 | Linux support | ❌ "use the CLI" | 🟡 macOS-first; Tauri can ship Linux | **agent-viz could win** if it ships Linux (currently it doesn't either). |
| **Distribution / install** ||||
| 38 | One-click install | ✅ DMG / installer | ❌ Not yet packaged for distribution | Official wins. |
| 39 | Zero-config (works against existing `~/.claude/`) | ✅ | ✅ | Tied. |
| 40 | Privacy / local-only | 🟡 Local sessions yes; cloud sessions no | ✅ Always local | agent-viz wins for the privacy-first segment. |

**Score**: rough count — Official has clear advantage on **9** rows; agent-viz has clear advantage on **6** rows; **8** rows are open opportunities that match agent-viz's PRD F4/F5/F7 killer-feature roadmap.

---

## 4. Verdict (honest)

### A. Overlap — direct, painful
- **Live multi-session sidebar with status filters** (rows 1, 5, 6) — official shipped a better one.
- **Subagent pane / parallel-agent monitoring** (row 8) — official shipped this Apr 2026; agent-viz shipped a roster strip May 6 covering the same job. **The user might reasonably ask "why am I building this when Claude Code already has it?"**
- **Verbose transcript view** (row 7) — official's "Verbose" mode is the default expectation now.
- **Per-session live status** (rows 16, 17) — official has this in chat; agent-viz has it in tinted blocks. agent-viz's chrome is prettier; the *information* is the same.
- **Per-session token/cost** (rows 20, 21) — official has `/cost` + usage ring; agent-viz has nothing here.

### B. agent-viz wins (with confidence)
- **High confidence**: Historical replay / scrub / animated agent flow over completed sessions (rows 12–15). **Official has zero of this** and is structurally unlikely to add it (their product framing is "you are running an agent right now," not "let's re-watch what an agent did last week"). This is the strongest moat.
- **High confidence**: Reading historical corpus directly from `~/.claude/projects/` JSONL — full retroactive view of every session ever recorded (row 2). Official is conversation-centric.
- **Medium confidence**: Tauri-native (smaller, faster, macOS-native HIG). Real but invisible to most users; not a marketing line.
- **Low–medium confidence**: Fixed-roster status board (row 18). It's a clever fit for users running a defined harness like this very project, but the population of users with `.claude/agents/*.md` defining a 5-role team is small. Niche win.
- **Latent (not shipped yet)**: PRD F4 Catalog and PRD F5 Anomaly — **the killer features that are still Later/P2.** If shipped, these are durable wins because they require cross-session aggregation that conflicts with the official product's session-as-conversation model.

### C. Claude Code wins
- **One-click install + auto-update** (row 38). agent-viz isn't packaged for distribution.
- **File diff with line comments + Review code button** (row 9). agent-viz has nothing here.
- **CI/PR auto-fix + auto-merge** (no row — outside agent-viz scope, but a major value capture for the official product).
- **Routines (scheduled cloud agents)** + **Dispatch (phone-initiated sessions)** — entire categories agent-viz doesn't even target.
- **Computer use, preview pane, integrated terminal, side chats** — official's IDE-like workspace ambitions are far beyond agent-viz's "viewer" framing.
- **Embedded in the user's actual workflow** — every Claude Code user opens the app to *do work*. agent-viz requires a separate intentional app launch. Stickiness asymmetry is huge.
- **Brand and distribution.** Anthropic ships to every Claude Code user; agent-viz has 0 stars.

### D. Likely subsumed soon (signals)
- **Session recap** (Week 17) — they're moving toward "what happened while you weren't looking," which is one half of the agent-viz value prop.
- **Cross-surface unified history** — open issue #49775 closed as duplicate of 3 prior issues; means it's tracked internally even if not shipped. Once they ship this, agent-viz's "I see all your historical sessions" advantage erodes.
- **Transcript search** (Week 13) — incremental moves into the inspection space.
- **Skills/MCP usage telemetry** — Anthropic has the telemetry pipe (`/usage`); a "skills heatmap" tab is one ship away. **This is the biggest threat to PRD F4 (Catalog), agent-viz's stated killer.** Estimated probability they ship this within 6 months: 40%. Within 18 months: 75%.
- **Loop detection / anomaly alerts** — `Auto mode` (Week 13) already includes "background safety checks." Anthropic could add "this looks like a loop, want me to stop?" inline. Estimated probability: 30% within 12 months.
- **Menu bar / desktop notifications** — they already do CI notifications; expanding to session-state notifications is a small ship.

### E. Will NOT be subsumed (structural)
- **Post-hoc time-travel replay over historical JSONL.** This requires treating past sessions as first-class artifacts, not just chat logs. Anthropic's product DNA is "do work now," not "review work later." This is the most defensible niche.
- **Cross-machine retrospective** (if agent-viz ever adds it). Anthropic's per-account model fights this; agent-viz's local-files model embraces it.
- **Forensic / audit-log framing for teams.** A separate observability-tier product is unlikely from Anthropic in <2 years; they'd partner before building.

---

## 5. Strategic recommendation

### The honest one-liner
> The official Claude Code app subsumed agent-viz's "live monitor" framing within 30 days of agent-viz's first ship. agent-viz's *codebase* is fine; agent-viz's *positioning* is now wrong. Pivot to "DVR + audit log + analytics for Claude Code, the things the official app structurally won't build."

### Pivot, don't wind down
The codebase has real assets — the Rust JSONL parser at 0% unknown rate on 777-session corpus, the typed AgentAction model, the replay-node-graph animated viz, the perf budget guard. None of this is wasted. What's wasted is the time spent polishing the live-activity surface (5 hotfixes in May 6 alone) which the official product did better in one ship.

### Re-positioning (proposed new one-liner)
~~"Activity monitor + DVR for Claude Code agents."~~
**"The forensic DVR + cross-session analytics for Claude Code. Re-watch any past run, find anomalies before they cost you, audit which skills/MCPs you actually use."**

This drops "activity monitor" (lost battle) and emphasizes three things Anthropic structurally won't build.

### 3–5 concrete next features (for ROADMAP)

1. **`catalog-skills-mcp` (P0, leapfrog) — promote from Later to Now.** This is PRD F4. Build the cross-session aggregation: per-Skill invocation frequency, per-MCP-server tool success rate, per-built-in-tool heat (Bash/Read/Edit/Grep/Glob/Task), and the reverse-lookup ("show me 10 most recent sessions that used Skill X"). The data is already in `SessionIndex`. **This is the highest-leverage move because:** (a) it's PRD's stated killer, (b) it's structurally unlikely to be subsumed, (c) it converts the existing parser/index investment into product value, (d) ccusage has 13k stars proving demand for cross-session aggregation, and (e) Anthropic's `/usage` only does plan totals, not per-asset breakdown. Owner: PM next, then Dev. Complexity: M.

2. **`anomaly-loop-detector` (P0) — promote PRD F5.1 + F5.3 + F5.4 from Later to Now.** Loop detection (same file modified → tested → failed N times), stale session (`STUCK` already exists as a building block), approval-pending. Pair with macOS desktop notifications. **Differentiator:** Anthropic's Auto mode does *in-session* safety, not *retrospective* "you spent 20 minutes in this loop yesterday." Owner: PM next. Complexity: M.

3. **`menu-bar-live-counters` — finish the in-flight `menu-bar-entry`.** Persistent macOS menu-bar item showing: live session count, total token spend today, count of stale/loop-flagged sessions, count of approval-pending. This is the only always-visible surface; differentiates against the official Desktop's window-only model. Owner: existing in-flight feature; finish iteration. Complexity: S–M.

4. **`replay-export-shareable-html` — adopt claude-replay's pattern.** Single HTML file export of a replay, embeddable in PRs / Slack / docs. Combines agent-viz's animated replay (the official has zero replay) with the proven distribution model of claude-replay (es617). Cheap to build; immediately shareable; creates inbound traffic from "what's that animation in your PR comment?" Owner: PM next, then Dev. Complexity: S.

5. **`session-compare-with-ai-retro` — bring forward PRD F6.** Side-by-side replay of two sessions + AI-generated retrospective (calls local `claude` CLI with the structured-compressed log). Anthropic will not ship this — it's adversarial to their "let me run a new session for you" framing. claude-trace-replay already validated the AI-retro prompt structure. Owner: PM, then Dev. Complexity: M–L. **Defer until 1–4 ship**, but call out as the v0.6 north-star to avoid drift back into chrome polish.

### What to STOP doing
- Stop hotfixing the live-activity surface. The May-6 cluster (`replay-detail-redesign` / `replay-page-refactor-v2` / `replay-two-tier-layout` / `inspector-agent-conversation` / `replay-content-density`) was 5 surgical iterations on a surface that is now permanently second-best to the official product. The page is *good enough*. Stop polishing it.
- Stop adding "live monitor" framing to copy/positioning. Lead with "DVR" and "Catalog."
- Defer anything that overlaps with the official Tasks/Subagent pane (e.g. an in-session sub-agent dispatcher). It's a losing battle.

### Wind-down threshold (be honest about quitting)
If by the time `catalog-skills-mcp` ships (call it 4 weeks), Anthropic has shipped *any* of:
- A built-in Skills/MCP usage dashboard
- A historical replay / scrub view
- Cross-session aggregation in `/usage`

…then re-evaluate. Two of those would be a strong signal to wind agent-viz down to a personal-use tool and stop investing harness time. None of those would mean the moat is intact and aggressive investment is justified.

---

## 6. Sources

- [Claude Code Desktop docs (`code.claude.com/docs/en/desktop`)](https://code.claude.com/docs/en/desktop) — primary source for tabs, panes, sidebar, tasks pane, subagent pane, view modes, usage ring.
- [Claude Code What's New](https://code.claude.com/docs/en/whats-new) — Weeks 13–17 ship history (Auto mode, Computer use in Desktop, /ultrareview, session recap, custom themes, Web sidebar redesign, Routines).
- [MacRumors: "Anthropic Rebuilds Claude Code Desktop App Around Parallel Sessions" (Apr 2026)](https://www.macrumors.com/2026/04/15/anthropic-rebuilds-claude-code-desktop-app/)
- [VentureBeat: "We tested Anthropic's redesigned Claude Code desktop app and Routines"](https://venturebeat.com/orchestration/we-tested-anthropics-redesigned-claude-code-desktop-app-and-routines-heres-what-enterprises-should-know) — independent review (fetch failed, secondary cite).
- [Claude Code Web docs](https://code.claude.com/docs/en/claude-code-on-the-web) — async cloud sessions, repo config loading.
- [GitHub anthropics/claude-code#49775 — Unified session history across CLI/Desktop/VS Code/Web](https://github.com/anthropics/claude-code/issues/49775) — closed, no Anthropic response, dup of #42050/#28791/#44063. Confirms cross-surface gap.
- [Reddit r/ClaudeCode — Desktop redesign + multi-session announcement](https://www.reddit.com/r/ClaudeCode/comments/1sljk0t/claude_code_just_got_a_full_desktop_redesign/)
- [Simon Willison: "Claude Code for web — a new asynchronous coding agent" (Oct 2025)](https://simonwillison.net/2025/Oct/20/claude-code-for-web/)
- Third-party landscape: [`claude-replay` (es617)](https://github.com/es617/claude-replay), [`agents-observe` (simple10)](https://github.com/simple10/agents-observe), [`claude-trace-replay` (harrylettering)](https://github.com/harrylettering/claude-trace-replay), [`ccusage` (ryoppippi)](https://github.com/ryoppippi/ccusage) — all corroborate that Catalog/Anomaly is unfilled.
- agent-viz internal: `docs/ROADMAP.md`, `docs/ARCHITECTURE.md`, `~/workspace/Private/docs/Projects/Agent-Viz/102 - Agent-Viz-PRD.md`, `~/workspace/Private/docs/Projects/Agent-Viz/101- Claude-Code-Session-Replay-Landscape.md`, `docs/features/*/PIPELINE-STATE.json`, three May-2026 ship digests.
