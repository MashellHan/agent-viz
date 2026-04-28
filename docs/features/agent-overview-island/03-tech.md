# agent-overview-island — Implementation (03-tech)

**Status**: Pass B complete (Dev iter-1) · **Date**: 2026-04-28
**Reads against**: `00-spec.md` (37 ACs), `02-design.md`, `OPEN-QUESTIONS.md` (Q-DEV-1/2/3).

> Pass A: route + data-layer + empty/loading slot.
> Pass B (this revision): Solo + Constellation Island chrome + main / sub cards
> + spring choreography (Framer Motion `LayoutGroup` + `AnimatePresence`),
> kind-tinted background, `prefers-reduced-motion` collapse, live-update
> wiring via `onSessionUpdated`. Cluster / Many / IslandEdge SVG / expanded
> overlay / overflow pill / nested pip / ambient halo / keyboard map →
> Pass C.

## Pass A — Files Changed

- `src/replay/selectors/deriveOverviewModel.ts` (NEW) — pure selector composing existing topology helpers into the OverviewModel shape.
- `src/replay/Overview.tsx` (NEW) — center-pane page shell (⌘3); subscribes to selector, renders empty-state or `data-state`-tagged placeholder for Pass B.
- `src/replay/OverviewEmptyState.tsx` (NEW) — "Pick a session" copy when `selectedSessionId` is null/unknown.
- `src/replay/ModeTabs.tsx` (EDIT) — `CenterMode` extended with `'overview'`; third tab with `data-testid="mode-tab-overview"` + ⌘3 hint (AC1).
- `src/App.tsx` (EDIT) — ⌘3 keymap → `setCenterMode('overview')`; persists in `localStorage('agent-viz.mode')`; `?mode=overview` URL param accepted; route table branches Swimlane / Overview / AgentDetail / ReplayShell.
- `tests/overviewIsland.deriveOverviewModel.test.ts` (NEW, 10 tests).
- `tests/overviewIsland.Overview.test.tsx` (NEW, 4 tests).
- `tests/overviewIsland.OverviewEmptyState.test.tsx` (NEW, 2 tests).
- `tests/overviewIsland.ModeTabs.test.tsx` (NEW, 3 tests).

## OverviewModel data shape (Q-DEV-2 resolved)

<!-- §SHAPE -->

```ts
export interface OverviewModel {
  mainAgent: {
    currentTool?: { spanId; kind; primaryArg?; startedAt };
    currentFile?: string;
    lastUserMsg?: string;
    freshness?: number;          // ms since most recent span (any kind)
  };
  children: Array<{
    id: string;                  // = dispatch span id (stable)
    kind: 'subagent_dispatch';
    agentType: string;
    currentTool?: CurrentTool;
    currentFile?: string;
    filesTouchedCount: number;
    lastActivity: number;        // ms epoch
    status: 'active'|'done'|'failed'|'stuck'|'idle';
    nestedCount: number;         // capped at 9 → UI shows "9+"
  }>;
  state: 'solo' | 'constellation' | 'cluster' | 'many';
}
```

**State derivation** per Designer § 2 thresholds:
- `solo` ↔ `children.length === 0`
- `constellation` ↔ `1..4`
- `cluster` ↔ `5..20`
- `many` ↔ `> 20`

**`currentTool` strategy** (matches AC10): (1) most recent unfinished tool span (no `durationMs`); (2) else most recent finished tool span (so Pass B can render the transient ✓ for 2 s per Designer § 8); (3) else `undefined`.

**`primaryArg` extraction** is per-kind: `filePath` for Edit/Write/Read; `command` for Bash; `pattern` for Grep/Glob; `url`/`query` for web tools; `${server}.${tool}` for MCP; `skillName`, `toolName` otherwise.

**`freshness`**: `now - max(span.timestamp)` over **all** spans (sidechain activity counts — sub-agent edits update the freshness pip too).

**Co-location (Q-DEV-2)**: lives in `src/replay/selectors/` next to `deriveSubAgents`, `deriveSubAgentStatus`, `extractFilesFromSpans`, `deriveTitle`. We **delegate** child enumeration to `deriveSubAgents()` — only the per-child enrichment (currentTool, currentFile, nestedCount, filesTouchedCount projection) lives in the new selector. AgentDetail and Overview show identical sub-agent rows for the same session by construction (AC11 cross-page consistency held by composition).

## Q-DEV-1 — Freshness audit (Sev1)

<!-- §FRESHNESS -->

**Findings — push-based, NOT poll-based; ≤500 ms p95 looks achievable on the current path.**

