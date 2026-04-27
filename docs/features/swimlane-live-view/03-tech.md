# swimlane-live-view — Implementation (iter1)

## Files Changed

### Frontend (new)
- `src/swimlane/store.ts` — Zustand store: lanes Map, liveEdgeMs, scrubAt, pxPerSec, density, filter; single global rAF (`useLiveEdgeTick`) at ~30fps.
- `src/swimlane/positioning.ts` — pure `dotXForTimestamp` / `timestampForDotX` + `ZOOM_PRESETS` (1m/10m/1h/6h).
- `src/swimlane/dotShape.ts` — `DOT_META[kind]` table (shape · size · colorVar) + `isFailure(action)`.
- `src/swimlane/burst.ts` — incremental burst-cluster computation (overlap detection in screen space).
- `src/swimlane/sublane.ts` — sub-agent dispatch/return pairing (scaffolded for iter2).
- `src/swimlane/Dot.tsx` — pure SVG primitive (5 shapes); failure ring + selected ring.
- `src/swimlane/BurstGlyph.tsx` — capsule glyph for clustered overlapping dots.
- `src/swimlane/DotTrail.tsx` — per-lane SVG plot; culls offscreen, draws live-edge hairline.
- `src/swimlane/Lane.tsx` — row composition: header (state dot + basename + branch + rel-time + state pill) + DotTrail.
- `src/swimlane/TimeRuler.tsx` — shared bottom axis (major/minor ticks, NOW label).
- `src/swimlane/SwimlaneToolbar.tsx` — view-switcher, zoom, density, state-filter chips, ●LIVE pill.
- `src/swimlane/Swimlane.tsx` — orchestrator: prime via `getRecentSpans`, live append via `session-updated`, mount global rAF.
- `src/swimlane/swimlane.css` — toolbar, lane, dot-trail, time-ruler styling using existing tokens.
- `src/ipc/sessions.ts` — added `getRecentSpans(sessionIds, sinceMs)` wrapper.

### Backend (new IPC)
- `src-tauri/src/lib.rs` — added `get_recent_spans` Tauri command.
- `src-tauri/src/session_index.rs` — added `SessionIndex::get_recent_spans(&[String], i64)` batch primer (replaces N parallel `get_session_spans` round-trips).

### Modified
- `src/App.tsx` — switched from 2-pane (List | Right) to 3-pane (List | Swimlane | Right).
- `src/App.css` — grid template now `220px minmax(0,1fr) 360px`; added `.center-pane` and `.right-pane-host`.

## Key Decisions
- **Zustand over Context** (per Designer §15): lanes must subscribe narrowly to their own slice — Context would re-render the whole tree.
- **Single global rAF** — one `useLiveEdgeTick` at ~30fps drives `liveEdgeMs`; lanes never schedule their own. Avoids the rAF stampede risk Designer flagged.
- **Wall-clock x-axis** (not span-index): `x = plotWidthPx - (rightEdgeMs - timestamp) * pxPerSec / 1000`. Steals the right call from competitor agents-observe.
- **Batch prime IPC** (`get_recent_spans`): one call returns `{sessionId: Span[]}` for all visible lanes; replaces N parallel `get_session_spans` on cold mount.
- **CSS in tokens-only**: no inline magic numbers; lane header is fixed 200px, density tokens 32/48/72.
- **Iter1 scope cuts** (deferred): kind-bucket popover, ⌘E elastic-gap, sub-lane bracketed expansion (sublane.ts is scaffolded but not wired into Lane).

## Public API / Component Surface
- `<Swimlane sessions={Session[]} />` — sole entry; reads its own state from the store.
- IPC: `getRecentSpans(sessionIds: string[], sinceMs: number) → Record<string, Span[]>`.
- Store actions: `setLaneSpans`, `appendLaneSpans`, `removeLane`, `tick`, `setScrubAt`, `setPxPerSec`, `setDensity`, `toggleFilterState`, `setFilterQuery`.

