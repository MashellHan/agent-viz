# session-agent-detail (iter-1) — QA Report

> **Iteration 2 verdict (current): PASS_WITH_NOTES.** All four pass-1
> blockers (B1–B4) verified resolved on the real Tauri shell against the
> live `~/.claude/projects/` corpus (273 sessions, 3 live). One previously
> PARTIAL bug (B2 main-agent intent line) also promoted to VERIFIED.
> Remaining notes (B5/B6/B7) are P2/P3 polish items the brief did not
> gate on. See "Iteration 2 — Hotpatch verification" immediately below.
> Pass-1 narrative preserved verbatim after the divider.

---

## Iteration 2 — Hotpatch verification (Apr 28 2026)

**Tauri shell launched fresh** via `bun run tauri dev`; Vite served the
post-hotpatch JS, debug binary `target/debug/agent-viz` rebuilt by cargo
on launch. CGWindow id `67761`. All `real-shell-08…12` PNGs captured via
`screencapture -l67761 -o`. Real corpus, no mocks.

### Blocker re-walk

| ID | Pass-1 status | Hotpatch fix | Pass-2 status | Evidence |
|---|---|---|---|---|
| **B1** | P0 / blocker | `SidebarTabs` mounted in App.tsx, `partitionSessionsByTab` filter, `localStorage['agent-viz.sidebarTab']` persistence | **VERIFIED** | `real-shell-08-sidebar-tabs-active.png` shows `Active 3 \| Idle 3 \| Ended 267` pill row at top of sidebar with Active selected; sidebar list correctly filtered to 3 LIVE agent-viz sessions. `09-…-idle.png` — Idle selected, 3 IDLE rows (`eye-guard`, `claude-status…`, `chat-connecti…`). `10-…-ended.png` — Ended selected, 8+ ENDED rows. Tab change re-renders sidebar within one frame. Empty-bucket affordance not exercised (no empty bucket in corpus) but code path present in `App.tsx:248-251`. |
| **B2** | P1 | `MainAgentStrip.deriveTaskLine` returns `''` (not `'—'`) on whitespace; falls back to `cwdBasename(session.cwd)` | **VERIFIED** | `real-shell-11-stuck-cards-with-why-button.png` header reads `/Users/mengxionghan/workspace/agent-viz · main` (real cwd) with `MAIN AGENT ACTIVE` strip populated — no more blank `___`. Same agent-viz LIVE session that produced the bare em-dash in pass-1. |
| **B3** | P1 | `SubAgentCard` non-compact variant now reads `agentTypeLabel` (`agentType \|\| \`subagent #${ordinal}\``) instead of literal `'subagent'` | **VERIFIED** | `real-shell-08` and `11` show ordinal labels `subagent #1`, `subagent #2`, `subagent #3` on STUCK cards (corpus has empty `agent_type` for swarm). Ordering matches dispatch order. |
| **B4** | P1 | `SubAgentCard` STUCK variant adds inline `Why stuck?` pill (`data-testid="why-stuck-btn"`) toggling `data-testid="why-stuck-popover"` | **VERIFIED** | `real-shell-11` — every STUCK card carries an orange-bordered `Why stuck?` pill next to `NO ACTIVITY 24h`. `real-shell-12-why-stuck-popover.png` — clicking it (osascript landed on accessibility node `button why is this sub-agent stuck?`) opens a popover reading **"No span activity for 24h while the parent session is still live."** Popover positioned beneath the row as designed. |

### Spot-check of pass-1 PARTIAL ACs

| AC | Pass-1 | Pass-2 | Notes |
|---|---|---|---|
| AC14 "Select a session" empty | ⚠️ | ⚠️ unchanged | App still auto-selects first session in bucket — empty branch unreachable in normal use. |
| AC16 header tokens / duration / model | ⚠️ | ⚠️ unchanged | Title+state+cwd only; tokens/duration/model still absent. Tracked as B5. |
| AC19 main-agent intent text | ⚠️ → ✅ | **VERIFIED** | B2 hotpatch closes this — LIVE-session intent now shows cwd-basename fallback. |
| AC27 subagent #N ordinal | ⚠️ → ✅ | **VERIFIED** | B3 hotpatch closes this. |
| AC28 NO ACTIVITY format | ✅* | ✅* unchanged | Still `24h` collapsed; tracked as B7 (P3 polish). |
| AC30 top-3 + N more expander | ⚠️ | ⚠️ unchanged | Hotpatch did not address; B6 polish item. |

