# session-foundation — Design

> Designer, iteration 1. References: `00-spec.md`, `01-competitors.md`, `OPEN-QUESTIONS.md`, `/Users/mengxionghan/workspace/agent-viz/docs/DESIGN-SYSTEM.md`.

---

## Design intent

This feature ships the **data plane**. The UI exists to *prove* the data plane and to be the harness every later feature hangs off. So the bar is:

1. Make all 16 `AgentAction` variants legible at a glance — Dev should be able to spot a parser bug visually.
2. Make the live + ended unification **visible** (the C1 differentiator). One list, source-badged, sortable by recency.
3. Set every cross-feature design primitive (palette, type scale, icon mapping, badge vocabulary) so v0.2 Swimlane → v1.0 Compare don't have to redesign.
4. Be honest about what we don't know yet (Q1 unparsed entries, Q3 ended-heuristic).

We are explicitly **not** building swimlanes, graphs, or any temporal visualization. Dev should resist the urge to add chart fluff. The right pane is a flat, dense, scrollable action log — the kind of thing a backend engineer would `cat` if they could.

---

## Layout — chosen direction

**Two-pane vertical split, master-detail, Finder-column DNA.**

```
┌──────────────────────────────────────────────────────────────────────────────────────────────┐
│  ◉ ◉ ◉   agent-viz                                                  ⌘R rescan   ⌘⇧D theme    │  ← 28px traffic-light bar (transparent, vibrancy)
├──────────────────────────────┬───────────────────────────────────────────────────────────────┤
│  Sessions          12 ●live  │  jq-rewrite-worktree                                          │  ← right pane header
│  ┌────────────────────────┐  │  ~/code/jq-rewrite  ·  branch: feat/jq-v2  ·  ●LIVE  ·  328 spans
│  │ ⌘F  Filter sessions    │  │  source: claude-code · started 14:02 · last activity 0:03 ago│
│  └────────────────────────┘  │                                                               │
│                              │  ⚠ 4 entries unparsed in this session — view raw .jsonl       │  ← PartialParseBanner (Q1, only when count>0)
│  ● LIVE                      │ ─────────────────────────────────────────────────────────────│
│  jq-rewrite-worktree         │                                                               │
│  ~/code/jq-rewrite·feat/jq-v2│  ▣ 14:02:11   USER MESSAGE                                    │
│  328 spans · 0:03 ago        │     "Refactor the jq lexer to be allocation-free."            │
│  ────────────────────────    │                                                               │
│  ● LIVE                      │  ▣ 14:02:14   ASSISTANT TEXT                                  │
│  agent-viz                   │     "I'll start by reading the existing lexer..."             │
│  ~/work/agent-viz·main       │                                                               │
│  47 spans · 0:11 ago         │  ◇ 14:02:14   ASSISTANT THINKING (collapsed, 1.2k chars)      │
│  ────────────────────────    │                                                               │
│  ● IDLE                      │  📄 14:02:15   FILE READ   src/lexer.rs   1–400 (3.2 KB)      │
│  pdf-tools                   │                                                               │
│  ~/scratch/pdf·trunk         │  $  14:02:21   BASH   ✔ exit 0   180ms                        │
│  19 spans · 12:04 ago        │     cargo test --lib lexer::                                  │
│  ────────────────────────    │     ↳ stdout: 47 tests passed (collapsed, 12 lines)           │
│  ● ENDED ⓘ                   │                                                               │
│  doc-cleanup                 │  ✦ 14:02:34   SKILL  superpowers:tdd  args { ... }            │  ← violet kind
│  ~/notes·main                │                                                               │
│  204 spans · 2 days ago      │  🔌 14:02:38   MCP  linear-mcp · createIssue   ✔              │  ← teal kind
│  ────────────────────────    │     args: { title: "lexer perf", team: "MAI" }                │
│  ● ENDED ⓘ                   │     result: { id: "MAI-2231", url: "..." }                   │
│  ...                         │                                                               │
│                              │  ⑂ 14:02:51   SUBAGENT DISPATCH  agentType: dev               │  ← orange kind
│                              │     ↳ "Implement zero-copy lexer for jq"                      │
│                              │       └ (3 child spans collapsed — click to expand)           │
│                              │  ⑃ 14:03:42   SUBAGENT RETURN   ✔ "Implementation complete..."│
│                              │                                                               │
│                              │  ✏  14:03:50   FILE EDIT   src/lexer.rs   +42 −18             │
│                              │     ▸ diff (240 chars)                                        │
│                              │                                                               │
│                              │  ☑  14:04:01   TODO UPDATE   3 items (1 ✔ · 1 → · 1 ○)        │
│                              │                                                               │
│                              │  🌐 14:04:12   WEB FETCH   https://jqlang.org/manual    ✔     │
│                              │  🔎 14:04:15   GREP  "alloc"  in src/    47 matches           │
│                              │  📂 14:04:16   GLOB  "**/*.rs"           238 matches          │
│                              │  🪝 14:04:20   HOOK  PreToolUse   payload { ... }             │  ← pink kind
│                              │  🔧 14:04:25   TOOL_OTHER  custom-linter   ✔                  │
│                              │  ❓ 14:04:30   UNKNOWN  reason: unrecognized type "v3-msg"    │  ← gray, honest
│                              │                                                               │
├──────────────────────────────┴───────────────────────────────────────────────────────────────┤
│  ↑↓ navigate   Enter open   ⌘F filter   ⌘R rescan   ?  shortcuts          12 sessions, 4 live│
└──────────────────────────────────────────────────────────────────────────────────────────────┘
```

