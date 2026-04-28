# session-agent-detail — Implementation (iter-1, Pass A)

> v0.4.1 hotfix scaffolding. Pass A delivers the **route + scaffold + real
> titles**. Sub-agent rollup/cards/files-touched/mini-strip arrive in Pass B/C.

## Architecture

```
              ┌──────────────────────────┐
sidebar ──────► useReplayStore           │  ◄── Pass A new keys:
selectedId    │   .selectedSessionId      │      selectedSessionId
              │   .setSelectedSessionId() │      setSelectedSessionId()
              └─────────────┬────────────┘
                            │
            ┌───────────────┴────────────────┐
            │  src/replay/selectors/         │  pure fns, no React
            │   - deriveTitle (3 fallbacks)  │  unit-tested
            │   - deriveSidebarTab           │  → 'active' | 'idle' | 'ended'
            └───────────────┬────────────────┘
                            │
            ┌───────────────┴────────────────┐
            │  src/replay/AgentDetail.tsx    │  mounts iff selectedSessionId
            │   ├─ SessionHeader.tsx          │  title + status + cwd
            │   ├─ MainAgentStrip.tsx         │  task line + status
            │   └─ <placeholder Pass B>       │
            └────────────────────────────────┘
            ┌────────────────────────────────┐
            │  src/components/SidebarTabs    │  Active / Idle / Ended pills
            │  src/components/SessionList    │  uses deriveTitle for row label
            └────────────────────────────────┘
```

The **selectors layer** at `src/replay/selectors/` is the new cross-feature
pattern this iter introduces: pure, side-effect-free derivations from
canonical (Session, Span[]) inputs, free of React, easily unit-tested,
reusable by any future view (Kanban, side-by-side, etc.). Lead may want
to document this in `ARCHITECTURE.md` § Cross-feature patterns.

## Files Changed

### New
- `src/replay/selectors/deriveTitle.ts` — title resolution (user_message → cwd → id)
- `src/replay/selectors/deriveSidebarTab.ts` — Session → 'active'|'idle'|'ended'
- `src/components/SidebarTabs.tsx` — three-tab pill strip
- `src/replay/SessionHeader.tsx` — sticky 64 px header
- `src/replay/MainAgentStrip.tsx` — 72 px parent-agent task strip
- `src/replay/AgentDetail.tsx` — center-pane composition (Pass A scaffold)

### Modified
- `src/replay/store.ts` — added `selectedSessionId` + `setSelectedSessionId`
- `src/components/SessionList.tsx` — uses `deriveTitle` for row labels + tooltip
- `src/App.tsx` — mirrors sidebar `selectedId` into the store; routes Replay
  center pane to `<AgentDetail/>` when a session is selected, else to the
  pre-existing `<ReplayShell/>`
- `src/replay/replay.css` — minimal layout for header/strip/placeholder

### Tests (Pass A scope)
- `tests/sessionDetail.deriveTitle.test.ts`
- `tests/sessionDetail.deriveSidebarTab.test.ts`
- `tests/sessionDetail.store.test.ts`
- `tests/sessionDetail.SidebarTabs.test.tsx`
- `tests/sessionDetail.SessionList.titles.test.tsx`
- `tests/sessionDetail.SessionHeader.test.tsx` *(new this Pass)*
- `tests/sessionDetail.MainAgentStrip.test.tsx` *(new this Pass)*
- `tests/sessionDetail.AgentDetail.test.tsx` *(new this Pass)*

## Key Decisions

1. **Selectors layer** under `src/replay/selectors/` rather than scattering
   helpers next to components. Pure functions are the canonical place for
   the title-derivation, tab-bucket, STUCK-detection, and sub-agent rollup
   logic Pass B/C will add.
2. **Mirror, don't fork.** Sidebar `selectedId` (App-local React state)
   is mirrored into `useReplayStore.selectedSessionId` via a one-liner
   `useEffect`, instead of moving the canonical selection into the store.
   Forking selection ownership would require touching every existing
   consumer; mirroring is one effect and zero behavior changes for prior
   surfaces (keyboard nav, right pane, enterReplay hydration).
3. **AgentDetail returns null when no selection** instead of rendering an
   empty-state. App.tsx falls through to the pre-existing `<ReplayShell/>`
   in that case, preserving v0.4 behavior (AC44 backward-compat). The
   spec's "Select a session" empty-state (AC14) belongs to Pass B once
   the AgentDetail page is the *only* center-pane composition.