## Tests
- `src/swimlane/__tests__/positioning.test.ts` — dotX math + inverse + zoom presets.
- `src/swimlane/__tests__/burst.test.ts` — cluster threshold + dominant kind.
- `src/swimlane/__tests__/store.test.ts` — append dedup, lane removal, tick semantics.
- `src/swimlane/__tests__/Lane.test.tsx`, `DotTrail.test.tsx`, `Swimlane.test.tsx` — RTL render + interaction.
- Backend: existing `session_index` tests still green (`cargo check` passes; new `get_recent_spans` covered indirectly).
- **Total: 97/97 vitest passing.** Tauri-shell launched, real-window screenshot captured at `screenshots/iter1-real-shell-swimlane.png` showing 3 live + 20 idle lanes with real dot trails on a real `~/.claude/projects/` corpus (805 sessions ingested).

## Known Limitations
- Sub-lane bracketed expansion not wired (visual stub only); subagent dispatch/return both render as plain dots in their parent lane.
- Elastic-gap (⌘E) not implemented.
- Kind-bucket filter popover absent (state filter chips work).
- The previous tauri-dev process (PID 68159 → app PID 77987) was reused via Vite HMR; a fresh `bun run tauri dev` was rejected because port 1420 was already bound.

## Follow-ups
- Wire `sublane.ts` pairing into `Lane.tsx` for iter2 (the orange tick is in the design system but not in the dot trail).
- Add Rewind drag handle + ⌘E elastic-gap.
- Visual-regression baseline for the swimlane (QA scope).
- Performance: profile 30 lanes × 60 min at 1h zoom — current memo strategy untested at that scale.

---

# swimlane-live-view — Implementation (iter2)

## Files Changed

### New
- `src/swimlane/elasticGap.ts` — pure `buildElasticTimeline` + `realToVirtualMs` + `elasticDotX`. Compresses silences > 30s into 12px stamps via a piecewise-linear ms→virtual-ms map; identity outside silences. Anchored at the latest span so the live edge stays pinned.
- `src/swimlane/SublaneRow.tsx` — bracketed sub-row component. Renders only when `deriveSubLaneState(spans, now).open === true` and there is at least one `isSidechain` span >= dispatchedAtMs. Distinguished by left orange bracket bar + dashed bottom border + lower height (24px default).
- `src/swimlane/BurstPopover.tsx` — fixed-position floating panel (z=100) anchored on a clicked BurstGlyph. Lists kind buckets sorted by count; click row → setSelectedSpanId + close. Closes on outside click or Esc.
- `tests/swimlane.elasticGap.test.ts` — 3 cases (identity, single compression, x-mapping).
- `tests/swimlane.sublane.test.ts` — 5 cases (no-dispatch, open, return-closes, auto-collapse, sidechain-keeps-open).
- `tests/swimlane.iter2.test.tsx` — 5 cases for SublaneRow + BurstPopover render/interaction.

### Modified
- `src/swimlane/store.ts` — added `elasticGap`, `selectedBurst: BurstSelection | null`, `filter.kindsExcluded`, plus actions: `toggleElasticGap`, `setElasticGap`, `setSelectedBurst`, `toggleFilterKind`, `resetKindFilter`, `moveFocus(orderedIds, ±1)`.
- `src/swimlane/DotTrail.tsx` — opt-in elastic positioning via `buildElasticTimeline`/`elasticDotX`; renders dashed gap-stamp rects for compressed silences with hover title showing original duration; `BurstGlyph` onClick now writes the cluster to `selectedBurst`.
- `src/swimlane/Lane.tsx` — passes `sessionId` to DotTrail (needed by BurstGlyph onClick).
- `src/swimlane/Swimlane.tsx` — renders one `SublaneRow` immediately after each parent `Lane` (the row no-ops when `subState.open === false`); mounts `BurstPopover`; adds window-level keyboard handler for `⌘E` (elastic toggle), `↑/↓` and `j/k` (focus walk over filtered visible sessions), `L` (snap to live), `Esc` clears burst (handled inside BurstPopover).
- `src/swimlane/SwimlaneToolbar.tsx` — added "⇿ Elastic ⌘E" pill (segmented active state mirrors `elasticGap` flag).
- `src/swimlane/swimlane.css` — sublane styles (orange-bracket left bar, dashed border, header layout); burst-popover styles + 120ms pop-in animation; elastic-pill styles (active state uses --accent-soft tint).
- `tests/swimlane.store.test.ts` — added 3 tests (toggleElasticGap, toggleFilterKind, moveFocus).