### Why this layout (vs the alternatives I considered)

- **Single pane / inbox-only**: too cramped for displaying spans inline; would force a modal on click. Rejected.
- **Three-pane (sessions / spans / span detail)**: tempting and common (Mail.app, Slack), but in v0.2 the third pane has nothing distinctive to show — the span detail *is* the inline content. Adds chrome without payoff. Re-evaluate when Replay (v0.3) lands.
- **Tabbed live vs ended**: directly contradicts the C1 differentiator. Rejected.
- **Two-pane master-detail**: chosen. Mirrors Finder column view, matches Mail.app, is the highest-density format for "list of things I drill into."

### Pane proportions

- Left list: fixed minimum 320px, default 360px, draggable up to 50% of window. Persisted to `localStorage`.
- Right pane: fills remainder. Minimum window width 880px (we'll set Tauri's `minWidth`).
- Footer hint bar: 28px, full width.
- Title bar: 28px, transparent, traffic-light spacing follows macOS standard (12px from left edge).

---

## Screens / states

### S1. Cold launch / loading
- Within 50ms: chrome renders, left pane shows `LoadingState` skeleton (8 shimmer rows at row height).
- Within 2s (per AC): real list populates. If still loading at 2s, show inline progress text in the pane header: `Scanning ~/.claude/projects/ · 142 / ~500`.
- Right pane during load: `EmptyState` with `inbox` icon, "Select a session to view its activity."

### S2. Empty (no sessions found)
- Left pane shows `EmptyState`: `folder-search` icon, headline "No Claude Code sessions found", body "We looked in `~/.claude/projects/`. Start a session in Claude Code and it'll appear here within a second.", and a small `KbdHint` `⌘R` to force re-scan.
- Right pane shows `EmptyState`: same as during load.

### S3. Populated, nothing selected
- Left list rendered, no selection. Right pane EmptyState: "Select a session" + `↑↓` keyboard hint.

### S4. Session selected, populated
- Right pane: header (id, cwd, branch, badge, span count, source, started/last-activity timestamps).
- Below header: `PartialParseBanner` if `unparsedCount > 0` (Q1).
- Then the span list, virtualized (we will see 5,000-span sessions per AC). Default scroll position: top.
- A persistent "↓ jump to latest" floating button appears in the bottom-right of the right pane when a live session is scrolled away from its tail. Clicking it pins the view to the tail; new spans then auto-scroll. macOS-style: pill with chevron, `--shadow-pop`.