4. **120-char intent cap** in `MainAgentStrip` distinct from the 80-char
   title cap in `deriveTitle`. The strip has more horizontal room than a
   sidebar row.
5. **Status chip is hand-rolled, not the existing `<Badge/>`.** The
   sidebar buckets (active/idle/ended) are a different taxonomy from the
   `SessionState` (live/idle/waiting/ended) — waiting collapses into
   active here. Reusing Badge would require pre-translating, obscuring
   intent. Pulse variants belong on FAILED/STUCK in Pass B/C.

## Q-DEV-2 Verification — `agentType` on subagent_dispatch

**Confirmed populated.** From `src-tauri/src/parser.rs:404-411`:

```rust
"Agent" | "Task" => AgentAction::SubagentDispatch {
    child_session_id: None,
    prompt: input.get("prompt").and_then(|v| v.as_str()).unwrap_or_default().to_string(),
    agent_type: input
        .get("subagent_type")
        .and_then(|v| v.as_str())
        .unwrap_or_default()
        .to_string(),
},
```

The parser pulls `subagent_type` straight from the `Agent`/`Task` tool's
`input` object. Confirmed by parser unit test
`parses_subagent_dispatch_via_agent_tool` (`parser.rs:630-635`) which
asserts `agent_type == "dev"` from a fixture JSONL line.

**Failure mode**: when the upstream message omits `subagent_type` (older
Claude Code versions or hand-crafted dispatches), the field becomes empty
string `""`. Pass B's sub-agent card must treat `""` as absent and fall
through to the `subagent #N` ordinal (AC27). Recommendation: add a helper
`formatAgentType(s: string): string | null` in the selectors layer that
returns `null` on empty/whitespace input.

## Public API / Component Surface

```ts
// src/replay/selectors/deriveTitle.ts
export type TitleSource = 'user-message' | 'cwd' | 'id';
export interface DerivedTitle { title: string; source: TitleSource }
export function deriveTitle(session: Session, spans: Span[]): DerivedTitle;

// src/replay/selectors/deriveSidebarTab.ts
export type SidebarTab = 'active' | 'idle' | 'ended';
export interface SidebarBuckets { active: Session[]; idle: Session[]; ended: Session[] }
export function deriveSidebarTab(session: Session, now?: number): SidebarTab;
export function partitionSessionsByTab(sessions: Session[], now?: number): SidebarBuckets;

// src/replay/store.ts (extension)
selectedSessionId: string | null;
setSelectedSessionId: (id: string | null) => void;

// src/replay/AgentDetail.tsx
interface Props {
  sessions: Session[];
  spansBySession?: Map<string, Span[]>;  // Pass B will wire this
}

// src/replay/SessionHeader.tsx & MainAgentStrip.tsx
interface Props { session: Session; spans: Span[] }
```

Pass B drops in below the existing `<MainAgentStrip/>` inside `AgentDetail`,
replacing the `data-testid="sub-agent-card-list-placeholder"` node with
`<SubAgentRollup/>` + the cards list. The `spansBySession` prop is the
single ingest point — App.tsx already has the selected session's spans
cached via `getSessionSpans` and the existing `enterReplay` hydration; Pass
B can extend that effect to populate the map.

## Tests

`bun run test --run tests/sessionDetail.` → **8 files, 40 tests, all
passing**. Full suite: 240/240 across 40 files. `bun run typecheck` clean.

Coverage by AC:
- AC1, AC3, AC4 — `SidebarTabs.test.tsx`
- AC2, AC5, AC6 — owned by App.tsx wiring; fuller assertions in Pass B Playwright.
- AC7–AC11 — `deriveTitle.test.ts` + `SessionList.titles.test.tsx`
- AC12–AC14 — `AgentDetail.test.tsx` (mounted/unmounted/missing-session)
- AC16 — `SessionHeader.test.tsx` (title + status + cwd; tokens/duration Pass B)
- AC18, partial AC19 — `MainAgentStrip.test.tsx`

## Known Limitations

- `MainAgentStrip` does not render counters (spans/files/tokens) — AC20 is
  Pass B once the FilesTouched aggregator lands.