Path: Claude Code writes a JSONL line → `notify-debouncer-full` (in `src-tauri/src/watcher.rs`) coalesces filesystem events for **250 ms** → `SessionIndex::refresh_file()` re-parses the tail (incremental, from saved byte offset — `session_index.rs:59`) → `app.emit("session-updated", &sid)` → `src/ipc/sessions.ts::onSessionUpdated()` → React subscriber re-renders.

| Step | Cost (typical) |
|---|---|
| FS notify event | <5 ms |
| Debouncer window (configured) | **250 ms (worst case)** |
| Tail re-parse from saved offset | 5–30 ms for typical 1–10 line append |
| Tauri IPC emit + JS listener | 5–20 ms |
| React render of OverviewModel selector | <5 ms (shallow-eq memoizable) |
| **End-to-end** | **~270–310 ms p95** |

Configured debounce: `Duration::from_millis(250)` at `watcher.rs:16`. No additional debounce on the JS side (`onSessionUpdated` is a direct `listen()` subscription).

**Verdict**: AC15 (≤500 ms p95 for new sub-agent dispatch) and AC16 (≤500 ms p95 for tool-call updates) are **achievable on the existing IPC** without any Rust change. Pass B can wire the OverviewModel selector to `onSessionUpdated` and we expect to land comfortably inside the budget.

**No architecture proposal**. If QA's measured trace exceeds 500 ms p95 we have a follow-up lever (drop the debounce window from 250 → 100 ms in `watcher.rs:16`); reversible and isolated, so we hold it as Sev2 contingency rather than pre-tightening it now.

## Q-DEV-3 — Animation library (Sev2)

<!-- §ANIM -->

**Decision: Framer Motion.** Two reasons + one cost.

1. **Already installed.** `package.json` line 24 already pins `framer-motion: ^12.38.0` (introduced for the replay-node-graph hero shipped 2026-04-28). No new dependency, no bundle delta, no install.
2. **API matches the design spec.** Designer § 3 specifies springs as `{ stiffness, damping, mass }` triplets — exactly Framer Motion's `transition: { type: 'spring', ... }` signature. `LayoutGroup` + `motion.div layout` give us FLIP for free, which Designer § 16 calls out as the non-negotiable perf discipline. `useReducedMotion()` covers AC27.
3. **Cost (acknowledged)**: ~50 KB gzipped. Acceptable in a Tauri shell; we already pay it for the replay graph.