### S5. Session selected, no spans yet (brand-new live session)
- Right pane EmptyState: "Waiting for the first action…" with a static gray pulse (respects reduced-motion).

### S6. Live session streaming
- New spans append at the bottom with a 200ms fade-in (`--motion-standard`). Left pane row reorders to top with the same fade (FLIP animation; CSS-only via `view-transition-name`).
- `aria-live="polite"` announces "3 new spans" coalesced every 2s.

### S7. Partial parse (Q1, first-class)
- `PartialParseBanner` at the top of the right pane: amber dot + "12 entries unparsed in this session." + link "View raw .jsonl" (opens via `tauri.shell.open` with the absolute path).
- Affected spans render as the `unknown` variant with their `reason` field shown verbatim — never silently dropped.
- Left list row also shows a small amber `⚠` glyph after the span count when `unparsedCount > 0`. Hover tooltip: "12 unparsed entries — see right pane."

### S8. Ended badge tooltip (Q3, honest)
- The `ENDED` badge has a small `info` glyph appended (`ⓘ`).
- Hover tooltip: "No writes for 2 days. agent-viz infers ended from file inactivity (>60min). Until v0.5 we cannot read Claude Code's `SessionEnd` directly, so this is a heuristic — the session may resume."
- This honesty matters because users will rely on this badge to decide whether to reopen a worktree.

### S9. Waiting-for-approval badge
- Amber pulsing dot, label `WAITING`. Tooltip: "Last action is a permission request awaiting user approval."
- Right-pane header shows a thin amber bar across the top (2px) to make the state visible even when scrolled deep into spans.

### S10. Filter active
- `⌘F` focuses an inline search input in the left pane (replaces "Sessions" header). Filters by cwd, branch, session id (substring), or `kind:bash` style facets (a Dev nice-to-have; ship at minimum substring on cwd/branch/id).
- Empty filter result: small inline "No matches for `foo`" + Esc hint.

### S11. Error (rescan failed, file unreadable, etc.)
- Inline pane-level error banner (red dot, `--danger`), not a toast. Includes the underlying error message and a `Retry` button. Never blocks the rest of the UI.

---

## The 16-variant rendering treatment (single most important section)

Every span row shares this skeleton:

```
[icon]  [HH:MM:SS]  [KIND LABEL]   [primary one-line summary]                          [trailing meta]
                    [optional secondary line: args / output preview / error]
```

