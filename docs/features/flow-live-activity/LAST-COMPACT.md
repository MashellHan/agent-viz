# Pre-compact snapshot — flow-live-activity

_Captured: 

This file was written by the PreCompact hook just before Lead's context
was compacted. The post-compact Lead session should read this first to
understand what was in flight.

## PIPELINE-STATE.json (snapshot)

```json
{
  "$schema_note": "Pipeline state for one feature. Lead writes after every phase transition. Source of truth — survives Lead context compaction.",
  "slug": "flow-live-activity",
  "brief": "其实第一个tab flow想体现的一个点是当前session agent正在做什么 subagent, tool, file, 甚至包含token等的状态可视化 包括subagent的model context等信息 都展示出来. 不需要加载全部的log. 可以加一个新的页面就叫replay, 可以加载全部内容. flow应该是一个非常整体的 看到main agent是怎么干活的 在干什么, 启动了哪些subagent, 做什么事情等等. 而且是正在做什么 不是整个replay. 和前面perf-monitoring feature可以结合.",
  "started_at": "2026-04-28T16:30:00Z",
  "status": "in_progress",
  "current_phase": "qa",
  "phases": {
    "pm": {
      "status": "done",
      "doc": "00-spec.md",
      "summary": "33 ACs split across 8 sections; Flow becomes live agent-ops cockpit (tile-per-agent w/ token meter, model name, ctx-window % bar, files-touched ticker, LIVE/Pause); Replay tab inherits today's Flow content. Hard caps: ≤256KB cold-read on ≥50MB jsonl, ≤500 materialized spans, live window=max(200 spans, 60s). 7 competitors, 11 open Qs.",
      "started_at": "2026-04-28T16:30:00Z",
      "completed_at": "2026-04-28T16:45:00Z",
      "iteration": 1
    },
    "designer": {
      "status": "done",
      "started_at": "2026-04-28T16:45:00Z",
      "doc": "02-design.md",
      "summary": "Live cockpit: main-agent full-width strip + subagent swimlane row beneath; bottom files ticker (drag-resize 120-40vh, default 220px); LIVE pill triple-channels color+shape glyph(▣/■/●)+motion; tool-call state via ◐/✓/✕/◌ glyphs not green/red; 30s exited-tile grace+collapse; ⌘⇧E freeze; PerfHud reservation 104×56 unconditional. 19 new tokens, 10 new components, 3 NodeBody extensions. 8 RISK callouts for Dev (rAF tickers, memoization, threshold ticks, etc.).",
      "completed_at": "2026-04-28T18:45:00Z",
      "iteration": 1
    },
    "dev": {
      "status": "done",
      "doc": "03-tech.md",
      "summary": "iter-1 (resumed across 3 dispatches due to timeouts): src/flow/{LiveFlowShell,LiveHeaderBar,LiveAgentTile,ContextBar,LiveFilesTicker,store}.tsx + live.css; ⌘1→Flow / ⌘2→Replay / ⌘3→Overview; LiveFlowShell wired App.tsx:378; perf bench updated for new keymap; 501/501 vitest green; typecheck green; cargo check green. 23 ACs verified in code/test, 10 explicitly DEFERRED to QA real-shell verify (visual, byte-bound, perf-real-time).",
      "files_touched": ["src/flow/LiveFlowShell.tsx", "src/flow/LiveHeaderBar.tsx", "src/flow/LiveAgentTile.tsx", "src/flow/ContextBar.tsx", "src/flow/LiveFilesTicker.tsx", "src/flow/store.ts", "src/flow/live.css", "src/App.tsx", "tests/perf/mode-switch.bench.ts", "perf-budgets.json"],
      "started_at": "2026-04-28T18:45:00Z",
      "completed_at": "2026-04-28T20:50:00Z",
      "iteration": 1
    },
    "qa": {
      "status": "in_progress",
      "started_at": "2026-04-28T20:50:00Z",
      "doc": "04-qa-report.md",
      "summary": "",
      "tests_passing": 0,
      "tests_failing": 0,
      "screenshots": 0,
      "videos": 0,
      "started_at": null,
      "completed_at": null,
      "iteration": 1
    },
    "reviewer": {
      "status": "pending",
      "doc": "05-review.md",
      "verdict": null,
      "summary": "",
      "started_at": null,
      "completed_at": null,
      "iteration": 1
    }
  },
  "lead_decisions": [
    {
      "at": "2026-04-28T16:30:00Z",
      "decision": "Hard split: Flow tab becomes LIVE current-activity dashboard (no full-history load); new Replay tab carries full-history rendering with acceptable load latency.",
      "scope": "architecture",
      "reasoning": "User explicit: 'flow应该是一个非常整体的 看到main agent是怎么干活的 在干什么...而且是正在做什么 不是整个replay'. Decouples interactive perf budget (Flow must be cheap) from completeness budget (Replay can be heavy)."
    },
    {
      "at": "2026-04-28T16:30:00Z",
      "decision": "Combine with shipped perf-monitoring: Flow live view surfaces token usage + per-subagent model/context state using the same data substrate the perf HUD measures.",
      "scope": "scope",
      "reasoning": "User explicit: '和前面一个feature可以结合'. Avoids parallel observability infrastructures."
    },
    {
      "at": "2026-04-28T16:30:00Z",
      "decision": "Reuse existing live-tail watcher (src-tauri/src/watcher.rs) and unified <Inspector>; Flow live view is a new render layer on top of the streaming event source, not a new IPC surface unless Dev proves necessity.",
      "scope": "architecture",
      "reasoning": "Watcher + Inspector + Selection atom were just shipped (flow-layout-redesign). Reuse maximizes consistency."
    }
  ],
  "open_questions": [],
  "history": [
    {
      "agent": "unknown",
      "at": "2026-04-28T15:47:57Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-04-28T18:42:52Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-04-28T18:53:38Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-04-28T20:22:45Z",
      "handoff_logged": true
    },
    {
      "agent": "unknown",
      "at": "2026-04-28T20:29:09Z",
      "handoff_logged": true
    }
  ],
  "ship": {
    "commit_sha": null,
    "obsidian_digest": null,
    "milestone_entry": null
  }
}
```

## HANDOFFS.md (last 60 lines)

```markdown

---

## unknown @ 2026-04-28T15:47:57Z

(empty — subagent returned no text)

---

## unknown @ 2026-04-28T18:42:52Z

(empty — subagent returned no text)

---

## unknown @ 2026-04-28T18:53:38Z

(empty — subagent returned no text)

---

## unknown @ 2026-04-28T20:22:45Z

(empty — subagent returned no text)

---

## unknown @ 2026-04-28T20:29:09Z

(empty — subagent returned no text)
```

## OPEN-QUESTIONS.md

(none)

## Resume protocol

1. Read `PIPELINE-STATE.json` for exact `current_phase`.
2. Read this file's HANDOFFS tail for the last subagent's verdict.
3. Read the current-phase doc (e.g. `03-tech.md` if Dev just finished).
4. Read `LEAD-SCRATCHPAD.md` for any pre-compact notes the previous Lead left.
5. Resume from `current_phase` — do NOT re-run completed phases.
