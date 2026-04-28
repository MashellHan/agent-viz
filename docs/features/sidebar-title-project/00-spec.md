# sidebar-title-project — 00-spec

> Status: PM-approved, ready for Designer. Iter 1. Source: user dogfood 2026-04-28.
> Complexity: S (UI-only; no IPC, no schema, no parser).

## 1. Problem

Sidebar today, two equal lines:
```
[●] My first user message…                          [src] ⚠
/Users/m…/agent-viz · main · 47 · 2m ago
```
The **project** (cwd basename) is buried mid-ellipsized inside the path on line 2, in muted color, separated by `·`. Answering "which repo?" requires parsing a path string. With 5+ parallel sessions across multiple repos, that is the dominant cost of glancing at the sidebar.

User verbatim: 在侧边栏展示 active session 的时候,展示 title name 以及项目 —— 两个都要。 Translation: project must be a first-class label, not a path fragment.

### Why now
1. Multi-repo dogfooding is the swimlane hero use case; a sidebar that buries the project name defeats it.
2. Pure CSS+layout. No data-plane risk. ~30 min Dev.
3. Unblocks agent-overview-island ⌘3 (drops "in repo X" chrome there).

## 2. User & Use Case

Persona: agent-viz dogfood user (Mengxiong Han) running 5+ Claude Code sessions across `agent-viz` + 1–3 other repos. Cwd values like `/Users/mengxionghan/workspace/agent-viz`, `/Users/mengxionghan/workspace/Private`, `/Users/mengxionghan/workspace/some-experiment/src`. Glances every 30–60 s.

Scenario: 7 Active sessions — 3 in `agent-viz`, 2 in `Private`, 1 in `some-experiment`, 1 scratch. Today: 7 rows starting `/Users/m…/`, must read each path. After: rows show `agent-viz`, `agent-viz`, `agent-viz`, `Private`, `Private`, `some-experiment`, `(no project)` — bold, primary color. Zero path parsing.

Secondary (out of scope v1, not precluded): monorepo subdir crews. See Q-PM-2.

## 3. Proposed Behavior

### 3.1 Row anatomy (3 lines, ~72 px)
```
[●] First user message becomes the title here…    [src] ⚠     ← line 1 (title)
agent-viz                                                       ← line 2 (project, BOLD, primary)
/Users/m…/agent-viz · main · 47 spans · 2m ago                 ← line 3 (meta, muted, smaller)
```

| Line | Content | Type | Color |
|---|---|---|---|
| 1 | state badge + derived title + source badge + warn | `t-title` (existing) | primary |
| 2 | project label | `t-project` (NEW), bold, mid-ellipsize > 30 chars | primary |
| 3 | midEllipsize(cwd) · gitBranch · `N spans` · relTime | `t-meta` (existing) | muted |

Selected row: keep current selected highlight; project line stays primary (no extra emphasis from selection).

### 3.2 Project label derivation
```
deriveProjectLabel(cwd) →
  if cwd null/empty → { label: "(no project)", source: "missing", tooltip: null }
  base = basename(cwd)
  COMMON_LEAF = { src, lib, app, packages, apps, crates, test, tests, docs, examples, scripts, tmp }
  if base in COMMON_LEAF and parent(cwd) ≠ "/":
    parentBase = basename(parent(cwd))
    if parentBase non-empty:
      return { label: `${parentBase}/${base}`, source: "parent-disambig", tooltip: cwd }
  return { label: base, source: "basename", tooltip: cwd }
```
Intentionally simple. Does NOT read `package.json` / `Cargo.toml` / `.git`. Basename rule covers ≥ 95 % of real sessions; disambig rescues monorepo subdirs.

### 3.3 Title line (line 1) — unchanged. Reuses `deriveTitle()`.

### 3.4 Meta line (line 3)
Same content as today's line 2. Spans gain unit suffix: `47 spans` (current bare `47` is ambiguous). Font 1 step smaller than line 2 (Designer to confirm ramp).

### 3.5 Tooltip on the project label
Hover shows full cwd (verbatim, no ellipsize) — disambiguates same-basename clones.

### 3.6 Visual treatment — recommendation
PM recommends **plain bold text, no chip, no color hash, no icon** for v1.
- Lowest visual noise. Bold-primary above muted is the universal pattern (Linear, Things 3, Cursor, VS Code).
- Hash-color chips are the **10x version** (pre-attentive multi-project scanning). Filed P1 follow-up `sidebar-project-chip` so we ship the baseline tonight, validate layout, then upgrade.
- An icon would steal 16 px of horizontal width that title needs.

## 4. Acceptance Criteria

