# window-default-fullscreen — v0.4.8 layout polish (iter-1)

> **Slug**: `window-default-fullscreen`
> **Created**: 2026-05-06
> **Priority**: P0 (UX foundation — every launch is impacted)
> **Complexity**: S
> **Owner-ish hint**: Tauri config + ~30 lines of CSS + one read of `window.screen` at first paint. No new IPC. No new persistence beyond what already exists for `agent-viz.inspector.width`.

---

## Problem

**Who hurts**: every user, every launch.

agent-viz currently opens at a fixed `1600 × 1000` viewport (hardcoded in
`src-tauri/tauri.conf.json` lines 16–17). On a 27" 2560×1440 display that
leaves ~470 px of empty desktop on the right and ~440 px below — the user has
to manually green-button it on every cold start.

Worse, even after maximizing, the proportions are wrong:
- Left sidebar is hardcoded at **317 px** in `src/App.css:17`
  (`grid-template-columns: 317px minmax(0, 1fr) auto`) — the user's screenshot
  shows it should be ~225 px.
- The right inspector defaults to **560 px** (`INSPECTOR_WIDTH_DEFAULT` in
  `src/replay/store.ts:53`) — the user's screenshot shows it should be ~850 px
  on a maximized 2000-px-wide window.
- Middle Replay/Flow column ends up wider than needed and the inspector
  conversation rows wrap 3-4× — exactly the failure the just-shipped
  `inspector-agent-conversation` feature spent its iter-4 budget trying to
  fix by raising the cap from 900 → 1100 → 1600 px (commit `cbf4dd3`).

**Cost of not solving**:
- 2 actions per launch × ~10s reflow × every session = death by a thousand cuts
- The single most-visible aspect of "polished desktop app" is the cold-start
  window. We're failing it.
- The `inspector-agent-conversation` width cap was raised three times because
  the *default* is wrong — users shouldn't have to drag a handle to get a
  readable conversation column.

User verbatim brief (中文):
> 修复侧边栏窗口的默认大小
> 1. 软件默认打开的时候是全屏, 比例按照这个图片里面的来 而且缩放窗口的时候也按照比例来 但是左侧边栏有一个最小窗口宽度

---

## User & Use Case

**Persona**: harness operator on a 14"–32" Mac display, MacBook Pro 14" (1512×982 logical) up to Studio Display (5120×2880).

**Scenario** — Cold launch:
1. User double-clicks agent-viz in Finder / Dock.
2. Window appears **maximized** within 200 ms (traffic-light controls
   visible — *not* immersive fullscreen).
3. Three columns paint at the proportions in the user's screenshot:
   - Left sessions sidebar ≈ 225 px (~11% on 2000-px window)
   - Middle Replay/Flow ≈ remaining flex
   - Right inspector ≈ 850 px (~42%)
4. Status bar spans full width at the bottom.
5. User starts triaging — no manual resize needed.

**Scenario** — User shrinks the OS window:
1. User drags the OS window's bottom-right grip in to ~1400 px wide.
2. Side columns hold their pixel widths (sidebar stays 225, inspector stays
   ~850 or its persisted value).
3. Middle column absorbs the delta until it hits its 480-px floor.
4. Below the window-min (`1100 px`), the OS resize handle stops — window
   cannot be made smaller.

**Scenario** — User drags the inspector handle:
1. Existing `<ResizeHandle>` behavior unchanged. Inspector width persists in
   `localStorage['agent-viz.inspector.width']` per the in-flight
   `inspector-agent-conversation` feature.
2. Middle column absorbs the delta.

---

## Proposed Behavior

### B1. Open maximized on launch