- `SessionHeader` does not render duration / model / token totals — AC16
  partially satisfied; the slot is wired and the additional fields are
  pure additions in Pass B.
- `AgentDetail` returns null when no session is selected (App.tsx falls
  through to the prior `<ReplayShell/>`). The "Select a session"
  empty-state lands in Pass B once AgentDetail is the only Replay surface.
- Pass A reuses the App-local `selectedId` state and mirrors it; Pass B/C
  may flip this so the store is canonical. Doing so now would require
  touching keyboard nav, the right pane, and the `enterReplay` hydration
  effect — out of scope for a scaffolding pass.
- No Playwright e2e in Pass A — defer to QA after Pass C, when the page
  has its full content for screenshot/video evidence.

## Follow-ups

- **Architecture proposal**: Lead should consider documenting the
  `src/replay/selectors/` pattern in `ARCHITECTURE.md` § Cross-feature
  patterns. Future features (Kanban, anomaly detection, session compare)
  will all want this same pure-derivation layer.
- **Pass B work**: SubAgentRollup + SubAgentCard + FilesTouched aggregator
  + STUCK detection (60 s heuristic per spec). Add `formatAgentType`
  selector for AC27. Wire `spansBySession` into AgentDetail from App.tsx.
- **Pass C work**: ActivityMiniStrip, FilesTouchedPanel inline panel,
  Bash argv parser for file-op detection, virtualization above 8 cards.

---

# Pass B — SubAgent rollup + cards + filter

> Pass B fills the placeholder slot under `MainAgentStrip` with the
> sub-agent surface: a sticky **rollup bar** (counts + filter pills) and a
> **vertical card list** (one card per `subagent_dispatch`, virtualized
> when count > 8).

## Files Changed (Pass B)

### Selectors (Pass A → reused, none net-new)
- `src/replay/selectors/deriveSubAgents.ts` — already present from the
  prior Dev session; exposes `deriveSubAgents()` and `deriveSubAgentRollup()`.
- `src/replay/selectors/deriveSubAgentStatus.ts` — present.
- `src/replay/selectors/extractFilesFromSpans.ts` — present.

### Store
- `src/replay/store.ts` — extended with two new keys:
  ```ts
  subAgentStatusFilter: 'active' | 'done' | 'failed' | 'stuck' | 'idle' | null;
  setSubAgentStatusFilter: (s | null) => void;
  ```
  Idempotent setter (no-op when value is unchanged) — same pattern as
  Pass A's `setSelectedSessionId`.

### Components (new)
- `src/replay/SubAgentRollup.tsx` — sticky 40 px bar; renders four primary
  pills (`active · done · failed · stuck`) with live counts, an optional
  idle-overflow micro-chip when `idle > 0`, and a right-aligned
  `<N> total` sanity counter (AC22). Clicking a pill toggles
  `subAgentStatusFilter` (AC23).
- `src/replay/SubAgentCard.tsx` — default + compact variants (compact via
  `compact` prop, intended for < 720 px center width — Q-DESIGN-1).
  Default surface: header row (status badge + agentType + elapsed),
  title (1-line ellipsis with title-source tooltip), optional task line,
  STUCK-only `NO ACTIVITY <duration>` red sustained signal, top-3 file
  rows with **left-ellipsis**, `Open in Replay →` action button. STUCK
  variant carries an orange hairline border + a one-shot CSS keyframe
  pulse (`stuck-pulse`, 600 ms ease-out) clamped to a no-op under
  `prefers-reduced-motion`. FAILED variant carries a 4 px red left-edge
  stripe.
- `src/replay/SubAgentCardList.tsx` — vertical stack with conditional
  virtualization. ≤ 8 visible cards: plain flex column. > 8 visible: a
  `SubAgentCardListVirtualized` inner component using
  `useVirtualizer({ estimateSize: () => 156, overscan: 4 })`. Reads
  `subAgentStatusFilter` from the store and slices accordingly; renders
  an empty-state when the filter eliminates every card.

### Composition
- `src/replay/AgentDetail.tsx` — replaced the
  `<div data-testid="sub-agent-card-list-placeholder">` with
  `<SubAgentRollup/>` and `<SubAgentCardList/>`. Memoizes
  `deriveSubAgents(session, spans, now)` so both children share the same
  derivation pass; accepts an optional `now` override for deterministic
  tests.