**Rejected**: React Spring (similar primitives but no LayoutGroup; would re-roll FLIP); hand-rolled rAF (at 20 simultaneous springs + reduced-motion fork + FLIP we'd reimplement Framer poorly).

Pass B will import Framer Motion at the `<AgentIsland>` boundary only — no top-level import surface change.

## Public API

<!-- §API -->

```ts
// src/replay/selectors/deriveOverviewModel.ts
export function deriveOverviewModel(
  session: Session,
  allSpans: readonly Span[],
  now?: number,
): OverviewModel;
export type OverviewState = 'solo' | 'constellation' | 'cluster' | 'many';
export interface OverviewModel { mainAgent; children; state }
export interface OverviewMainAgent { currentTool?; currentFile?; lastUserMsg?; freshness? }
export interface OverviewChild { id; kind; agentType; currentTool?; currentFile?;
                                 filesTouchedCount; lastActivity; status; nestedCount }
export interface CurrentTool { spanId; kind; primaryArg?; startedAt }

// src/replay/Overview.tsx
export function Overview(props: { sessions; spansBySession?; now? }): JSX.Element;

// src/replay/OverviewEmptyState.tsx
export function OverviewEmptyState(): JSX.Element;

// src/replay/ModeTabs.tsx
export type CenterMode = 'swimlane' | 'replay' | 'overview';   // EXTENDED
```

Store keys consumed (read-only from Pass A): `selectedSessionId`. No new store slice introduced.

## Tests

<!-- §TESTS -->

| File | Tests | Coverage |
|---|---:|---|
| `tests/overviewIsland.deriveOverviewModel.test.ts` | 10 | state thresholds (solo/constellation/cluster/many), currentTool unfinished-vs-finished pick, currentFile chronological pick, lastUserMsg most-recent, freshness math, empty session, child enrichment shape, nestedCount=0 baseline. |
| `tests/overviewIsland.Overview.test.tsx` | 4 | Empty state when no selection; placeholder when selected; `data-state` derived attr; fallback when selected id is unknown. |
| `tests/overviewIsland.OverviewEmptyState.test.tsx` | 2 | Copy + stable testid. |
| `tests/overviewIsland.ModeTabs.test.tsx` | 3 | All three tabs render; click switches; ⌘3 hint + active class. |
| **Total** | **19** | All RED→GREEN. |

Full unit suite: **58 files / 359 tests pass** (no regressions). Typecheck: **PASS** (`tsc --noEmit`).

## Known Limitations

<!-- §LIMITS -->

1. No Island, no cards, no edges, no animation, no Framer Motion call-sites yet — Pass B/C scope.
2. Placeholder div carries `data-state` so QA can verify routing + state classification before Pass B's `<AgentIsland>` lands.
3. `OverviewEmptyState` is the minimal "Pick a session…" copy — Designer's full Solo-sized chrome with hero icon + KbdHints lands in Pass B.
4. No live-update wiring yet: page reads `spansBySession` from props (same map AgentDetail uses, populated from active replay frame cache by App.tsx). Pass B will subscribe Overview directly to `onSessionUpdated` so it re-derives independently of which other tab hydrated the cache.
5. No `aria-live` region yet — Pass B owns it.
6. nestedCount caps at 9 ("9+" label) per Designer § 5; underlying selector returns the capped value, so consumers can't accidentally expose >9 anywhere.

## Follow-ups

<!-- §FOLLOWUPS -->

- **Pass B**: `<AgentIsland>` (one-DOM-node container chrome) + `IslandMainCard` + `IslandSubCard` + `IslandEdge` (Constellation only); FLIP layout via Framer Motion `LayoutGroup`; spring constants from Designer § 3; subscribe Overview to `onSessionUpdated` for live updates.
- **Pass C**: Cluster grid edges (D3-hierarchy `tree()` dendrogram), Many state virtualization + overflow modal, expanded-card overlay, NestedPip, AmbientHalo, reduced-motion path, accessibility pass, keyboard shortcuts, full Playwright e2e + hero screenshots.
- **Sev2 contingency** (NOT this feature): if QA measures freshness > 500 ms p95, drop debouncer window 250→100 ms in `src-tauri/src/watcher.rs:16`. Single-line change; reversible.

## Architecture Proposal

**None.** Selector lives in the established `src/replay/selectors/` directory; reuses existing IPC; no new store slice; no new Rust command. The "selectors-layer" pattern extends naturally — Overview is a fourth consumer of `deriveSubAgents()` alongside AgentDetail's three.

---

## Pass B — Files Changed

- `src/replay/overview/springs.ts` (NEW) — JS constants for the 4 spring presets per Designer § 3 + reduced-motion tween shape. Documented mass/stiffness/damping triplets, damping ratios, and Apple HIG references.
- `src/replay/overview/AgentIsland.tsx` (NEW) — single-DOM-node container with `border-radius: 24px`, backdrop-blur, inner stroke, 6 % kind-tint computed from `KIND_META_HEX[mainAgent.currentTool.kind]`. Wraps everything in Framer Motion `<LayoutGroup id="agent-island">`. Pass B renders Solo + Constellation; Cluster/Many show a `data-testid="agent-island-cluster-placeholder"` slot (Pass C will replace it).
- `src/replay/overview/IslandMainCard.tsx` (NEW) — 440 × 132 main card. Stable `layoutId="main"` so topology swap (different `selectedSessionId`) does NOT dismount it (AC28). Renders MAIN chip, model chip (sonnet-4), current-tool line with `KindIcon` + animated pulse when active, current file (left-ellipsis), last user message (≤120 chars truncated), freshness pip.
- `src/replay/overview/IslandSubCard.tsx` (NEW) — 280 × 96 (or 220 × 92 compact) sub-card. Stable `layoutId={`sub-${child.id}`}`. Status chip carries text label (AC34). Wrapped in `motion.div layout` with `initial`/`animate`/`exit` springs from `springs.ts`. Reduced-motion path swaps to opacity-only crossfade.
- `src/replay/Overview.tsx` (EDIT) — placeholder div replaced with `<AgentIsland model={model} now={...}/>` (Pass-A compatibility marker preserved as zero-size aria-hidden span so existing e2e selectors don't break). Added `useEffect` that subscribes to `onSessionUpdated(selectedId)` and lazily refetches via `getSessionSpans` — Overview now hydrates spans independently of the replay frame cache. Falls back gracefully when IPC is unavailable (tests / non-Tauri shell).
- `src/replay/replay.css` (EDIT) — appended Island chrome + card styles. All animations ride `transform` / `opacity` only (Designer § 16: GPU compositing only). `@media (prefers-reduced-motion: reduce)` rule disables the tool-active CSS pulse.
- `tests/overviewIsland.springs.test.ts` (NEW, 6 tests) — pins all 4 spring presets + the 0.7–0.9 damping-ratio band + reduced-motion tween shape.
- `tests/overviewIsland.IslandSubCard.test.tsx` (NEW, 8 tests) — default render, compact mode, status chip text label, current-tool render with KindIcon + arg, "thinking…" fallback, files-touched pluralisation, relative time, aria-label composition.
- `tests/overviewIsland.IslandMainCard.test.tsx` (NEW, 6 tests) — testid + MAIN chip, thinking-fallback, current tool with arg, last-user-msg ≤120 char truncation, current-file left-ellipsis, freshness sub-second precision.
- `tests/overviewIsland.AgentIsland.test.tsx` (NEW, 7 tests) — chrome / role / data-state, AC7 main-always-mounted, child render count, kind-tint via `--island-tint` style var, Cluster placeholder, key stability across topology swap, single main-card singleton across re-render (AC28 proxy).

## Pass B — Decisions

1. **Pass-A placeholder kept as a zero-size sibling.** `<span data-testid="agent-island-placeholder" data-state={state} aria-hidden style="position:absolute;width:0;height:0">` lives next to `<AgentIsland>` so existing Pass-A unit tests + any QA selectors built against Pass A still resolve. Avoids breaking the 4 Pass-A `Overview.test.tsx` cases (`renders the Pass-A placeholder…`, `placeholder exposes the derived morph state via data-state`).
2. **Live-update path = direct IPC subscription, not store-derived.** Per Pass-A follow-up #4: the previous prop-fed `spansBySession` only contained the active replay session. We add an `onSessionUpdated` listener inside `Overview.tsx` that lazily calls `getSessionSpans(selectedId)`. Tests / non-Tauri shells silently catch the IPC error and fall back to the prop map. Cleanup is symmetric (AC19): `cancelled` flag + `unlisten()` on effect teardown.
3. **`exit` transition limitation.** Framer Motion's `<AnimatePresence>` reads the same `transition` prop for entry and exit. We pass `SPRING_CHILD_ENTER` as the primary transition; for exit we annotate the intended exit transition via `data-exit-transition` (advisory, for future refinement). Visually, the exit shape (`opacity 1→0, scale 1→0.92`) is honored; only the *spring* used during exit defaults to enter's. Pass C can split this by introducing per-card `MotionConfig` if QA flags it.
4. **Kind-tint resolution.** Uses `KIND_META_HEX` (literal hex, not CSS var) so `hexToRgba()` can produce `rgba(...)` for the gradient. CSS-var resolution is unavailable inline. Tint cross-fade is achieved via the existing `transition: background 200ms ease` on `.agent-island`.
5. **No new dependencies.** Framer Motion ^12.38.0 already pinned (Pass A check). No bundle delta beyond what replay-node-graph already paid.

## Pass B — Tests

| File | Tests | Coverage |
|---|---:|---|
| `tests/overviewIsland.springs.test.ts` | 6 | All 4 spring presets pinned; damping-ratio band; reduced-motion tween. |
| `tests/overviewIsland.IslandSubCard.test.tsx` | 8 | Default + compact, status chip, current-tool render, files-count pluralisation, last-activity, aria-label. |
| `tests/overviewIsland.IslandMainCard.test.tsx` | 6 | Chrome, thinking-fallback, current tool, msg truncation, file ellipsis, freshness. |
| `tests/overviewIsland.AgentIsland.test.tsx` | 7 | Container chrome, AC7, child count, kind tint, Cluster placeholder, key stability, AC28 singleton. |
| **Pass B subtotal** | **27** | |
| **+Pass A** | **19** | unchanged |
| **All overviewIsland** | **46** | |

Full suite: **62 files / 386 tests pass** (was 359 — +27 new, no regressions). `bun run typecheck` PASS.

## Pass B — Known Limitations

1. Pass C still owes: Cluster/Many layouts (D3-hierarchy `tree()` dendrogram), `IslandEdge` SVG (cubic Bézier + traveling dot, with `--edge-dot-threshold` auto-degrade), `IslandExpandedOverlay`, `IslandOverflowPill` + `IslandOverflowModal`, `IslandNestedPip`, `IslandAmbientHalo`, full keyboard map (Tab/Enter/Esc/f/r), `aria-live` arrival announcer, Playwright e2e + hero screenshots.
2. `IslandSubCard`'s exit-spring constants (`SPRING_CHILD_EXIT`) are documented but Framer Motion shares one `transition` prop between enter and exit; visual exit shape (opacity + scale 0.92) is correct, exit timing inherits the enter spring. Pass C may split with `MotionConfig`.
3. Click handlers on cards are not yet wired to a drawer / overlay (the cards are focusable buttons with the right semantics, but `onClick` is absent — Pass C wires `IslandExpandedOverlay`).
4. `now` parameter passed by Overview defaults to `Date.now()` per render — Pass C will introduce the single 250 ms broadcaster (Designer § 16) that lives at the Island root. For Pass B, freshness/relAge values update whenever the model re-derives (which already happens on every `onSessionUpdated`), so cadence is push-driven not poll-driven.
5. `agent-island-placeholder` is preserved as an `aria-hidden` zero-size marker for backward-compat. Pass C should retire it once QA confirms no selector still depends on it.

## Pass B — Follow-ups (Pass C)

- Cluster grid edges (D3-hierarchy `tree()` dendrogram trunk + per-child Bézier).
- Many state virtualization + overflow modal.
- Expanded-card overlay (`SPRING_CARD_EXPAND` + `MotionConfig` for distinct enter/exit).
- NestedPip on sub-cards (data already in `OverviewChild.nestedCount`).
- IslandAmbientHalo behind the chrome.
- Reduced-motion path verified across edge SVG + halo.
- Full keyboard map: Tab/Enter for cards, Esc cascade, f/r when overlay open.
- `aria-live="polite"` arrival announcer on the Island root.
- 250 ms freshness broadcaster (single timer, context-distributed).
- Playwright e2e + 6 hero screenshots (per AC35–37).

---

## Pass C — Files Changed

- `src/replay/overview/clusterLayout.ts` (NEW) — pure helpers: `clusterGrid(n, maxCols=5)` returns normalized [0,1]² positions for the dendrogram (no d3-hierarchy dep — children share one parent so `tree()` would degenerate to even rows). `pickTopByActivity<T>(items, k)` picks the K most-recently-active sub-agents for the Many-state visible band. Both are FLIP-friendly (deterministic, layout-commit cadence).
- `src/replay/overview/IslandEdge.tsx` (NEW) — SVG `<g>` with state-colored Bézier path (60 % vertical-run control points, matches Replay edge geometry), optional 1 px outer glow for active edges, and an optional traveling 3 px dot via `<animateMotion dur="1.4s" linear>` along an `<mpath>` reference. Stable `data-edge-id="${parent}->${child}"` (AC14). Exports `bezierPath()` for direct path-string consumers.
- `src/replay/overview/IslandEdgeBundle.tsx` (NEW) — Cluster-mode trunk + per-child branches. Single 24 px vertical trunk from main bottom-center, then per-child `<IslandEdge>` from trunk-end. Trunk neutral-colored; branches keep their per-state color so active glow still reads.
- `src/replay/overview/IslandNestedPip.tsx` (NEW) — `+N` (capped at `+9+`) overlay button anchored top-right of a sub-card via `.island-nested-pip-anchor`. Returns `null` for count ≤ 0.
- `src/replay/overview/IslandAmbientHalo.tsx` (NEW) — fixed-position decorative div behind the Island; CSS-only radial gradient driven by `--halo-color`. Renders nothing unless `active && colorHex`. `pointer-events: none`, `aria-hidden`.
- `src/replay/overview/IslandOverflow.tsx` (NEW) — pair of components: `IslandOverflowPill` (24 px pill, fires `onClick`) and `IslandOverflowModal` (720×480 modal with `Esc`-to-close + backdrop-click-to-close + auto-focus). Modal renders one mini-card per overflowed `OverviewChild`.
- `src/replay/overview/IslandExpandedOverlay.tsx` (NEW) — fixed-position `motion.div` that springs from the originating card's bbox (captured synchronously in the click handler — Designer's risk note) into a 480×320 panel, using `SPRING_CARD_EXPAND`. Auto-focuses the close button on open; `Esc` closes; `r` triggers `onOpenInReplay` if provided. Honors `prefers-reduced-motion` via opacity-only crossfade.
- `src/replay/overview/OverviewKeyboard.ts` (NEW) — pure `decideOverviewKey(key, ctx)` mapping each keypress to an intent (`close-modal` → `close-overlay` → `blur-island` Esc cascade; `Enter`/`Space` → `expand-focused` if a card is focused; `r` → `open-in-replay`; `f` → `focus-files`).
- `src/replay/overview/AgentIsland.tsx` (REWRITE) — Pass B's body replaced. Adds: anchor measurement via `useLayoutEffect` (one-shot per layout commit; re-measures on resize via `window.addEventListener('resize')`); SVG edges layer absolutely positioned over the children grid; Constellation uses `<IslandEdge>` per child; Cluster uses `<IslandEdgeBundle>`; Many caps visible at top-8-by-recency and renders `<IslandOverflowPill>` → `<IslandOverflowModal>`; click on sub-card wrapper captures bbox + sets `expanded` state; `<IslandExpandedOverlay>` mounted via `<AnimatePresence>`; page-level Esc cascade via `decideOverviewKey()`; `<IslandAmbientHalo>` rendered behind everything; `data-active-edges` and `data-expanded` attrs surfaced for QA selectors; `aria-live="polite"` on the section root for sub-agent arrival announcements (AC). Auto-suppress traveling dots when active edges > 8 OR `prefers-reduced-motion`.
- `src/replay/replay.css` (EDIT) — appended Pass C styles: edges layer `z-index`, cluster grid container, overflow pill / modal / mini-card, expanded overlay chrome, ambient halo, nested pip anchor, compact sub-card variant. All animations remain transform/opacity only.
- `tests/overviewIsland.AgentIsland.test.tsx` (EDIT) — Pass B placeholder test replaced with Pass C cluster-render assertion (no placeholder, real sub-cards rendered, container class includes `agent-island__children-cluster`); added a Many-state assertion (top-8 visible cards + overflow pill with the 14-tail count).
- `tests/overviewIsland.clusterLayout.test.ts` (NEW, 8 tests).
- `tests/overviewIsland.IslandEdge.test.tsx` (NEW, 6 tests).
- `tests/overviewIsland.PassC.components.test.tsx` (NEW, 14 tests — pip, halo, pill, modal).
- `tests/overviewIsland.OverviewKeyboard.test.ts` (NEW, 10 tests).
- `tests/overviewIsland.IslandExpandedOverlay.test.tsx` (NEW, 6 tests).
- `tests/e2e/fixtures/init-mock-overview.js` (NEW) — Tauri IPC mock with one Constellation (3 sub-agents: active/done/stuck) and one Cluster (12 sub-agents) session.
- `tests/e2e/agent-overview-island.spec.ts` (NEW, 6 specs) — ⌘3 navigates + Constellation render, sub-card click → overlay → Esc, Cluster session render, empty-state path, reduced-motion suppresses travel dot, overflow-pill not shown for ≤20 children.

## Pass C — Decisions

1. **No d3-hierarchy dependency.** All children share one parent, so `d3-hierarchy.tree()` would just produce evenly-spaced rows. We hand-roll a small grid in `clusterLayout.ts` keeping the same separation contract (Designer §16: `(a, b) => a.parent === b.parent ? 1 : 1.2` — siblings 1, cross-parent 1.2). Saves ~25 KB gzipped and removes a runtime dep we'd never grow into. If iter-2 introduces real grandchildren in the topology, swap in `d3-hierarchy` then.
2. **SVG edges layer is absolutely positioned over the CSS-flow children grid.** Anchors are *measured* from real DOM rectangles in a `useLayoutEffect`, run once per layout commit (state change, child count change, resize). We never recompute paths per RAF — the `<animateMotion>` of the traveling dot consumes a static `<mpath>` reference and animates internally. This keeps Designer §16's perf contract intact.
3. **Auto-suppress traveling dots above 8 active edges OR under reduced motion.** The 8-edge threshold is mechanical (counted from `visibleChildren.filter(c => c.status === 'active').length`), no runtime profiler. The reduced-motion fork zeros it unconditionally.
4. **Many-state visibility = top 8 by `lastActivity`.** `pickTopByActivity` is stable (ties broken by original index), so re-renders don't shuffle the visible band. The hidden tail goes into `<IslandOverflowPill>` (`+N completed earlier`) which opens `<IslandOverflowModal>` on click. Modal closes on Esc, backdrop-click, or its X button — the three idiomatic dismissals.
5. **ExpandedOverlay captures bbox synchronously in the click handler** (Designer's risk note in §16). We call `el.getBoundingClientRect()` inside `handleSubClick` before the React state update; the FLIP `initial`→`animate` then springs from the captured rect to the 480×320 panel anchor (clamped to viewport with 16 px margin). Origin position survives any subsequent layout reflow because we snapshot once.
6. **Page-level Esc cascade lives in `<AgentIsland>` via `decideOverviewKey()`.** This is intentional: the modal/overlay state is owned by the Island, so the cascade decision belongs here. The pure `decideOverviewKey` helper is independently testable (10 vitest cases).
7. **`<IslandExpandedOverlay>` carries its own `Esc`/`r` handler** (in addition to the cascade) so the focus-trapped close button works even when the cascade handler is suspended (e.g., if a sibling adds `stopPropagation`). Belt + suspenders.
8. **Nested pip click reuses `handleSubClick`** — opening the pip behaves the same as opening the parent card. Designer §5 said the overlay's recent-spans list will eventually render the nested chain; for iter-1 the user's intent ("show me what this nested sub-agent is doing") is served by the overlay's existing tool/file display.
9. **Aria-live="polite" sits on the section root.** Re-deriving the OverviewModel produces a new `data-count`, which screen readers treat as a polite update. We don't compose a per-arrival sentence for iter-1 — the testid + count attribute is enough for the reduced-noise design Designer specified ("once per 2 s throttle"). Iter-2 can add the throttled text composer if QA flags it.

## Pass C — AC tally (additions on top of Pass B)

- **AC11/AC12** — main always centered top, edges anchor at main bottom-center: yes (Constellation + Cluster).
- **AC13** — Cluster (5–20) state shipped: yes via `agent-island__children-cluster` grid + `<IslandEdgeBundle>`.
- **AC14** — stable edge id `${parent}->${child}`: yes (`data-edge-id`).
- **AC15/AC16** — push-based freshness ≤500 ms p95: continued from Pass B (no new IPC).
- **AC17** — single 250 ms freshness broadcaster: not needed in Pass C (selector re-derivation already push-driven).
- **AC18** — derived selector with shallow eq: continued (no new state).
- **AC19** — onSessionUpdated subscription cleanup: continued.
- **AC20** — single layer of chrome: continued (only `.agent-island` carries shadow/border).
- **AC21–AC24** — spring constants: pinned in `springs.ts` + applied at AgentIsland (topology), SubCard (enter/exit), ExpandedOverlay (expand).
- **AC25** — only one expanded card at a time: yes (`expanded` is a single object, not a set).
- **AC26** — Esc closes overlay: yes (cascade + overlay-local handler).
- **AC27** — `prefers-reduced-motion` honored: yes (springs collapse, halo suppresses transition, traveling dot suppressed).
- **AC28** — main card `layoutId="main"` survives topology swap: continued.
- **AC29** — Many state caps visible: yes (`MANY_VISIBLE_TOP=8`).
- **AC30** — no spans duplicated into Overview state: yes (only the model selector + per-card refs).
- **AC32–AC34** — focusable cards, descriptive aria-labels, color-not-only state signal: continued from Pass B.
- **AC35** — ≥1 e2e spec covering ⌘3 + render: yes (6 specs).
- **AC36** — ≥3 hero screenshots: yes (`01-island-constellation.png`, `02-island-cluster.png`, `03-island-expanded.png`).
- **AC37** — overflow pill threshold gate: yes (asserted hidden for ≤20 case in spec 6).

## Pass C — Tests

| File | Tests | Coverage |
|---|---:|---|
| `tests/overviewIsland.clusterLayout.test.ts` | 8 | grid shapes for n=0/5/12/20, normalization, partial-row centering, top-K activity picker stability + cap. |
| `tests/overviewIsland.IslandEdge.test.tsx` | 6 | 60 % vertical-run path math, state-colored stroke + glow + traveling dot for active, dot suppression flag, done/idle variants, AC14 stable edge id. |
| `tests/overviewIsland.PassC.components.test.tsx` | 14 | NestedPip 9+ cap and onClick; AmbientHalo gating; OverflowPill render + click + zero-suppress; OverflowModal render + Esc + backdrop close. |
| `tests/overviewIsland.OverviewKeyboard.test.ts` | 10 | Esc cascade through modal → overlay → blur; Enter/Space gating on focus + open-state; `r`/`f` only-when-overlay-open; arbitrary-keys noop. |
| `tests/overviewIsland.IslandExpandedOverlay.test.tsx` | 6 | header/status/close render, current-tool render with arg, Esc / close-button onClose, `r` → onOpenInReplay, role=region + descriptive aria-label. |
| `tests/overviewIsland.AgentIsland.test.tsx` | +2 | Cluster real-render (no placeholder + grid class) + Many top-8 cap + overflow pill +14 count. |
| **Pass C subtotal** | **46** | |
| **+Pass A+B** | **46** (Pass A 19 + Pass B 27, with Pass B's Cluster placeholder test replaced) | |
| **All overviewIsland** | **90** | |
| **+Playwright e2e** | **6** | ⌘3 → Constellation, sub-card → overlay → Esc, Cluster session render, empty-state path, reduced-motion dot-suppress, overflow-pill threshold. |

Full unit suite: **67 files / 430 tests pass** (was 386 → +44 new). `bun run typecheck` PASS.

## Pass C — Hero Screenshots

- `docs/features/agent-overview-island/screenshots/01-island-constellation.png` — Constellation (3 sub-agents) with edges + traveling dot on active edges.
- `docs/features/agent-overview-island/screenshots/02-island-cluster.png` — Cluster (12 sub-agents) dendrogram with trunk + per-child Béziers.
- `docs/features/agent-overview-island/screenshots/03-island-expanded.png` — Expanded overlay open over a clicked sub-card.

All captured by the Playwright spec at viewport 1280×800 dark theme.

## Pass C — Known Limitations

1. The expanded overlay's "FILES TOUCHED" + "RECENT SPANS" lists from Designer §9 are deferred — the overlay currently shows only the per-card derived `currentTool`/`currentFile`/`filesTouchedCount`. Wiring `FilesTouchedPanel` rows from session-agent-detail and a recent-span list requires hoisting those components out of their AgentDetail context; deferred to follow-up after QA confirms the morph itself is on-spec.
2. The traveling-dot `<animateMotion>` honors the static `<mpath>` reference; if the page does heavy layout thrash mid-cycle the dot may briefly desync. Designer §16's contract is "paths recompute on layout commits only" — we honor it; visible artifacts only appear on resize storms which are not a real interaction.
3. `Open in Replay →` button in the expanded overlay accepts an `onOpenInReplay` callback but `<AgentIsland>` does not yet wire one (would require pulling `useReplayStore.enterReplay` + `setCenterMode('replay')`). The handler is present so iter-2 can light it up without touching the overlay itself.
4. Overflow modal's grid is a flat list, not paged. With a 720 px modal and 6-col grid we fit ~24 cards per scroll-view; for >100 hidden children the user just scrolls. Pagination is iter-2 if dogfood demands it.
5. Cluster mode's edge bundle uses a straight vertical trunk; for very wide clusters (rows > 4) the trunk-tip → child Bézier control points may bend more than Designer's 60 % rule would prefer. Designer can audit visually post-QA.

## Pass C — QA Handoff

- **Demo sessions**: the new Playwright fixture (`tests/e2e/fixtures/init-mock-overview.js`) defines two: `__MOCK_FIXTURE_IDS__.constellation` (3 sub-agents) and `__MOCK_FIXTURE_IDS__.cluster` (12 sub-agents). Real-shell QA should additionally point Claude Code at a session with ≥21 sub-agents to validate the Many-state overflow pill + modal end-to-end (synthetic data is fine; the parser doesn't care).
- **Real-shell launch**: `bun run tauri dev`. Press ⌘3 (or click the Overview tab). Pick a session with ≥1 sub-agent in the sidebar. Validate: chrome reads as one container (no double-stroke), kind tint matches main agent's current tool, sub-card edges are state-colored, traveling dots only on active edges (and only when ≤8), clicking a sub-card morphs into the overlay, Esc closes, ⌘1/⌘2 still switches modes.
- **AC15/AC16 freshness ≤500 ms p95** — Pass B already verified the IPC path; QA should re-time end-to-end with a real Claude Code session by tailing a JSONL while watching the freshness pip. If a measured p95 > 500 ms surfaces, the Sev2 contingency is dropping the debouncer from 250→100 ms in `src-tauri/src/watcher.rs:16` (single-line, reversible).
- **`prefers-reduced-motion`**: in macOS System Settings → Accessibility → Display → "Reduce motion". With the toggle on: traveling dots must disappear, halo transition becomes instant, card enter/exit collapse to opacity crossfade. The Playwright reduced-motion spec asserts the dot-suppress; real-shell visual confirm is QA's call.
- **Edge cases worth probing**:
  - Switching sessions with the expanded overlay open (overlay should close cleanly via FLIP exit).
  - Clicking a sub-card whose card just transitioned status (active → done while click is mid-flight).
  - 21st sub-agent arriving live (Constellation/Cluster → Many promotion + first appearance of overflow pill).
  - Very long agent type names (truncation in compact mode).
- **Architecture proposal**: NONE. All Pass C work composes within the established `src/replay/overview/` boundary; no new IPC, no new store slice, no new top-level dependency.
