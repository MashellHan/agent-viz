# OPEN-QUESTIONS — window-default-fullscreen iter-1

PM has pre-called all calls so the pipeline can flow. Items below are for
Designer / Dev to confirm or push back during their phases.

---

## Q-DESIGN-1: Sidebar exact pixel width — 225 vs 240 vs 260?

The user's screenshot measures ~225 px. Apple HIG ideal is 240. Linear
uses ~240. iter-1 spec locks **225** to literally reproduce the user's
screenshot. Designer: verify against `MainAgentTier` / `SubAgentsTier`
at the new 225-px sidebar — does the session row at 225 px still pass
the AC11 200-px readability floor with the existing midEllipsize(38)?

**Pre-call**: 225 px. If Designer pushes back with a measurement showing
a session-row truncation regression, raise to 240.

---

## Q-DESIGN-2: Inspector proportional formula — 42% vs 40% vs "match
screenshot exactly"?

iter-1 spec uses `clamp(560, 0.42 × viewport, 1100)`. Screenshot shows
850 / 2000 = 42.5%. Designer: validate at 1440 / 1920 / 2560 / 5120
that the resulting inspector width feels right (not "too narrow on
laptop" or "too wide on Studio Display").

**Pre-call**: 42%. If Designer's eye says 40% reads better at MacBook
14" maximized, drop to 40.

---

## Q-DEV-1: When does `loadInspectorWidth` run vs the first paint?

`src/replay/store.ts:62` `loadInspectorWidth()` is called at module-init
time, which is before React mounts and *probably* before
`window.innerWidth` is reliable for our maximized window. Two options:

- (a) Compute the proportional default lazily on first `<Inspector>`
  mount, using `useLayoutEffect` to read `window.innerWidth`.
- (b) Compute at module init using `window.screen.availWidth`
  (available before any DOM is up; refers to the screen, not the
  window).

**Pre-call**: (b). On a Tauri shell with `maximized: true`, the
window-on-launch ≈ `window.screen.availWidth`, so this is correct *and*
avoids a layout-shift flicker. Dev: verify on dual-monitor setups
where `availWidth` could refer to the wrong screen.

---

## Q-DEV-2: What if user already has `localStorage['agent-viz.inspector.width']`?

iter-1 says pre-existing values win. But what if their value (560,
default) is the *old* default and we shipped this assuming they'd get
the new 0.42 × viewport? Two options:

- (a) Always honor pre-existing localStorage. Net effect: this feature
  is a no-op for current users until they clear storage. Acceptable
  iter-1.
- (b) Migration: if `localStorage` value === old default (560), treat
  as "never customized" and apply the new proportional default.

**Pre-call**: (a). Conservative, no migration risk. Document in Dev's
03-tech.md that current dogfood users may need to clear storage to
see the new default — log as a known acceptable iter-1 limitation.

---

## Q-DEV-3: Window-min 1100 vs current 1200 — any breakage?

Current min is 1200. We're lowering to 1100. Anything in the codebase
that assumes ≥1200? Quick grep on `1200|min-width: 12` should turn up
nothing, but Dev confirms during 03-tech.

**Pre-call**: lower to 1100. Re-raise only if grep finds an assumption.

---

## Q-LEAD-1: Should this iter-2 add a sidebar resize handle?

Out of scope for iter-1 per spec. But the user mentioned "左侧边栏有一
个最小窗口宽度" which only matters if the sidebar can be resized. If
the user *meant* "the sidebar must be resizable, with a min width",
iter-2 needs to add the handle.

**Pre-call**: iter-1 ships fixed 225 px. Lead checks with user during
the next daily review whether iter-2 (sidebar resize handle) is wanted.

---

## Q-FUTURE-1: Workspace layout presets (10× version)

Slack ships "simplified layout" toggle; Linear ships per-view "Set as
default". Both are workspace-preset patterns. For agent-viz, the
analog is "Triage layout" (wide sidebar, narrow inspector) vs "Replay
layout" (current 225 / flex / 850) vs "Inspect layout" (narrow
sidebar, hidden middle, max inspector). Logged for roadmap Later as
`workspace-presets`.

Not blocking iter-1.