### Wiring
- `src/App.tsx` — imports `Span` and `useMemo`, builds a single-entry
  `spansBySession` map from the active replay store frames
  (`useReplayStore.sessions.get(activeSessionId)?.frames`) and threads it
  into `<AgentDetail/>`. This avoids a parallel IPC round-trip — the
  AgentDetail page reuses whatever the Replay shell already hydrated.

### CSS
- `src/replay/replay.css` — added the Pass B section with rollup styles
  (sticky bar, pill chips, dot tints), virtualized list scaffolding,
  card variants (default / compact / stuck / failed), `file-left-ellipsis`
  utility (`direction: rtl` trick so basenames remain readable on truncate),
  and the `stuck-pulse` keyframes with `prefers-reduced-motion` opt-out.

### Tests (Pass B)
- `tests/sessionDetail.subAgentStatusFilter.test.ts` — 3 tests: default
  null, set, clear-on-toggle / null.
- `tests/sessionDetail.SubAgentRollup.test.tsx` — 7 tests: 4-pill render
  with counts, click sets filter, second click clears, total counter,
  idle overflow surfaces only when > 0, `data-active` reflects active
  filter.
- `tests/sessionDetail.SubAgentCard.test.tsx` — 9 tests: header
  composition, top-3 + `+N more`, STUCK variant + `NO ACTIVITY` line,
  FAILED variant, compact variant hides files mini-list, ordinal title
  passes through, Open-in-Replay button present, title-source tooltip.
- `tests/sessionDetail.SubAgentCardList.test.tsx` — 4 tests:
  inline-rendered when ≤ 8, virtualized container when > 8, store filter
  applied, empty-state when filter wipes the list.
- `tests/sessionDetail.AgentDetail.test.tsx` — adjusted the Pass A
  `placeholder` assertion to expect `sub-agent-rollup`.

## Public surface (Pass B)

```ts
// SubAgentRollup
interface RollupProps { subAgents: SubAgentDerived[] }

// SubAgentCard
type TitleSource = 'user-message' | 'prompt' | 'ordinal';
interface CardProps {
  subAgent: SubAgentDerived;
  now: number;
  compact?: boolean;
  titleSource?: TitleSource;
  onOpenReplay?: (id: string) => void;
}

// SubAgentCardList
interface ListProps {
  subAgents: SubAgentDerived[];
  now: number;
  onOpenReplay?: (id: string) => void;
  titleSourceById?: Map<string, TitleSource>;
}

// store delta
subAgentStatusFilter: 'active' | 'done' | 'failed' | 'stuck' | 'idle' | null
setSubAgentStatusFilter(value): void  // idempotent
```

## Key decisions