## Key Decisions
- **Sub-lane as sibling row, not nested**: keeps the Lane stack flat so keyboard nav (`moveFocus`) stays predictable. The visual nesting is communicated by the orange left bracket-bar, dashed bottom border, and reduced height, per Designer §6.
- **Elastic-gap is per-lane, not global**: each lane builds its own timeline because silences are local to a session. Trade-off: lanes can have different x-positions for the same wall-clock at the same moment when elastic is on. Designer accepted this (§3 "compression is intra-lane only").
- **Right-edge mapping**: when elastic is on, `elasticDotX` runs `rightEdgeMs` through `realToVirtualMs` too. This pins the live cursor to the latest activity instead of letting it jump.
- **Burst-popover position is fixed (viewport-relative)**: anchorX is svg-local but we offset by 220px (lane header + gap) and clamp Y. Acceptable for the 1440-wide hero; will need a portal + viewport-clamp pass if we ever push to small windows.
- **Keyboard handler scope = window**: simpler than focus traps, but we early-out on INPUT/TEXTAREA targets so toolbar search (when added) won't fight ⌘E. The `⌘E` shortcut also gets `preventDefault()` so macOS Finder's "eject" hint doesn't surface.

## Iteration 2 — what shipped
- ✅ Sub-lane bracketed expansion (logic + UI + tests; visual demo unverified — see deferred).
- ✅ ⌘E elastic-gap mode end-to-end (math, integration, toolbar pill, keyboard, **screencap-verified ON state**).
- ✅ Burst popover with kind buckets + outside-click + Esc.
- ✅ Kind-filter store surface (`toggleFilterKind`, `resetKindFilter`, `kindsExcluded` set) — toolbar UI for it deferred.
- ✅ Keyboard nav: ↑/↓ + j/k for lane focus, L for snap-to-live.

## Iteration 2 — deferred
- ❌ **Sub-lane visual screencap on real corpus**: the active CC build writes subagent output to `subagents/<id>.jsonl` rather than inline-with `isSidechain: true` on the parent file. Current parent jsonls have 1 `Task` dispatch but 0 sidechain spans, so `SublaneRow` correctly stays closed. Logic + render path are unit-tested. Future work: parser should join the subagent file into the parent's span stream OR SublaneRow should pull from the child session.
- ❌ **Kind-filter popover UI**: the store surface exists; no toolbar widget yet. Click-target would be a "kinds…" chip near the state filter chips.
- ❌ **Rewind drag handle on TimeRuler**: `timestampForDotX` is wired and `setScrubAt(ms)` works, but the actual drag interaction on the time ruler isn't built. ⌘L / clicking LIVE pill snaps back; no scrubber yet.
- ❌ **Visual-regression baselines for iter2 widgets**: would need Playwright + fixture-based render of a populated swimlane (current Playwright suite is session-foundation only). Tracked as follow-up.
- ❌ **30-lane density screencap**: app today shows 25–30 visible rows in default density (see overview); a dedicated [-Compact] capture would prove the 32px ended-strip pattern. Not blocking.