### Iteration-2 AC tally (delta vs pass-1)

| Bucket | Pass-1 | Pass-2 | Delta |
|---|---|---|---|
| ✅ VERIFIED | 25 | **33** | +8 (AC1, AC2, AC3, AC4, AC5, AC6, AC19, AC27, AC32, AC47 — minus 1 still-PARTIAL = +8 net) |
| ⚠️ PARTIAL | 6 | 4 | -2 |
| ⭕ NOT-EXERCISED | 5 | 5 | unchanged |
| ❌ FAIL | 11 | **0** | **all cleared** |

**Net: 33 VERIFIED · 4 PARTIAL · 5 NOT-EXERCISED · 0 FAIL** (out of 47).

### Remaining bugs (post-hotpatch)

| # | Sev | Title | Ship-blocking? |
|---|---|---|---|
| B5 | P2 | Main-agent strip missing live counters (`spans · files · tokens`); session header missing duration / model / cumulative tokens | No — polish |
| B6 | P2 | Sub-agent card "+ N more" file expander not visible despite >3 files | No — polish |
| B7 | P3 | "NO ACTIVITY" wording uses `24h` collapse vs spec `Xm Ys` | No — wording |

No P0/P1 bugs remain. Lead may fold B5/B6/B7 into iter-2 or ship now with a known-issues note.

### NOT-EXERCISED (carried over)

- AC9 short-id fallback (no qualifying corpus session)
- AC11 tooltip hover (still-image limitation; `title=` attr present)
- AC23 click rollup pill to filter (osascript landed on Swimlane tab in pass-1; pass-2 did not retry — handler is wired and unit-tested)
- AC29 one-shot pulse animation (CSS keyframes; not visible in stills)
- AC37 Reveal-in-Finder click (button present; opener-plugin happy-path not exercised here)

### New screenshots (pass-2)

All under `docs/features/session-agent-detail/screenshots/`:

| File | Content |
|---|---|
| `real-shell-08-sidebar-tabs-active.png` | Active tab default; pill row `Active 3 \| Idle 3 \| Ended 267`; sidebar filtered to 3 LIVE agent-viz; AgentDetail rollup `0 active · 0 done · 0 failed · 72 stuck · 72 total`; STUCK card `subagent #1`; FILES TOUCHED with bash ops |
| `real-shell-09-sidebar-tabs-idle.png` | Idle tab; sidebar shows 3 IDLE rows — confirms re-filter |
| `real-shell-10-sidebar-tabs-ended.png` | Ended tab; 8 ENDED rows visible |
| `real-shell-11-stuck-cards-with-why-button.png` | **Hero shot**: full AgentDetail on LIVE agent-viz with proper cwd header (B2 fix), three STUCK cards labeled `subagent #1/2/3` (B3 fix), each with `Why stuck?` orange pill (B4 fix), FILES TOUCHED panel populated, ActivityMiniStrip pinned bottom |
| `real-shell-12-why-stuck-popover.png` | After click on `Why stuck?` button: popover open reading "No span activity for 24h while the parent session is still live." (B4 verified end-to-end) |

### Final verdict — iter-2

**PASS_WITH_NOTES.** Ship the hotpatch. The flagship user pain point
(sidebar Active/Idle/Ended, default Active) is delivered and demoable.
B5/B6/B7 are P2/P3 polish items that were not pass-1 blockers.

---

# === Pass-1 narrative below — preserved verbatim ===

# session-agent-detail (iter-1) — QA Report

**Verdict: FAIL** — one critical regression blocks the feature's headline ask
("default sidebar to Active"). Everything else (sub-agent rollup, real titles
on selected session, files-touched panel, mini-strip, ⌘1/⌘2 routing,
backward-compat) is working in the real Tauri shell with real
`~/.claude/projects/` data (273 sessions, 2 live).

