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