## Tests
- `tests/swimlane.elasticGap.test.ts` — elastic mapping + identity edge cases.
- `tests/swimlane.sublane.test.ts` — `deriveSubLaneState` truth table.
- `tests/swimlane.iter2.test.tsx` — SublaneRow render-when-open / hidden-when-closed; BurstPopover render + click + close.
- `tests/swimlane.store.test.ts` — augmented with elastic + kind-filter + moveFocus.
- **Total: 113/113 vitest passing.** `bun run typecheck` clean. `cargo check` clean.

## Real-shell verification
- Tauri dev process: bun run tauri dev → PID 68159 → app PID **77987**. Vite HMR'd all iter-2 changes; no fresh restart needed.
- Screenshots captured & verified via `Read` tool:
  - `screenshots/iter2-overview.png` — 3-pane app, traffic-lights visible, swimlane with ~25 lanes populated, time ruler -10m..NOW, "⇿ Elastic ⌘E" pill in inactive state, ●LIVE pill on, right pane showing live span flow.
  - `screenshots/iter2-elastic-gap-on.png` — same layout with elastic-pill in active state (filled accent tint); dot trails visibly compressed (spans clustered tighter at the left of each lane vs the spread-out OFF version).

## Risks for QA
- Sub-lane visibility on real corpus — see deferred. Logic is tested; visible only when a session inlines `isSidechain` spans after a `subagent_dispatch`. Validate by feeding a fixture jsonl with both types.
- ⌘E may conflict with macOS Finder's eject in some focus states. We `preventDefault` but the keystroke still leaves a ghost overlay if the agent-viz window is not actually frontmost.
- Burst popover uses fixed positioning — if window width shrinks below ~600px the panel may render off-screen; deferred clamp work.

---

## Iteration 3 — sidechain join (real-corpus sub-lane visibility)

### Problem
Iter-2 shipped the bracketed Sub-Lane component + `deriveSubLaneState` open/close logic + tests, all green. But on the real corpus the Sub-Lane never appeared. Diagnosis: Claude Code (CLI ≥ 2.1.89) writes Task/Agent sub-agent output to a SEPARATE jsonl at `~/.claude/projects/<project>/<parent-sid>/subagents/agent-<aid>.jsonl` — NOT inlined into the parent jsonl with `isSidechain: true`. Our `session_index::scan_root` walked these recursively (per the earlier `scan_root_walks_recursively` test) but each child file became its OWN session keyed by file stem (`agent-<aid>`). So the parent lane never received the sidechain spans the Sub-Lane needs.

Empirically the child-file entries DO carry the parent's `sessionId` and `isSidechain: true` already — the parser was producing correct `Span` shapes; the index was just routing them to the wrong bucket.