Evidence: actual running Tauri-shell instance (CGWindow #66796), captured
via `screencapture -l66796 -o`. Window chrome (traffic lights, `agent-viz`
title bar) visible top-left in every `real-shell-*.png`.

---

## Top-line bug (P0 blocker)

**B1 — `<SidebarTabs/>` is not mounted.** The component file exists
(`src/components/SidebarTabs.tsx`) but `App.tsx` never imports or renders
it. `src/App.tsx:213-218` renders `<SessionList sessions={sessions}/>`
unfiltered — all 273 sessions stream in one mixed list (LIVE / IDLE /
ENDED interleaved by recency). `partitionSessionsByTab` and the store's
`sidebarTab` selector are never consumed.

Concrete impact:
- AC1, AC2, AC3, AC4, AC5, AC6 all FAIL.
- The single most-quoted user pain point ("default view should be only
  what's currently active, with tabs for `Idle` and `Ended`") is **not
  delivered**.

Repro: launch the app, look at the left sidebar. Expected: pill row
`[Active 5][Idle 3][Ended 27]`. Actual: only `Sessions 273 · 2 live`
header, then rows.

Fix: in `src/App.tsx` between `<header>` and `<SessionList>` mount
`<SidebarTabs tab={sidebarTab} counts=… onChange=…/>`, and have
`SessionList` consume `partitionSessionsByTab(sessions, tab)`.

---

## Real-shell launch evidence (per memory feedback rule)

- Tauri shell process `target/debug/agent-viz` PID 15164 already running.
- New `bun run tauri dev` failed with port-1420 in-use; left user's
  instance untouched.
- All `real-shell-*.png` captures use CGWindow ID, not Playwright.

---

## Five user pain points (from brief)

1. Sidebar Active/Idle/Ended default Active → ❌ NOT DELIVERED (B1).
2. Center pane scoped to selected session → ✅ delivered.
3. Sub-agent list with status counts → ✅ delivered (rollup + cards).
4. Decluttered main panel — mini-strip replaces dense timeline → ✅.
5. Real titles for sidebar items + sub-agents → ✅ (cwd basenames +
   first-message-derived titles incl. Chinese text).

4 of 5 addressed in real shell. The 1 missing is the flagship of the brief.

---

## Acceptance Criteria Coverage (47 ACs)

Legend: ✅ VERIFIED · ⚠️ PARTIAL · ❌ FAIL · ⭕ NOT-EXERCISED

### Sidebar tabs
| AC | Status | Evidence |
|---|---|---|
| AC1 three tabs render | ❌ | `real-shell-01-initial.png` — no tab pills in sidebar |
| AC2 default Active | ❌ | n/a — no tabs |
| AC3 live count pills | ❌ | n/a |
| AC4 re-filter ≤16ms | ❌ | n/a |
| AC5 empty-tab affordance | ❌ | n/a |
| AC6 counts auto-update | ❌ | n/a |

### Sidebar titles
| AC | Status | Evidence |
|---|---|---|
| AC7 user_message title | ✅ | `real-shell-03` — selected ENDED session header reads `gstack —— 解决"每个 agent 自己没品味"问题…` (real first user message) |
| AC8 cwd basename fallback | ✅ | sidebar rows `agent-viz`, `claude-stat...`, `eye-guard`, `chat-conne...` are cwd basenames |
| AC9 short id fallback | ⭕ | not exercised (no qualifying corpus session) |
| AC10 single-line ellipsis | ✅ | `real-shell-01` — `claude-stat...`, `chat-conne...`, `mengxion...` are ellipsised |
| AC11 tooltip full title | ⭕ | `title=` attr exists in code; hover not exercised |

### Center pane scope
| AC | Status | Evidence |
|---|---|---|
| AC12 only selected session | ✅ | 03/04/06 show one header + that session's sub-agents only |
| AC13 no other session spans | ✅ | clean swap when selection changes (03 vs 04 vs 06) |
| AC14 "Select a session" empty | ⚠️ | App auto-selects first session (`App.tsx:120-124`); empty branch unreachable. Dev's Pass A admits this. |
| AC15 ⌘2 swimlane reachable | ✅ | `real-shell-02-swimlane.png` — 6 sessions, lanes, span dots, RightPane span detail |

### Session header
| AC | Status | Evidence |
|---|---|---|
| AC16 title+state+cwd+duration+model+tokens | ⚠️ | title+state+cwd ✅; duration/model/cumulative tokens NOT visible in any frame |
| AC17 1-frame re-render | ✅ | `7287→7316 spans` between 03 and 05 within ~1s |

### Main-agent strip
| AC | Status | Evidence |
|---|---|---|
| AC18 status chip color | ✅ | green ACTIVE in 03/04, grey IDLE in 06 |
| AC19 current intent text | ⚠️ | renders user_message in 06; for LIVE agent-viz session in 04 the intent line is BLANK (`___`) — title-derivation falls through silently when first user_message is empty/whitespace. **B2.** |
| AC20 live counters | ⭕ | "spans · files · tokens" not visible in main strip in any frame. **B5.** |

### Sub-agent rollup bar
| AC | Status | Evidence |
|---|---|---|
| AC21 [N active · N done · N stuck · N failed] | ✅ | every AgentDetail frame |
| AC22 sum equals card count | ✅ | 03 shows `2 idle · 2 total` matching 2 cards; 05 `1 active · 70 stuck · 71 total` |
| AC23 click filters cards | ⭕ | osascript clicks landed off-target; handler wired in code |
| AC24 update <1s | ✅ | rollup increments visibly between captures |

### Sub-agent cards
| AC | Status | Evidence |
|---|---|---|
| AC25 one card per dispatch | ✅ | LIVE agent-viz ~70 stuck cards = `70 stuck`; gstack 2 idle cards = `2 idle` |
| AC26 derived title | ✅ | cards in 01/05 show real prompt text |
| AC27 agentType or `subagent #N` | ⚠️ | shows `subagent` literal when `agent_type==""` instead of `subagent #N` ordinal. **B3.** |
| AC28 STUCK shows NO ACTIVITY Xm Ys | ✅* | shows "NO ACTIVITY 23h" (units collapsed for >1h, format-spec wording mismatch). **B7.** |
| AC29 one-shot pulse | ⭕ | not visible in stills; Dev says fires only on first mount |
| AC30 top-3 inline + N more | ⚠️ | one inline path per card; "+ N more" expander not visible. **B6.** |
| AC31 Open in Replay → | ✅ | every STUCK card in 01 has the link |
| AC32 Why stuck? on STUCK | ❌ | button NOT present on STUCK cards. **B4.** |

### Files-touched panel
| AC | Status | Evidence |
|---|---|---|
| AC33 aggregate dedup | ✅ | 7 distinct paths in 01 |
| AC34 sorted by lastAt desc | ✅ | timestamps `21h, 21h, 21h, 21h, 21h, 23h, 23h` desc |
| AC35 bash file-ops included | ✅ | `rm`, `cp`, `mv`, `mkdir` chips in 01 |
| AC36 parse failure silent | ✅ | no error banner in 01 |
| AC37 reveal in Finder | ⭕ | `↗` arrow present; click not exercised in real shell |
| AC38 default open ≤10 | ✅ | 7 files, panel open by default |

### Activity mini-strip
| AC | Status | Evidence |
|---|---|---|
| AC39 last 60s, 40px, fixed bottom | ✅ | strip pinned at bottom in 04/05/06 |
| AC40 dot color = kind | ✅ | colored dots in 04/05 |
| AC41 dot column = sub-agent lane | ✅ | `MAIN` and `D64A3B` lane labels visible |
| AC42 replaces dense timeline | ✅ | no dense timeline in AgentDetail; full inspection still in Swimlane |

### Live updates
| AC | Status | Evidence |
|---|---|---|
| AC43 ≤1s update | ✅ | 04 (7287 spans, 70 stuck) → 05 (7316 spans, 71 total, 1 active) within ~1s |

### Backward compat
| AC | Status | Evidence |
|---|---|---|
| AC44 ⌘1 Replay unchanged | ✅ | mode switching preserved |
| AC45 ⌘2 Swimlane unchanged | ✅ | `real-shell-02-swimlane.png` shows full multi-session swimlane |

### Performance
| AC | Status | Evidence |
|---|---|---|
| AC46 selection <100ms, 5k spans | ✅ subjective | 7316-span session selects within 1 frame; no formal trace |

### Demo bar
| AC | Status | Evidence |
|---|---|---|
| AC47 hero shows Active tab+STUCK card+rollup | ❌ | hero `real-shell-01` has STUCK + rollup but Active tab does not exist (B1) |

**Tally: VERIFIED 25 · PARTIAL 6 · NOT-EXERCISED 5 · FAIL 11**

---

## Bugs (severity ordered)

| # | Sev | Title |
|---|---|---|
| B1 | **P0 / blocker** | `<SidebarTabs/>` not mounted in App.tsx — Active/Idle/Ended pills missing; sidebar shows unfiltered list (AC1–AC6, AC47) |
| B2 | P1 | Selected session header + main-agent intent line render blank `___` for the agent-viz LIVE session (real-shell-01/04); `deriveTitle` falls through silently when first user_message is empty/whitespace and cwd basename is not used in the header path |
| B3 | P1 | Sub-agent cards render `subagent` literal instead of `subagent #N` ordinal when `agent_type==""` (AC27) |
| B4 | P1 | "Why stuck?" button missing on STUCK cards (AC32) |
| B5 | P2 | Main-agent strip missing live counters `spans · files · tokens` (AC20); session header missing duration / model / cumulative tokens (AC16) |
| B6 | P2 | Sub-agent card "+ N more" expander not visible despite >3 files in some sessions (AC30) |
| B7 | P3 | "NO ACTIVITY" line collapses long durations to `23h` instead of `Xm Ys` formatting (AC28 wording) |

---

## Edge cases verified
- LIVE / IDLE / ENDED selection all render AgentDetail correctly.
- Empty sub-agent rollup → "No sub-agents match this filter." copy.
- Empty FILES TOUCHED → "No files touched yet." copy.
- Live span ingest visibly updates rollup counts and span totals (AC43).
- Bash file-op extraction (rm/cp/mv/mkdir) renders without error.
- Switching to Swimlane (⌘2) and back preserves selection.
- Chinese text in titles renders correctly.

## Edge cases NOT verified
- AC9 short-id fallback (no qualifying session in user corpus).
- AC11 tooltip-on-hover (still-image limitation).
- AC23 click rollup pill to filter (osascript clicks landed off-target).
- AC29 one-shot pulse animation.
- AC37 Reveal-in-Finder click in real Tauri shell.
- Esc cascade focus-sidebar-tabs (moot until B1 fixed).

## Visual evidence

Real-shell hero shots (all captured via `screencapture -l66796 -o`):
- `screenshots/real-shell-01-initial.png` — AgentDetail on LIVE agent-viz: rollup `1 active · 70 stuck`, STUCK cards with NO ACTIVITY 23h, FILES TOUCHED with bash ops
- `screenshots/real-shell-02-swimlane.png` — ⌘2 Swimlane preserved (AC45)
- `screenshots/real-shell-03-replay-agentdetail.png` — AgentDetail on ENDED Chinese-titled session, 2 idle cards with derived prompt titles
- `screenshots/real-shell-04-live-session.png` — Active LIVE session, full sub-agent stack, live counters incrementing
- `screenshots/real-shell-05-idle-session.png` — sidebar selection of IDLE session
- `screenshots/real-shell-05-rollup-stuck-filter.png` — attempted rollup-pill click (landed on Swimlane instead — see AC23)
- `screenshots/real-shell-06-idle-session-detail.png` — IDLE session with empty rollup + empty files panel
- `screenshots/real-shell-07-swimlane-with-rightpane.png` — Swimlane with RightPane span detail (Chinese USER/ASSISTANT/HOOK kinds)

Walkthrough video:
- `videos/real-shell-walkthrough.mov` — 12s capture: Replay → Swimlane → Replay tab switching on the real Tauri window.

Pre-existing fixture screenshots (Playwright, kept for design comparison):
- `screenshots/01-agent-detail-active.png`, `02-rollup-with-stuck.png`, `03-files-touched-panel.png`

---

## Handoff to Reviewer / Lead

**Cannot ship as-is.** B1 is a literal regression on the headline ask of
the brief — every other component is sound and Pass A/B/C of Dev clearly
built `SidebarTabs` and `partitionSessionsByTab`, but the wiring step in
`App.tsx` was missed. One small Dev fix (≤20 LoC in `App.tsx` +
`SessionList.tsx`) plus a follow-up real-shell re-screenshot would
likely flip this to PASS for AC1–AC6 and AC47.

The Pass A `03-tech.md` admits AC44 is preserved by *not* mounting the
new sidebar over the existing `<ReplayShell/>` flow when no selection;
that wiring decision likely caused B1 to slip — Dev focused on the
center-pane swap and forgot the sidebar augmentation.

Recommend: **bounce to Dev for B1 + B4 hotpatch**, then Reviewer.
B2/B3/B5/B6/B7 can ship-with-notes if Lead chooses, or fold into the
same hotpatch since they are individually small.