`src-tauri/tauri.conf.json` `app.windows[0]` adds:
```json
"maximized": true
```
(Tauri 2 spec key, confirmed at https://v2.tauri.app/reference/config/.)

`width` / `height` remain as fallback for non-maximizable contexts (e.g.,
small external display, tiling WM); they become the "if maximized fails"
default.

**NOT immersive fullscreen** (`fullscreen: true`) — the user's screenshot
shows traffic-light controls present. Locked.

### B2. Three-column proportional defaults

On first paint (no persisted state):
- **Left sidebar**: `225 px` fixed. Update `src/App.css:17`
  `grid-template-columns: 225px minmax(480px, 1fr) auto`.
- **Right inspector**: default width = **42% of available viewport, clamped
  to [560, 1100]**, computed once on mount in `src/replay/store.ts`'s
  `loadInspectorWidth()` when `localStorage` is empty.

The 42% / 560 / 1100 numbers reproduce the user's screenshot proportions
(~850 / 2000 ≈ 42.5%) while honoring the readability floor and `wide-display`
ceiling already established by `inspector-agent-conversation` iter-4.

### B3. Min-widths (no column collapses)

| Constraint | Value | Source |
|---|---|---|
| Window `minWidth` | **1100 px** | sum of mins below + 16 px gap |
| Window `minHeight` | **700 px** | unchanged from existing 800 floor minus chrome breathing room |
| Left sidebar `min-width` | **200 px** | matches Apple HIG NavigationSplitView convention |
| Middle column `min-width` | **480 px** | `<MainAgentTier>` chrome floor (replay-two-tier-layout) |
| Right inspector `min-width` | **320 px** | unchanged — already in `inspector.css:9` (`--inspector-w-min: 320px`) |

Sum: `200 + 480 + 320 + ~16 px column gap = 1016 px`. Round up to **1100 px**
so users can't drag the OS window into a state where any column is at floor
*and* horizontal scroll appears.

`tauri.conf.json` updates: `"minWidth": 1100`, `"minHeight": 700`.

### B4. Resize behavior — fixed sides, flex middle

- OS window resize → **side columns hold their widths**, middle column
  (`minmax(480px, 1fr)`) absorbs the delta. macOS Mail / Notes / Finder
  convention.
- Inspector handle drag → **inspector width changes**, middle absorbs
  delta. (Unchanged.)
- Sidebar is **NOT resizable in iter-1** — it stays at 225 px fixed. Adding
  a sidebar resize handle is logged as a candidate for iter-2.

### B5. No new persistence, no new settings UI

- Sidebar width is hardcoded (no resize handle yet).
- Inspector width persistence already exists (`agent-viz.inspector.width`)
  — unchanged.
- No "reset window" menu item iter-1.
- `localStorage` precedence: if a user has resized the inspector before this
  ships, that value wins on next launch (so this isn't a regression for
  users who already dialed in their layout).

---

## Acceptance Criteria

### AC1–AC4: Maximize on launch

- **AC1** Cold launch with no persisted window state: window opens
  maximized within 200 ms of `WindowEvent::Created`. Verified via real
  Tauri-shell screenshot at the user's actual display resolution
  (≥1440 px wide).
- **AC2** Traffic-light controls (close / minimize / zoom) are visible
  in the maximized state. (NOT immersive fullscreen.)
- **AC3** On a 1440×900 display the maximized window fills the available
  area minus menu bar + Dock. On a 5120×2880 Studio Display it fills the
  same way (no fixed cap kicks in).
- **AC4** Tauri config key used is `"maximized": true` (verified in
  `src-tauri/tauri.conf.json` `app.windows[0]`).

### AC5–AC9: Proportional defaults

- **AC5** On a fresh install (no `localStorage`), at a maximized 2000-px
  viewport: left sidebar = 225 px ± 2, right inspector = 850 px ± 30
  (target: 42% × 2000 = 840), middle = remaining (~925 px ± 30). Verified
  via real-Tauri-shell screenshot.
- **AC6** At 1440 × 900 (MacBook Pro 14" maximized): sidebar = 225 px,
  inspector = clamp(560, 0.42 × 1440, 1100) = **604 px**, middle = 611
  px. (Inspector hits its floor + a bit, middle stays >480.)
- **AC7** At 2560 × 1440: sidebar = 225, inspector = clamp(560, 0.42 ×
  2560, 1100) = **1075 px**, middle = ~1260 px. (Inspector approaches
  ceiling, middle is generous.)
- **AC8** At 5120 × 2880 (Studio Display): sidebar = 225, inspector =
  **1100** (ceiling kicks in), middle = ~3795 px.
- **AC9** Pre-existing `localStorage['agent-viz.inspector.width']` value
  takes precedence over the proportional default (no regression for
  users who already resized).

### AC10–AC13: Min widths

- **AC10** OS-level: `tauri.conf.json` `minWidth = 1100`, `minHeight =
  700`. Verified by attempting to drag the window smaller than 1100 px
  on macOS — the window stops at 1100.
- **AC11** Left sidebar (`.left-pane`): never renders narrower than
  200 px. iter-1 is a hardcoded 225 px so this is automatic; the test
  asserts the computed `getBoundingClientRect().width >= 200`.
- **AC12** Middle column (`.center-pane`): `min-width: 480px` enforced
  via the `minmax(480px, 1fr)` track. Asserted via DOM measurement at
  the 1100-px window-min.
- **AC13** Right inspector (`.inspector`): `min-width:
  var(--inspector-w-min)` = 320 px (unchanged, already in
  `inspector.css`). Asserted via DOM measurement.

### AC14–AC17: Resize behavior

- **AC14** Drag OS window from 2000 px → 1400 px wide: sidebar stays
  225 px, inspector stays at its current value, middle absorbs the
  600-px delta until middle hits 480-px floor; *then* inspector starts
  shrinking; *then* OS resize stops at 1100 px.
- **AC15** Drag OS window from 1400 px → 2000 px wide: middle absorbs
  the 600-px delta. Side columns do not jump or resnap.
- **AC16** Drag inspector handle (existing behavior, regression check):
  inspector width changes; middle absorbs delta; sidebar untouched.
  `localStorage['agent-viz.inspector.width']` persists.
- **AC17** No "jumpy resnap" — measured by visual-regression Playwright
  test that snapshots the layout at 3 widths (1100, 1600, 2400) and
  asserts sidebar pixel width is identical across all three.

### AC18–AC19: Real-Tauri-shell hero (per memory `feedback_real_app_launch_qa`)

- **AC18** QA produces 3 hero screenshots from a **real Tauri shell
  launch** (not Playwright-with-mocks): the maximized window at
  1440×900, 1920×1080 (or actual user display), and a wide
  ≥2400×1440. Each filed as
  `docs/features/window-default-fullscreen/screenshots/hero-{N}-{w}x{h}.png`.
- **AC19** QA records a video of the user's launch flow: open app →
  see maximized window → drag inspector handle → drag OS window
  smaller. Filed as `videos/launch-and-resize.webm`.

### AC20–AC22: Regression guards (do not undo prior work)

- **AC20** `inspector-agent-conversation` resize behavior is preserved:
  drag handle hit area still 8 px, double-click still resets, keyboard
  resize still works. Regression test extends the existing
  `inspector-agent-conversation` Playwright spec.
- **AC21** No new IPC. `grep -r "tauri::command" src-tauri/src/` count
  must be unchanged.
- **AC22** No new `localStorage` keys. `grep -r "localStorage" src/`
  must show only the pre-existing `agent-viz.*` keys plus whatever was
  there before this feature.

---

## Out of Scope (iter-1)

- **Sidebar resize handle**. Iter-1 leaves the sidebar fixed at 225 px.
  Logged in OPEN-QUESTIONS as candidate for iter-2.
- **Workspace layout presets** (Triage / Replay / Inspect modes with
  different default proportions). Logged as `workspace-presets`
  candidate in roadmap Later.
- **Per-display proportional snapshots** (remember "wide-monitor
  proportions" vs "laptop proportions" separately). Iter-1 uses one
  global proportion; the next launch reuses the persisted inspector
  width regardless of which monitor.
- **"Reset window layout" menu item**. Out of scope.
- **Touch / trackpad pinch-to-resize** the inspector. Existing handle
  is mouse + keyboard only.
- **Sidebar collapse to icons-only rail**. Different feature.
- **Immersive fullscreen mode** (hide menu bar, traffic lights). The
  user's screenshot explicitly shows traffic lights — locked.

---

## Open Questions

See `OPEN-QUESTIONS.md`.

---

## Priority

**P0** — every launch is affected; ROI is "1 hour of dev removes 2 actions
× every launch × every user, forever". Coexists with the existing
parallel P0 set (replay-content-density, perf-monitoring, replay-node-graph
iter-3) — file overlap is minimal: only `tauri.conf.json` (no overlap),
`src/App.css:17` (only the grid line — no overlap with replay.css),
`src/replay/store.ts` (only `loadInspectorWidth` — no overlap with
selection / frame logic).

---

## Decisions logged (no user gate per harness rules)

1. **Maximize, not fullscreen** — user's screenshot shows traffic lights.
2. **Sidebar 225 px, not 317 px** — user said "比例按照这个图片里面的来";
   screenshot measures ~225.
3. **Inspector default = 42% clamped to [560, 1100]** — reproduces
   screenshot proportions, honors `inspector-agent-conversation`
   iter-4 readability ceiling.
4. **Side fixed, middle flex** on OS resize — macOS Mail / Notes /
   Finder convention; matches user's "缩放窗口的时候也按照比例来" because
   the inspector width itself was set proportionally at launch.
5. **No sidebar resize iter-1** — user mentioned "左侧边栏有一个最小窗口
   宽度", which only matters if the sidebar is resizable. We interpret
   as "sidebar must not collapse below the readable floor", which
   iter-1 satisfies via fixed 225 px > 200-px floor. Sidebar resize
   handle deferred to iter-2.
6. **Window min = 1100 × 700**, not the existing 1200 × 800. The
   smaller min is needed because the *new* layout (225 + 480 + 320 + 16
   = 1041) fits in a tighter envelope than the old 317 + arbitrary +
   480 layout did.