- Skeleton sizing: 16px icon column, 56px timestamp column (`--type-mono-sm`), 100px kind column (`--type-micro` uppercase, color = the kind's color token), then the summary fills.
- Trailing meta (right-aligned): duration in ms, status icon (✔/✘/timeout), token count chip if present.
- Selection: clicking a row expands it to show the full body (diff, args, output) as an inline mono panel under the row. A second click collapses. `Space` toggles when keyboard-focused.

Per-variant spec — Dev implements straight from this. Each row uses the icon + color from `DESIGN-SYSTEM.md § AgentAction → icon mapping`.

| # | `kind` | One-line summary (collapsed) | Expanded body | Trailing meta | Notes |
|---|--------|------------------------------|---------------|---------------|-------|
| 1 | `user_message` | First 120 chars of `text`, single-line, ellipsized. If `isMeta: true`, prefix with `[meta]` chip in `--text-tertiary`. | Full text in `--type-body` (not mono — it's prose). | — | Quoted with subtle left-border in `--gray-3`. |
| 2 | `assistant_text` | First 120 chars of `text`. | Full text in `--type-body`, markdown rendered (links, code blocks, lists). | char count chip if >2k | Markdown via `marked` or similar; sanitize. |
| 3 | `assistant_thinking` | "Thinking… (1,240 chars)" — never the actual text by default. | Click to reveal: full text in `--type-body` with reduced opacity (0.85). | char count | Visually softer because it's interior monologue; users opt in to read. |
| 4 | `file_read` | `path/to/file.rs   1–400 (3.2 KB)` — path in mono, range + size in `--text-secondary`. | If `bytesReturned > 8 KB`, show "Output truncated" chip (we don't store contents). Otherwise nothing — read is read. | duration | Long paths middle-ellipsize: `~/.../jq-rewrite/src/lexer.rs`. |
| 5 | `file_edit` | `path/to/file.rs   +42 −18` — path mono, diff stats colored (`--success` / `--danger`). | Inline diff view, mono, syntax-aware coloring. If `replaceAll: true`, banner "replace-all (12 occurrences)". | duration | Use a small unified-diff renderer; no full file. |
| 6 | `file_write` | `path/to/new.rs   (3.4 KB written)` | If a write to an existing path, show "overwrote existing file" chip. | duration | |
| 7 | `bash` | The `command` in mono, single-line, ellipsized at 120 chars. | Full command (mono), then stdout (collapsed by default if >12 lines, "Show 47 lines" link), then stderr (red border if non-empty). If `timedOut`, red TIMED OUT chip. | duration · `exit N` chip (green if 0, red otherwise) | The most-frequent kind — must be perfectly tuned. |
| 8 | `grep` | `"pattern"  in path/  ·  47 matches` — pattern in mono. | Match count only (we don't store match list in v0.2). | duration | If `matchCount === 0`, "no matches" in `--text-tertiary`. |
| 9 | `glob` | `pattern  ·  238 matches` | Same as grep. | duration | |
| 10 | `todo_update` | `3 items (1 ✔ · 1 → · 1 ○)` — counts colored by status. | Full list, one per line: status icon + `content` (active item bolded, completed strikethrough in `--text-tertiary`). | — | Status icons: ✔ completed, → in_progress, ○ pending. |
| 11 | `web_fetch` | `https://example.com/path` (URL truncated middle), trailing ✔ or ✘. | URL in full (mono). No body — we don't store responses. | duration | `ok: false` rows get a red dot in the icon. |
| 12 | `web_search` | `"query terms"  ·  10 results` | Query in mono; result count. | duration | |
| 13 | `mcp_tool_call` | **Teal** kind label `MCP`, then `server · tool` in mono, then `✔` or `✘`. | `args` JSON (mono, syntax-highlighted, collapsed at depth 2), then `result` JSON (same treatment). If `ok: false`, error in red. | duration | First-class, color-coded — this is the C5 differentiator. The `server · tool` format invites the v0.4 Catalog. |
| 14 | `skill_invoke` | **Violet** kind label `SKILL`, then `skillName` in `--type-body`. | `args` JSON, formatted. | duration | First-class. If detection collapses to `tool_other` per Q2, that's fine — this row simply doesn't appear. |
| 15 | `subagent_dispatch` | **Orange** kind label `SUBAGENT`, then `agentType` (e.g. "dev"), then ↳ first 80 chars of `prompt`. | Full prompt (markdown). If `childSessionId` present, an inline "Open child session" link that selects that session in the left pane. | — | The expand also shows nested child spans grouped under it (sidechain spans by `parentId` chain), indented 16px with a left rule in `--gray-3`. This makes Task tool trees visible without leaving the flat layout. |
| 16 | `subagent_return` | **Orange** label `RETURN`, ✔ or ✘, first 80 chars of `resultPreview`. | Full preview in `--type-body`. Visual rule connects this row to its `parentSpanId` (a thin orange line in the left margin). | — | |
| (extra) | `hook_fired` | **Pink** label `HOOK`, then `hookEvent` name in `--type-mono-sm`. | `payload` JSON (collapsed at depth 1). | — | First-class for v0.5 readiness. In v0.2 jsonl-only mode this row will be rare. |
| (extra) | `tool_other` | Gray label `TOOL`, then `toolName` in mono, then ✔/✘. | `input` and `output` as JSON. | duration | Catch-all. |
| (extra) | `unknown` | Gray label `UNKNOWN`, then the `reason` string (e.g. "unrecognized type 'v3-msg'"). | The `rawType` and a "Copy raw JSON" button (uses `raw` from the parent Span). | — | Honest. Never invented. Always shown in `--text-tertiary`. |

### Sub-agent grouping (cross-variant rule)

`isSidechain: true` spans are not surfaced as their own session in the left list (per AC). In the right pane, they appear inline at their natural timestamp position but indented by 16px with a vertical orange rule (1px, `--kind-subagent`) in the left margin spanning from their parent `subagent_dispatch` to the closing `subagent_return`. This makes Task tool trees visible without forcing a tree widget.

### Rendering performance

- Right pane uses `@tanstack/react-virtual` (proven on 50k row lists). Row height is variable when expanded — use the dynamic-height variant.
- Bash stdout/stderr blocks longer than 12 lines collapse by default; users opt to expand.
- JSON args/results render via a thin custom collapser (no react-json-view — it's heavy; we just use `<details>` with mono pretty-printed JSON). Depth-2 expansion default.

---

## Left list row spec (detailed)

```
┌───────────────────────────────────────────┐
│  ● LIVE                          [cc]     │  ← row 1: badge left, source chip right
│  jq-rewrite-worktree                      │  ← row 2: cwd basename, --type-title
│  ~/code/jq-rewrite · feat/jq-v2           │  ← row 3: full cwd middle-ellipsized + branch, --type-meta --text-secondary
│  328 spans · 0:03 ago                     │  ← row 4: span count + relative time, --type-meta --text-tertiary
└───────────────────────────────────────────┘
```

Wait — that's four lines, exceeds the 56px row height. Tightened actual layout:

```
┌─────────────────────────────────────────────────┐
│ ● LIVE   jq-rewrite-worktree            [cc] ⚠  │  ← line 1 (16px) — badge, title, source chip, optional warn
│ ~/code/jq-rewrite · feat/jq-v2 · 328 · 0:03 ago │  ← line 2 (14px) — meta, single line, middle-ellipsized
└─────────────────────────────────────────────────┘
```

- **Line 1**: 16px tall. Badge dot (6px) + label (11px micro). Title is `cwd basename` — in 90% of cases the user's mental model of "which project". Source chip far right (only one source today, but the chip is there to teach the multi-source mental model — see C10 differentiator).
- **Line 2**: 14px tall. `cwd · branch · spanCount · relative-time`. Middle-ellipsize cwd. Relative time updates every 5s for `< 1min` rows, every 30s otherwise.
- Vertical padding: 13px top + 13px bottom = 56px row.
- Hairline divider between rows (`--border-hairline`).
- Selected row: `--bg-row-selected` fill + 2px left stripe in `--accent`.

### Sort order
- Default: `lastActivityAt` descending. Live rows naturally float to top; ended rows sink.
- A subtle group separator labels appear when scanning: `● LIVE (4)`, `● IDLE (2)`, `● ENDED (218)` — sticky headers at the top of each group, `--type-micro` uppercase, `--text-secondary`. They're collapsible (click to fold the ended group, which most users will do once they have hundreds).

---

## Interactions

### Selection model
- Click row: select.
- `↑` / `↓` / `j` / `k`: move selection. Selection wraps at boundaries? **No** — wrap is disorienting. Stops at first/last with a subtle bounce (transform 2px, 120ms).
- `Enter`: focus right pane and scroll the first span into view.
- `Esc`: focus the list pane.
- `g g`: top of list. `G`: bottom.
- `⌘F`: focus filter input.
- `⌘R`: re-scan `~/.claude/projects/`. Shows a 200ms spinner inline in the header, then "Found N sessions" toast (the only toast in v0.2; auto-dismiss 2s).

### Right-pane interactions
- `↑` / `↓`: move focus between spans when the right pane has focus.
- `Space`: toggle expand/collapse on the focused span.
- `Enter`: same as Space.
- `c`: copy the focused span's primary content (command for bash, path for file ops, args JSON for MCP/skill).
- Click anywhere on a row: select + expand. Click again: collapse.
- Live tail: the "↓ jump to latest" pill appears when scrolled away from the tail by more than 200px during a live session.

### Hover
- 400ms delay before tooltips (HIG).
- Row hover: `--bg-row-hover` background, `--motion-micro` transition.
- Source chips, badges, kind labels: tooltips with full meaning.

### Drag
- Pane divider only. 4px hit area (with 8px invisible padding for forgiveness). Cursor: `col-resize`.

---

## Visual tokens used

All from `DESIGN-SYSTEM.md`. New tokens introduced in this feature (already added there):

- `--kind-skill` (violet), `--kind-mcp` (teal), `--kind-subagent` (orange), `--kind-hook` (pink) — for first-class action variants.
- `--state-live`, `--state-idle`, `--state-waiting`, `--state-ended`, `--state-error` — semantic status mappings.
- `--accent-soft` for the selected-row fill.
- The full type scale (`--type-display` through `--type-mono-sm`).
- `--motion-micro/standard/expressive` and the easing default.

No tokens are invented inline in this design.

---

## Components

### Reused (defined in DESIGN-SYSTEM.md)
- `Badge`, `SourceBadge`, `Row`, `KindIcon`, `KbdHint`, `EmptyState`, `Tooltip`.

### New (added to DESIGN-SYSTEM.md in the same dispatch)
- `PartialParseBanner` — the Q1 first-class state.
- `PaneSplit` — the resizable two-pane layout shell with persisted ratio.
- `ShortcutsCheatsheet` — the `?` overlay listing all shortcuts.
- `JumpToLatestPill` — floating bottom-right control on right pane.
- `SpanRow` — the variant-aware row primitive (the heart of this feature; one component, switch on `kind`).
- `GroupHeader` — the sticky `● LIVE (4)` etc. dividers in the left list.

---

## Accessibility

- Tab order: filter input → left list (one tab stop, arrow keys move within) → right pane (one tab stop, arrow keys move within) → footer hint bar → traffic-light controls.
- Each list is a proper `role="listbox"` with `aria-activedescendant` pointing at the current selection. Rows are `role="option"` with `aria-selected`.
- Right pane is `role="region" aria-label="Span list for session ${id}"`.
- The streaming `aria-live="polite"` region announces span additions throttled to 2s.
- All Lucide icons used as the only label have `aria-label`. All decorative icons are `aria-hidden`.
- Focus ring: 2px `--focus-ring` outset, never removed.
- Color contrast verified: badge labels in `--type-micro` against their backgrounds all meet 4.5:1 in both themes (the kind-color tokens are tuned for it; verify with axe in QA).
- `prefers-reduced-motion`: pulses become static, fades clamp to 0ms, FLIP reorders snap.
- The shortcut cheatsheet (`?`) is always reachable; it's the discovery surface for keyboard users.

---

## Edge cases

| Case | Treatment |
|------|-----------|
| 0 sessions | EmptyState in left pane (S2). |
| 1 session, 0 spans | Row appears, right pane shows "Waiting for first action…" (S5). |
| 5,000-span session | Virtualize. Header pinned. "Jump to latest" pill if live. |
| 200 ended sessions | Group header collapses ended group by default once count > 50. User opens it explicitly. |
| Session with `unknown` rate above 50% | PartialParseBanner shows in red instead of amber, and a one-time inline link "Report this session" copies a `tauri://logs/last.txt` path to the clipboard for the Dev/QA loop. |
| Live session where a permission request stalls > 2min | Badge flips from `LIVE` to `WAITING`, amber bar appears at top of right pane. |
| File watcher reports an unreadable file | Inline error banner in left pane header: "Failed to read 3 jsonl files. Retry." Other sessions still appear. Never blocks UI. |
| Session whose cwd no longer exists on disk | Cwd in row meta gets a strikethrough; tooltip "Path no longer exists." Still selectable. |
| Long bash stdout (10k lines) | Collapsed by default. Expand button shows "Show 9,847 more lines." Within the expanded panel we virtualize again. |
| Same session id appears in two jsonl files | Surface both as separate rows with a small `⊕ 2` chip; tooltip explains. (Defensive; shouldn't happen but Q1 says be honest.) |
| Window narrower than 880px | Tauri `minWidth` enforces this. Below it, the resize handle is hidden and the left pane collapses to 280px min. (Designer note: we are NOT designing a single-pane mobile-style fallback in v0.2.) |
| First-launch on machine with no `~/.claude/projects/` directory | Empty state with copy "It looks like you haven't run Claude Code on this machine yet." + link to download Claude Code. |

---

## Trade-offs documented

1. **Flat span list, no swimlane**: lower visual polish but proves the data plane unambiguously. Swimlane is v0.2 next feature.
2. **No span-detail third pane**: keeps chrome down; inline expand handles it. Re-evaluate at Replay.
3. **Sub-agents shown inline (indented) instead of as their own list rows**: matches the spec's explicit AC. Cost: very-deep Task trees can produce visually busy regions; mitigated with the indent rule and collapse.
4. **`ENDED` is intentionally muted**: users *will* notice and ask why ended doesn't stand out — the answer is in the tooltip (Q3). We're saying "we don't fully trust this state yet" with type weight.
5. **Single source visible in v0.2 but `SourceBadge` always rendered**: small visual cost (a `[cc]` chip on every row) for a big mental-model win — users learn the multi-source frame from day one.
6. **One toast in the entire app (re-scan complete)**: discipline. State belongs in the UI, not in disappearing notifications.
7. **No icon-only mode**: every action has its `KIND` text label. Discoverability > pixel savings.

---

## Risks Dev should watch for

1. **JSON pretty-print performance** for `mcp_tool_call` results that can be megabyte-sized. Mitigation: cap at 32 KB by default, "Show full" link reads the original from `raw` lazily.
2. **Markdown rendering of `assistant_text`**: needs sanitization (assistant output can include arbitrary HTML in rare cases). Use `marked` + `DOMPurify`, never `dangerouslySetInnerHTML` direct.
3. **Tauri vibrancy on the left pane**: macOS-only API; we degrade gracefully on non-mac (hardcoded `--bg-panel`). Wire this so the rest of the team can run on Linux for dev.
4. **FLIP animations on left list reorder**: with 500 rows, naive FLIP reflows everything. Use `view-transition-name` per row id, scoped to the visible viewport only.
5. **Relative-time refresh churn**: 500 rows updating every 5s causes layout thrash. Use a single `requestAnimationFrame`-driven tick that pushes formatted strings down via context, not 500 `setInterval`s.
6. **Variant detection fragility (Q2)**: if `skill_invoke` collapses into `tool_other` because detection fails on real fixtures, the violet rows simply don't appear — that's fine, the design degrades gracefully. Don't fake-render skill rows.
7. **The `unknown` variant must NEVER be hidden**. If Dev is tempted to swallow it to make demos look cleaner, that's a bug, not a feature. The PartialParseBanner is the canonical surface.
8. **Accessibility on the virtualized list**: `aria-activedescendant` must point at the actually-rendered DOM node. When the focused row scrolls out, react-virtual will unmount it — we need to keep it mounted (overscan ≥ 5) or shift focus to a sentinel.

---

## References

- macOS Mail.app — three-pane master-detail; we adopted the two-pane subset for density.
- Finder column view — left-list selection model and the source chip placement.
- Linear (linear.app) — the dense, keyboard-first row + footer-hint-bar pattern is directly inspired by Linear's issue list.
- Raycast — the `KbdHint` styling and the bottom hint bar follow Raycast's footer.
- Phoenix tracing UI (https://arize.com/docs/phoenix/tracing/concepts-tracing) — confirmed for us that generic span kinds are not enough; our colored first-class kinds are the response.
- agents-observe (https://github.com/simple10/agents-observe) — proves the unified live+ended list works; we go further with native shell + first-class Skills/MCP/sub-agent.
- claude-trace-replay parent-child rendering — the indent + left-rule grouping for sub-agents borrows from their flow viewer.
- macOS HIG — tooltip delay (400ms), traffic-light spacing (12px), focus ring metrics.

(No screenshots in this iteration — ASCII layouts inline are sufficient given Dev gets the per-variant table to implement against. Will capture real PNGs once Dev ships a working build for Designer's QA pass.)
