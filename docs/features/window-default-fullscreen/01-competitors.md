# window-default-fullscreen — Competitive Analysis

> 7 references analyzed. The pattern is well-trodden — there's no novel
> primitive to invent here. The differentiation question is whether we
> can ship the *baseline expectation* (open-maximized, sane proportions,
> non-jumpy resize) that several of these competitors actively fail at.

---

## 1. Apple Mail.app (macOS native)

- **URL**: https://support.apple.com/guide/mail/welcome/mac
- **Reference behavior reports**:
  https://www.reddit.com/r/MacOS/comments/1igucg6/tip_on_retaining_column_widths_in_mail_app/ ·
  https://discussions.apple.com/thread/255524372

**Three-column layout**: sidebar (mailbox tree) + message list + message
preview.

**Default behavior**: opens at last-used size. Sidebar ~200 pt, message
list ~340 pt, preview flex.

**What they do well**:
- Native window state restore (last-used size + position).
- Side columns hold their widths on OS resize; preview flexes. Exactly
  the convention we want.

**What they do badly**:
- **Custom column widths do not persist reliably across mailbox switches**
  — multiple Apple Discussions threads confirm this is a regression.
  Users have built Keyboard Maestro workarounds.
- No way to set a default sidebar width — only "Reset" via View menu.

**Lesson**: even Apple ships this badly. Persistence + sane defaults is a
moat, not table stakes.

---

## 2. VS Code (Electron)

- **URL**: https://code.visualstudio.com/docs/configure/custom-layout
- **Issues**:
  https://github.com/microsoft/vscode/issues/89721 (decrease minimum
  window size) ·
  https://github.com/microsoft/vscode/issues/158603 (sidebar
  defaultWidth not configurable)

**Layout**: activity bar + primary sidebar + editor + secondary sidebar +
panel. Effectively 3-5 columns.

**Default behavior**: opens at last-used dimensions; new windows obey
`window.newWindowDimensions` (`default | inherit | maximized | fullscreen`).

**What they do well**:
- `window.newWindowDimensions: "maximized"` is a one-liner setting. Power
  users can pick.
- Sidebar drag-handle is wide and discoverable.
- Min-window-width is enforced at the OS level.

**What they do badly**:
- **Sidebar default width is not user-configurable** (#158603, open
  since 2022). Users have to drag every new install.