Visual / layout:
- AC-1 Each row exactly **72 px** tall (was 56); virtualizer `estimateSize` updated.
- AC-2 Row contains exactly 3 lines, in order: title, project, meta.
- AC-3 Project line uses primary text color (not muted).
- AC-4 Project line is bold, ≥ size of meta line.
- AC-5 Meta line muted, ≥ 1 step smaller than project line.
- AC-6 Project label never wraps; > 30 chars → mid-ellipsize.
- AC-7 Stable `data-testid`s: `session-row-title`, `session-row-project`, `session-row-meta`.

Derivation:
- AC-8 cwd `/a/b/agent-viz` → `agent-viz`.
- AC-9 cwd `/a/b/monorepo/packages` → `monorepo/packages` (disambig).
- AC-10 cwd `/a/b/agent-viz/src` → `agent-viz/src` (disambig).
- AC-11 cwd `/foo` → `foo`.
- AC-12 cwd `/` → `(no project)`.
- AC-13 cwd null/empty → `(no project)`, `data-project-source="missing"`.
- AC-14 disambig case → `data-project-source="parent-disambig"`.
- AC-15 plain basename → `data-project-source="basename"`.

Tooltip / interaction:
- AC-16 Hovering project line shows full cwd via `title=`.
- AC-17 Click anywhere in row selects the session.
- AC-18 Keyboard nav unchanged; project line non-focusable.

Cross-cutting:
- AC-19 No new IPC / Tauri / parser changes.
- AC-20 `deriveProjectLabel` lives in `src/replay/selectors/deriveProjectLabel.ts` with unit fixtures covering AC-8 … AC-15.
- AC-21 Existing `SessionList` tests pass; updated to assert 3-line layout.
- AC-22 Visual regression baseline updated for `SessionList` (light + dark).
- AC-23 Row-height change does NOT break swimlane / replay / overview panes.

QA evidence (real-Tauri-shell, per project memory):
- AC-24 Real shell screenshot: ≥ 5 sessions across ≥ 2 projects. Reviewer can count "3 in agent-viz, 2 in Private" in < 2 s without reading paths.
- AC-25 Real shell screenshot of disambig case (label like `agent-viz/src`).
- AC-26 Real shell screenshot of `(no project)` case.

## 5. Edge Cases

| Case | Expected |
|---|---|
| cwd null / empty / `/` | `(no project)`, source `missing` |
| `src` under `/` | Label `src` (can't disambig); rare, accept ambiguity |
| `src` under `agent-viz` | `agent-viz/src` |
| Two `agent-viz` clones | Both labels `agent-viz`; tooltip distinguishes |
| Basename > 30 chars | Mid-ellipsize at 30 |
| Unicode / emoji | Render as-is; tooltip shows full path |
| Deep nesting | Label = leaf (no disambig) |
| Trailing slash `/foo/bar/` | basename returns `bar` (selector trims) |
| Symlink | Use cwd as-recorded; do NOT resolve |
| Windows path | macOS-only today; single-segment label, acceptable |

## 6. Out of Scope

1. Hash-color project chip — P1 follow-up `sidebar-project-chip`.
2. Reading `package.json` / `Cargo.toml` / `.git` for "real" project root.
3. Grouping sidebar rows by project.
4. Filtering by project.
5. Editable project labels.
6. Collapsing `$HOME` to `~`.
7. Reordering rows so same-project sessions cluster.
8. Sub-agent rows in `session-agent-detail`'s tree.
9. Theming pass beyond `t-title` / `t-meta`.

## 7. Open Questions

| ID | Question | For |
|---|---|---|
| Q-DESIGN-1 | Font ramp: title 14 / project 13-bold / meta 11, or title 14 / project 14-bold / meta 12? PM leans co-equal. | Designer |
| Q-DESIGN-2 | Line spacing: tight (2 px) or breathy (4 px)? Decides 72 vs 76 px row. | Designer |
| Q-DESIGN-3 | Selected-row state: any color shift on the project line? PM recommends NO. | Designer |
| Q-DEV-1 | Selector path: PM proposes `src/replay/selectors/deriveProjectLabel.ts`. | Dev |
| Q-DEV-2 | Does `gitBranch` move from line 3? PM keeps it on line 3. | Dev |
| Q-PM-2 | Monorepo subdirs: configurable disambig (e.g. `.agent-viz/project-name`)? Defer P2. | PM (backlog) |

## 8. Priority

**P0 — ships in v0.4.3.** User explicitly asked, concrete pain, while dogfooding. S complexity. Unblocks multi-repo hero. Two-way door (pure CSS + selector + layout). Zero data-plane risk.

## 9. Differentiation

agent-viz's row uniquely represents "a live agent thread, scoped to a project, with both a semantic title and a project context". VS Code surfaces project but no per-thread title. Cursor / Claude Desktop surface title but no project primitive. Linear / Things 3 surface task-in-project but no agent state. Warp ships neither (open request #8843). After this feature: **agent-viz is the only sidebar that lets you scan, in three lines per row, what the agent is doing, where it is doing it, and how it is going — without reading any path strings.** Full matrix + references in `01-competitors.md`.