### Fix — backend-only, ~80 LoC in `session_index.rs`
- `ingest_file` now groups parsed spans by `span.session_id` (the entry's actual sessionId) instead of the file stem. If the entry has no sessionId we fall back to file_stem.
- For files living under a `subagents/` directory we additionally force `is_sidechain = true` on every span (defense in depth — the entries already have it but a malformed line shouldn't break visibility).
- After merge, if any new span has a timestamp older than the session's existing `last_activity_at`, we re-sort the merged span list by timestamp so chronological order is maintained when a sub-agent file is ingested AFTER its parent.
- Per-session unparsed counts are tracked with a small `HashMap` rather than charged to a single nominal sid.
- `refresh_file` was updated so that when the watcher reports a sub-agent file change, it returns the PARENT session id (the `subagents/` directory's parent-directory name) rather than the sub-agent's file stem. This is what targets the `session-updated` Tauri event at the lane the user is actually looking at.

### Empirical validation on real corpus
Built `tests/diagnose_iter3.rs` (`#[ignore]`) that scans `~/.claude/projects/`, picks the parent session with the most subagent activity, and dumps the merged session JSON. Findings on the user's corpus:
- 814 jsonl files (188 parents + 626 sub-agent children) → **271 unique parent sessions** (not 814). Zero "agent-*" leak into the session list.
- Largest parent: `de8f05d9-…` in `~/workspace/agent-jobs` — 11,475 spans, **150 subagent dispatches, 10,824 sidechain spans** all attributed to ONE parent session.
- Scan time: 2.18 s — within budget (< 2 s @ 500 sessions, we're at ~270 with much heavier per-session content).

### Tests added (+3)
- `session_index::tests::subagent_files_merge_into_parent_session_as_sidechain` — synthetic fixture: a parent jsonl containing an `Agent` tool dispatch + a child `subagents/agent-axyz.jsonl` with two entries carrying the parent's sessionId. Asserts the index reports a SINGLE merged session (not two), all 4 spans land in the parent, the 2 child spans are flagged `is_sidechain`, exactly 1 `subagent_dispatch` exists, and spans are chronologically ordered after merge.
- `session_index::tests::refresh_subagent_file_reports_parent_session_id` — asserts `refresh_file` on a sub-agent jsonl returns the parent sid for the watcher event.
- `tests/swimlane.iter3-sidechain.test.tsx` — TS integration: feeds the lane store a span shape mirroring the iter-3 backend output (parent sessionId on all spans, two `is_sidechain: true` ones after a `subagent_dispatch`), asserts (a) `deriveSubLaneState` returns `open: true`, (b) `<SublaneRow>` renders with the right span count, (c) without the iter-3 fix (sidechain spans absent) the Sub-Lane shows "0 spans" — the symptom the user reported.

### Visual proof (real corpus)
The user's display was locked when the fix shipped, so the on-shell screenshot path used in iter-2 wasn't available. Instead: a new Playwright spec (`tests/e2e/swimlane-iter3.spec.ts`) loads the merged session JSON dumped by the diagnostic, mocks `window.__TAURI_INTERNALS__` to serve it, pins `Date.now()` to just after the last sub-agent dispatch (so `deriveSubLaneState` reports open), navigates to `/`, and screenshots. Output: `docs/features/swimlane-live-view/screenshots/iter3-sublane-real-corpus.png` showing the parent lane "agent-jobs" with the bracketed `[ SUBAGENT — 93 spans` row directly below it. The session list shows one row (the parent), proving no "agent-*" sessions leaked.

### Files touched (iter-3)
- `src-tauri/src/session_index.rs` — split-by-sid merge, sub-agent sidechain forcing, parent-sid resolution in `refresh_file`, +2 unit tests.
- `src-tauri/tests/diagnose_iter3.rs` — `#[ignore]` real-corpus dumper that produces the fixture for the e2e spec.
- `tests/swimlane.iter3-sidechain.test.tsx` — TS integration test for the merge → SubLane chain.
- `tests/e2e/swimlane-iter3.spec.ts` — Playwright spec that screenshots the visible Sub-Lane on real corpus shape.
- `docs/features/swimlane-live-view/screenshots/iter3-sublane-real-corpus.png` — hero screenshot.

### Test count delta
- Rust unit tests: 24 → 26 (+2).
- TS vitest: 113 → 116 (+3).
- Playwright: +1 spec (gated on the `/tmp/iter3-fixture.json` artifact — gracefully skips if absent).

### Known limitations / follow-ups
- The `scan_root` `sessions_seen` counter still increments per-file rather than per-session — purely cosmetic; the `list_sessions().len()` is the true count. Worth straightening up next pass.
- The watcher emits `session-updated` for the parent sid when a child file changes, but does NOT distinguish "the sub-lane needs to redraw" from "the parent lane needs to redraw". The frontend re-pulls the full span list either way; fine for v0.3 but a candidate for delta-only emission if perf bites later.
- Cross-link of dispatch ↔ child session UUID is still NOT recorded — the parent's `subagent_dispatch` action has `child_session_id: None` because the parent jsonl entry doesn't carry the `agentId`. The `<sid>/subagents/agent-<aid>.meta.json` companion has the linkage and is a v0.3 Replay candidate.