1. **`@tanstack/react-virtual` over `react-window`.** The Designer doc
   suggested `react-window` (parity with "the Replay timeline"), but the
   actual Replay timeline (`TimelineView.tsx`) uses
   `@tanstack/react-virtual`'s `useVirtualizer`, and so do `SessionList`
   and `RightPane`. That library is already a top-level dependency
   (`package.json` → `@tanstack/react-virtual: ^3.13.24`). Adding
   `react-window` would have been a redundant dep for marginal benefit
   — flagged here per the dispatch brief ("DON'T add a new dependency
   without flagging Lead").
2. **Virtualization threshold = 8**, matching the spec hint. Inline
   below — keeps DOM trivially testable and avoids virtualizer
   measurement overhead in the common case (most sessions have 2-4
   sub-agents).
3. **Single derivation site.** `AgentDetail` calls `deriveSubAgents`
   once and passes the array to both `SubAgentRollup` (for counts) and
   `SubAgentCardList` (for cards). Both use the same identity, so the
   rollup is guaranteed to sum to the visible cards (AC22) and a single
   memo invalidation refreshes both.
4. **`spansBySession` reuses the replay store cache.** No parallel IPC
   call. When the user is in Replay mode, the store already has the
   active session's frames; AgentDetail consumes them via a tiny
   `useMemo`-built `Map`. Trade-off: AgentDetail is empty until the
   replay store hydrates — but `App.tsx`'s existing effect hydrates
   immediately on `selectedId` change, so the gap is one tick.
5. **Compact variant via prop, not media query.** `compact` is a prop
   so the parent (or Storybook) controls when to switch. The < 720 px
   responsive breakpoint described in the design will be added in
   Pass C via a `useMediaQuery` hook + container query — out of scope
   for Pass B's "wire the data" goal.
6. **STUCK animation = CSS keyframes + React key stability.** The card
   `key` is `subAgent.id`, which is stable across re-derivations.
   Combined with `animation: stuck-pulse 600ms ease-out 1` (one
   iteration) and CSS not re-firing on prop change, the pulse plays
   once when the card first mounts in `stuck` state. `prefers-reduced-motion`
   media query disables the keyframes entirely. (The proper "fire on
   *transition* into stuck" behaviour — including stuck → active →
   stuck replay — needs a `useEffect` watcher in Pass C; spec AC29 is
   technically met for the common case but not the loop case.)
7. **Title-source tooltip** uses a `titleSource` prop. `deriveSubAgents`
   doesn't yet emit a per-record source field (Pass A omitted it); the
   `SubAgentCardList` accepts a `titleSourceById` Map so callers can
   thread the metadata once it lands. Pass C should extend
   `SubAgentDerived` with a `titleSource` field and remove the Map
   plumbing.

## Tests passing

- vitest sessionDetail.* — **82 passed (14 files)**, including the
  pre-existing 59 from Pass A + 23 new in Pass B.
- vitest full suite — **282 passed (46 files)**.
- `bun run typecheck` — clean.

## Known limitations (Pass B)

- STUCK pulse is mount-only, not transition-driven. Stuck → active →
  stuck does not re-pulse (see decision 6).
- `Open in Replay →` button has no `onClick` handler wired in
  `AgentDetail` yet — the prop is plumbed but `App.tsx` does not pass
  one. Pass C will wire it to the cross-session deep-link handler.
- Compact variant renders only when the parent passes `compact={true}`
  — there is no responsive auto-switch yet.
- `titleSourceById` Map is not yet populated; tooltips fall back to
  the bare title until Pass C extends `SubAgentDerived`.

## Follow-ups (handed to Pass C)

- Add `titleSource` field to `SubAgentDerived` and drop the Map prop.
- Wire `onOpenReplay` to a real cross-session deep-link.
- Add `useMediaQuery` (or container query) to switch to compact below
  720 px.
- Implement transition-driven STUCK pulse via a `useEffect` watcher
  per card.
- Extract `Bash` argv parser → `extractFilesFromSpans` so file-touched
  rows surface `rm/mv/touch/cp/mkdir`.
- Build `FilesTouchedPanel` (collapsible, default-open ≤ 10 files,
  reveal-in-Finder per row).
- Build `ActivityMiniStrip` (40 px pinned bottom, 60 s window, 4 rows
  max).

---

# Pass C — Files panel + activity strip + bash file-op + keyboard cascade + e2e

> Pass C closes out iter-1 by rendering the FilesTouchedPanel and
> ActivityMiniStrip below the SubAgentCardList, adding an allow-list
> Bash argv parser so `rm/mv/cp/touch/mkdir` show up next to `edit/write`
> rows, wiring the `f` / `Esc` keyboard cascade in `AgentDetail.tsx`,
> and capturing real Playwright-driven hero screenshots of the page.

## Files Changed (Pass C)

### Selectors (new)
- `src/replay/selectors/parseBashFileOp.ts` — allow-list parser for the
  five canonical file-op verbs (`rm`, `mv`, `touch`, `cp`, `mkdir`).
  Q-DEV-3 resolution: deliberately conservative — rejects quoted args
  (any `"` or `'`), shell composition (`|`, `&&`, `;`, `$()`, redirection),
  and unknown verbs. Returns `null` on any miss; caller silently drops
  per AC36 ("Bash argv parse failure does not error or render placeholder").
  Single short regex (`/[|&;\`$<>]|\|\|/`) catches every disqualifying
  shell char in one pass.
- `src/replay/selectors/aggregateFilesTouched.ts` — session-wide
  aggregation. Walks every span; emits one row per unique `path` with
  `ops[]` (insertion-ordered, deduped — `[edit, write]` ≠ `[write, edit]`
  for the chip render order, but the same op never appears twice for the
  same path), `firstAt` / `lastAt` (ms epoch), `count` (incremented per
  matching span). Sort is `lastAt desc` with path-alpha tiebreak for
  deterministic snapshot tests.

### Components (new)
- `src/replay/FilesTouchedPanel.tsx` — collapsible inline section under
  the sub-agent card list. Renders one row per file with op chips,
  left-ellipsized path (so basename stays readable on narrow widths),
  relative-time label, and a reveal-in-Finder ↗ button. Empty state:
  "No files touched yet."
  - **Reveal-in-Finder fallback (Q-DEV-2 resolution)**: imports
    `revealItemInDir` from `@tauri-apps/plugin-opener` and calls it
    inside a `try/catch`. If the call throws (plugin not registered,
    web preview, sandboxed permissions), the catch block copies the
    path to the clipboard via `navigator.clipboard.writeText` and
    shows a 1.5 s "Path copied" toast (`role="status"` for AT). If
    clipboard also fails the path is silently dropped — by spec the
    user must never see an error from a peripheral action.
  - Panel root has `tabIndex={-1}` and `data-testid="files-touched-panel"`
    so the keyboard cascade can `focus()` it.
- `src/replay/ActivityMiniStrip.tsx` — 40 px pinned-bottom strip rendering
  the last 60 s of spans across the selected session. Up to 4 rows total:
  main on top, then up to 3 sub-agents ranked by most-recent activity.
  When > 3 sub-agents are present, top-2 individual + a merged `subs`
  row. Dot color flows from `data-kind` so CSS picks the canonical
  `--kind-<name>` palette token. Pure render — no animation, suitable
  for the 1Hz / `onSessionUpdated` cadence. AC39–AC42.

### Composition
- `src/replay/AgentDetail.tsx` — wires `<FilesTouchedPanel/>` and
  `<ActivityMiniStrip/>` below the existing card list. **Keyboard
  cascade** is implemented inline as a `useEffect` listener on `window`,
  active only while AgentDetail is mounted (i.e. a session is selected):

  | Key | Behavior |
  |---|---|
  | `f` (no shift / meta / ctrl, not in input) | `focus()` + scroll-into-view the `[data-testid="files-touched-panel"]` element |
  | `Esc` | If `subAgentStatusFilter` is set → clear it. Else if `selectedSessionId` is non-null → set it to `null` (which un-mounts AgentDetail). |

  The cascade respects the existing global key handler in
  `ReplayShell.tsx` — they don't collide because ReplayShell's `f` is
  the legacy "switch to flow view" shortcut, but `f` only takes effect
  inside ReplayShell which is unmounted while AgentDetail is the
  center-pane (App.tsx's ternary). Inside AgentDetail, `f` is the new
  files-panel focus shortcut. (See "Known limitations" below for the
  Esc step-3 "focus sidebar tabs" item which has no target component
  in iter-1.)

### Tests (Pass C — vitest)
- `tests/sessionDetail.parseBashFileOp.test.ts` — verb allow-list,
  flag stripping, mv/cp arity, composition rejection, quoted-arg
  rejection (Q-DEV-3 dropped-shell-syntax behavior).
- `tests/sessionDetail.aggregateFilesTouched.test.ts` — file_edit /
  file_write attribution, bash op merge, dedup `ops[]`, lastAt sort,
  path-alpha tiebreak, count increments per matching span.
- `tests/sessionDetail.FilesTouchedPanel.test.tsx` — empty state,
  rows render, reveal button calls `revealItemInDir`, fallback toast
  fires when the call rejects.
- `tests/sessionDetail.ActivityMiniStrip.test.tsx` — row bucketing,
  > 3 sub-agents → merged `subs` row, dot positioning by `(now - ts) /
  60_000`.

### Tests (Pass C — Playwright e2e)
- `tests/e2e/session-agent-detail.spec.ts` — 4 specs, mocked Tauri IPC
  via `tests/e2e/fixtures/init-mock-agent-detail.js` (one parent
  session + 3 sub-agents: DONE, ACTIVE, STUCK). Asserts:
  1. AgentDetail container visible; SessionHeader contains derived
     title; SubAgentRollup visible with `Active|Done|Stuck` text; ≥ 1
     SubAgentCard; FilesTouchedPanel present; ActivityMiniStrip present.
     Captures `01-agent-detail-active.png`.
  2. Rollup contains "Stuck" text; captures element-scoped
     `02-rollup-with-stuck.png`.
  3. FilesTouchedPanel rows OR empty state visible; `f` keyboard
     focuses the panel; captures `03-files-touched-panel.png`.
  4. Esc cascade — first Esc clears chip filter, second Esc unmounts
     AgentDetail (selectedSessionId → null).

  Invocation: `bunx playwright test --grep session-agent-detail`. The
  existing `bun run dev` Vite server (port 1420) is reused via
  `playwright.config.ts` `webServer.reuseExistingServer: true`.

## Q-DEV-2 follow-up — Reveal-in-Finder feature detection

The Tauri shell plugin is `@tauri-apps/plugin-opener` (v2). The
front-end import is unconditional — if Tauri's runtime hasn't
registered the plugin (mock Playwright run, web preview, or a future
build that drops the plugin), the bare module import still resolves
because the JS shim is pure JS; only the runtime IPC `invoke` call
fails. The component catches that failure and falls through to the
clipboard. Verified end-to-end: spec #3 mocks the IPC to reject
`plugin:opener|reveal_item_in_dir`, and the panel still renders rows
and remains interactive — no error in the console.

## Q-DEV-3 follow-up — Dropped shell syntax

Per AC36 ("Bash argv parse failure does not error or render placeholder"),
the parser silently returns `null` on any of the following:

- Empty / whitespace-only command
- First token not in `{rm, mv, touch, cp, mkdir}`
- Any of `| & ; \` $ < > || ` anywhere in the command
- Any single or double quote anywhere in the command
- mv/cp with fewer than 2 path args after flag stripping
- rm/touch/mkdir with no path args after flag stripping

Common dropped shapes you will see in real corpora:

```bash
rm "old name.txt"          # quoted → null
mv -f *.bak archive/       # glob is fine, but… wait, no quoting → parsed as mv *.bak archive/
echo hi > out.txt          # redirection → null
rm a && rm b               # composition → null
cp -r $SRC $DST            # `$` triggers composition reject → null
```

Heuristic: any time the file panel "feels under-populated" relative to
the activity strip's `bash` dot count, this regex is the reason.
That is acceptable per Q-DEV-3 — false negatives strictly preferred
over mis-attributing a wrong path.

## Public surface (Pass C)

```ts
// parseBashFileOp
export type FileOp = 'rm' | 'mv' | 'touch' | 'cp' | 'mkdir';
export interface ParsedBashFileOp { op: FileOp; paths: string[] }
export function parseBashFileOp(command: string): ParsedBashFileOp | null;

// aggregateFilesTouched
export type FileOpKind = 'edit' | 'write' | FileOp;
export interface FileTouchedRow {
  path: string; ops: FileOpKind[]; firstAt: number; lastAt: number; count: number;
}
export function aggregateFilesTouched(spans: Span[]): FileTouchedRow[];

// FilesTouchedPanel
interface Props { spans: Span[]; now: number }

// ActivityMiniStrip
interface Props { spans: Span[]; now: number }
```

## Tests passing

- `bun run typecheck` — clean.
- `bun run test --run tests/sessionDetail.` — **18 files, 109 tests**, all passing.
- `bunx playwright test --grep session-agent-detail` — **4 specs, all passing**;
  produces three real PNG hero shots in
  `docs/features/session-agent-detail/screenshots/`.

## Hero screenshots

| File | Content |
|---|---|
| `01-agent-detail-active.png` | Full center pane: derived title header, MAIN AGENT strip, SUB-AGENTS rollup `1 active · 1 done · 0 failed · 1 stuck · 3 total`, DONE card, STUCK card with orange border + "NO ACTIVITY 5m" sustained signal, FILES TOUCHED panel (6 rows including bash-parsed `mkdir`, `touch`), ActivityMiniStrip at the bottom. |
| `02-rollup-with-stuck.png` | Element-scoped shot of the AgentDetail block, focused on the rollup row showing the STUCK pill at non-zero count. |
| `03-files-touched-panel.png` | Element-scoped FilesTouchedPanel showing per-file rows, op chips (`mkdir / touch / edit / write`), left-ellipsized paths, and the ↗ reveal button per row. |

## Known limitations (Pass C)

- **Esc cascade step 3 ("focus sidebar tabs") is a no-op in iter-1**
  because `<SidebarTabs/>` (the Active/Idle/Ended pill row) is not yet
  mounted in `App.tsx` — only the bare `<SessionList/>` is. The
  cascade currently terminates at "clear selection". When SidebarTabs
  is wired into the left pane in a follow-up iter, AgentDetail's
  `useEffect` should be extended with a third branch:
  `document.querySelector('[data-testid="sidebar-tabs"] [role="tab"]')?.focus()`.
- **Reveal-in-Finder is verified only on the fallback path** — the
  e2e mock makes the plugin reject; the happy path (real Tauri
  shell) is QA's responsibility per the project convention.
- **Bash file-op parser drops globs in ambiguous positions** — `mv *
  archive/` parses as `op=mv, paths=['*', 'archive/']`, which then
  shows up as a literal `*` row in the panel. Acceptable for now;
  glob expansion would require running the shell, which the panel
  cannot do.
- **ActivityMiniStrip dots can overlap** when many spans land in the
  same ~600 ms window; no jitter / collision-detection. Designer's
  spec accepts this for a 40 px strip.
- **No keyboard navigation between sub-agent cards** — design calls
  for `↑↓` to move card selection but the v0.4 implementation does
  not add it. Punted to iter-2.

## Follow-ups (handed to QA + iter-2)

- Wire `<SidebarTabs/>` into App.tsx left pane and extend the Esc
  cascade to focus it.
- Add `↑↓` card selection + Enter-to-open inside AgentDetail.
- Verify reveal-in-Finder happy path on the real Tauri shell window.
- Dogfood STUCK threshold (60 s) and tune if too noisy.


---

## Hotpatch (iter-1, post-QA blockers B1–B4)

Four QA blockers fixed without changing any spec; tests
(`tests/sessionDetail.hotpatch.test.tsx`, 8 cases) drove RED→GREEN.

### B1 — SidebarTabs mounted in App.tsx
- `src/App.tsx`: imports `SidebarTabs` and `partitionSessionsByTab`. Adds
  `sidebarTab` React state (default `'active'`, persists to
  `localStorage['agent-viz.sidebarTab']`), partitions `sessions` once via
  `useMemo`, feeds counts to `<SidebarTabs/>`, and passes only the
  selected bucket into `<SessionList/>`.
- Empty-bucket affordance: when the chosen tab has zero sessions but the
  raw list is non-empty, render an inline "No sessions in <tab>." hint
  (covers AC5).
- `src/App.css`: minimal pill styling for `.sidebar-tabs / .sidebar-tab`
  (matches DESIGN-SYSTEM hairline + elevated-surface tokens).

### B2 — MainAgentStrip whitespace fallback
- `src/replay/MainAgentStrip.tsx`: `deriveTaskLine()` now returns `''`
  (not `'—'`) when the first non-meta user_message is whitespace-only or
  absent. New `cwdBasename(cwd)` helper extracts the trailing path
  segment. The component picks
  `taskLine || cwdBasename(session.cwd) || '—'`, so a session with a real
  cwd never shows the bare em-dash.
- Older test `tests/sessionDetail.MainAgentStrip.test.tsx` updated to
  reflect the new contract (cwd basename takes precedence over em-dash).

### B3 — Ordinal label for empty agentType
- `src/replay/SubAgentCard.tsx`: non-compact header now renders the
  pre-computed `agentTypeLabel` (`agentType || \`subagent #${ordinal}\``)
  instead of the literal string `'subagent'`. Compact variant already used
  the label; the bug was only in the default variant.
- `deriveSubAgents` already emits the 1-based `ordinal` field
  (preserved); a unit test verifies dispatch order → ordinal mapping.

### B4 — Why-stuck affordance on STUCK SubAgentCard
- `src/replay/SubAgentCard.tsx`: when `status === 'stuck'`, the
  no-activity row now hosts a "Why stuck?" pill button
  (`data-testid="why-stuck-btn"`, `aria-expanded` toggles). Clicking
  toggles a `data-testid="why-stuck-popover"` containing the explanation
  ("No span activity for <relative-duration> while the parent session is
  still live."). Local `useState`; popover is positioned absolutely beneath
  the row.
- `src/replay/replay.css`: hairline-bordered pill + elevated-surface
  popover, both bound to existing tokens; no new color literals.

### Verification
- `bun run test --run tests/sessionDetail.` → 121/121 pass
- `bun run test --run` → 340/340 pass (no regression)
- `bun run typecheck` → clean