- **Auto-resize sidebar bug** (#89721 + Reddit) when small windows are
  used — sidebar grows the window unexpectedly.
- Min-window-width is too large for some users (#89721).

**Lesson**: ship the "open maximized" toggle as the *default*, not as a
hidden setting. We can also offer a configurable sidebar default later.

---

## 3. Cursor IDE (VS Code fork + agent panel)

- **URL**: https://forum.cursor.com/
- **References**:
  https://forum.cursor.com/t/allow-configurable-minimum-width-for-the-right-sidebar/156036 ·
  https://forum.cursor.com/t/right-sidebar-chat-can-no-longer-be-resized-to-its-previous-minimum-width-after-latest-update/155981 ·
  https://forum.cursor.com/t/agent-window-frame-not-resizing-width/155797

**Layout**: VS Code base + a right Composer/Chat panel that's the agent
inspector — exactly our `<Inspector>` analog.

**Default behavior**: VS Code base — opens at last-used. Right panel
default width is broken across recent updates (multiple regression
reports).

**What they do well**:
- Right panel exists; it's recognized as the agent's home.
- Resize handle is roughly Apple HIG-compliant.

**What they do badly**:
- **Right panel min-width is not configurable** (forum thread 156036,
  open). Users want it narrower; Cursor caps it.
- **Resize regressions ship** (forum 155981) — every few releases the
  min/max changes silently.
- **No proportional default** — opens at a fixed width regardless of
  display size, which is exactly the failure mode we are fixing.

**Lesson**: this is our closest analog product (agent inspector + main
content). Cursor is a cautionary tale: if you don't define proportional
defaults + min/max as a *spec*, every update will regress them.

---

## 4. Linear desktop (Electron)

- **URL**: https://linear.app/docs/display-options ·
  https://linear.app/docs/linear-asks

**Layout**: left sidebar (workspace tree) + main view + (optional) right
detail panel for the selected issue.

**Default behavior**: opens at last-used. Sidebar ~240 px default, detail
panel ~440 px default.

**What they do well**:
- "Set as default" for view layout — power-user persistence per workspace.
- Detail panel slides in/out crisply; resize is smooth, no jumpy resnap.
- Side fixed, middle flex on OS resize.

**What they do badly**:
- No documented default width spec — everything is "last-used".
- No way to reset to factory layout.

**Lesson**: Linear nails the resize-feel. Their detail panel is the
analog to our `<Inspector>` and behaves correctly.

---

## 5. Slack desktop (Electron)

- **URL**: https://slack.com/help/articles/41214514885907-Use-simplified-layout-mode-in-Slack
- **Bug ref**:
  https://www.reddit.com/r/Slack/comments/1r7z8pe/since_slack_v44892_i_no_longer_can_resize_my/

**Layout**: rail (workspace icons) + sidebar (channels) + main message
column + (optional) thread/profile panel.

**Default behavior**: opens at last-used. Rail fixed, sidebar ~260 px,
main flex, thread panel ~400 px.

**What they do well**:
- "Simplified layout mode" — toggle between multi-column and single-pane.
  This is the workspace-preset pattern we logged as iter-2.
- Side columns hold widths.

**What they do badly**:
- **v4.48.92 shipped a regression that broke window resize entirely**
  (Reddit thread). Confidence in their layout testing is low — same
  reason we mandate visual-regression baselines.

**Lesson**: simplified layout mode is the right north-star for our
workspace-preset follow-up. For iter-1 we just need to not regress
resize.

---

## 6. Apple HIG / SwiftUI `NavigationSplitView` (the standard)

- **URL**: https://msena.com/posts/three-column-swiftui-macos/
- **Apple HIG**: https://developer.apple.com/design/human-interface-guidelines/

**Layout**: 3-column NavigationSplitView is Apple's blessed pattern for
the exact layout we have.

**Recommended widths** (from SwiftUI defaults & Xcode/Sketch/Keynote):

| Column | min | ideal | max |
|---|---|---|---|
| Sidebar (Navigator) | 200 | 240 | 400 |
| Content (Editor) | 400 | 600 | — |
| Inspector | 200 | 280 | 400 |

**What they do well**:
- The `min/ideal/max` triplet on each column is the right primitive.
- Middle column has `ideal` only (no max) — it absorbs delta.
- Apple HIG bakes in the convention.

**What they do badly**:
- The 280-ideal / 400-max inspector is too narrow for our use case
  (agent conversation transcripts at 12-px monospace wrap badly under
  ~560 px — exactly why `inspector-agent-conversation` raised our
  ceiling to 1600).

**Lesson**: HIG is the floor, not the spec. Our inspector ideal is
~850 px (much wider than HIG's 280) because *agent conversations are
not metadata inspectors* — they're terminal-like scrollback that needs
real width.

---

## 7. Tauri 2 native window config (the implementation primitive)

- **URL**: https://v2.tauri.app/reference/config/

**The spec**: `app.windows[].maximized` / `fullscreen` / `width` / `height`
/ `minWidth` / `minHeight` are first-class.

**What it does well**:
- One JSON line (`"maximized": true`) does what 50 lines of Electron
  code does in VS Code.
- No bundled JS overhead at boot.

**What it does badly**:
- No "minimum logical width relative to screen" — only absolute pixels.
- No "open at 80% of available screen" shortcut. We have to compute
  proportional inspector width in JS at first paint (which we already
  do anyway via `loadInspectorWidth`).

**Lesson**: Tauri's native config is sufficient for B1 (maximized) +
B3 (min widths). The proportional inspector default (B2) lives in JS
because it depends on the actual viewport width at mount time.

---

## Comparison Table

| Capability | Mail | VSCode | Cursor | Linear | Slack | HIG | **Us iter-1** |
|---|---|---|---|---|---|---|---|
| Open maximized by default | ✗ (last-used) | optional | ✗ | ✗ | ✗ | n/a | ✅ |
| Three-column layout | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Configurable sidebar default width | ✗ | ✗ #158603 | ✗ | partial | ✗ | ✅ ideal | ✅ (via spec, no UI) |
| Configurable inspector default width | n/a | ✗ | ✗ #156036 | ✗ | ✗ | ✅ ideal | ✅ (proportional, in JS) |
| Min-width on each column | partial | ✅ | partial | ✅ | ✅ | ✅ | ✅ |
| Min-width on OS window | ✅ | ✅ #89721 | ✅ | ✅ | ✅ | n/a | ✅ |
| Side fixed, middle flex on OS resize | ✅ | ✅ | partial | ✅ | ✅ | ✅ | ✅ |
| Inspector width persistence | ✗ | ✅ | ✅ | partial | ✅ | n/a | ✅ (pre-existing) |
| Proportional defaults at first launch | ✗ | ✗ | ✗ | ✗ | ✗ | ✅ ideal | ✅ |
| Workspace layout presets | ✗ | partial | ✗ | partial | ✅ simplified | ✗ | ✗ → iter-2 |

---

## Differentiation (3 sentences)

iter-1's contribution is **shipping the macOS-native baseline that VS
Code, Cursor, Mail, Slack, and Linear all partially fail at**: the app
opens maximized, side columns reproduce the user's screenshot
proportions on every display size from 1440 → 5120 wide, and OS resize
holds fixed-side / flex-middle rhythm with no jumpy resnap. Our
proportional-inspector-default-on-first-launch (clamp(560, 0.42 ×
viewport, 1100)) is *not* in any competitor — they all open at a fixed
last-used width regardless of the current display, which means a user
who docks a laptop to a Studio Display gets a 480-px inspector on a
5120-px screen. The 10× version is workspace presets (Slack's
"simplified layout" + Linear's per-view "Set as default") — we log it
as iter-2 follow-up.

---

## Risks / things this analysis revealed

- **Cursor's repeated regressions** (forum threads 155981, 156036,
  155797) prove that ad-hoc resize logic decays fast. We must treat the
  proportions as a *spec with visual-regression tests* (AC17), not as
  a "designer feel".
- **VS Code #89721's auto-resize bug** is a warning that min-width
  enforcement at the *DOM level only* (not OS level) lets the window
  grow itself unexpectedly. We enforce both: `tauri.conf.json
  minWidth: 1100` + CSS `minmax(480px, 1fr)`.
- **Apple Mail's persistence regression** is a warning that even
  "trivial" persistence breaks. iter-1 introduces zero new persistence
  surface — we lean on the pre-existing `agent-viz.inspector.width`
  key. If we ever add a sidebar resize handle (iter-2), we need a
  visual-regression baseline for it from day one.

---

## Sources

- [Apple Mail column-layout regression (Reddit)](https://www.reddit.com/r/MacOS/comments/1igucg6/tip_on_retaining_column_widths_in_mail_app/)
- [Apple Mail no longer keeps column widths (Apple Discussions)](https://discussions.apple.com/thread/255524372)
- [Mail Column Layout (Apple Support)](https://support.apple.com/en-is/guide/mail/mlhlc18e666f/mac)
- [VS Code Custom Layout docs](https://code.visualstudio.com/docs/configure/custom-layout)
- [VS Code #89721 — decrease minimum window size](https://github.com/microsoft/vscode/issues/89721)
- [VS Code #158603 — Sidebar defaultWidth not configurable](https://github.com/microsoft/vscode/issues/158603)
- [Cursor — Allow configurable min width for right sidebar](https://forum.cursor.com/t/allow-configurable-minimum-width-for-the-right-sidebar/156036)
- [Cursor — Right sidebar resize regression](https://forum.cursor.com/t/right-sidebar-chat-can-no-longer-be-resized-to-its-previous-minimum-width-after-latest-update/155981)
- [Cursor — Agent window frame not resizing width](https://forum.cursor.com/t/agent-window-frame-not-resizing-width/155797)
- [Linear Display Options](https://linear.app/docs/display-options)
- [Slack — Simplified layout mode](https://slack.com/help/articles/41214514885907-Use-simplified-layout-mode-in-Slack)
- [Slack v4.48.92 resize regression (Reddit)](https://www.reddit.com/r/Slack/comments/1r7z8pe/since_slack_v44892_i_no_longer_can_resize_my/)
- [Three Column Editors in SwiftUI on macOS — Michael Sena](https://msena.com/posts/three-column-swiftui-macos/)
- [Tauri 2 Config Reference](https://v2.tauri.app/reference/config/)
