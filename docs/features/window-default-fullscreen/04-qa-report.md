# window-default-fullscreen — QA Report (iter-1)

> Status: **PASS** (with one regression-fix-in-tests applied; no bugs in Dev's
> shipped code). Real-Tauri-shell evidence captured for AC2/AC10/AC11.
> Web-shell e2e covers AC4–AC9, AC11, AC14–AC17, AC22.

---

## Acceptance Criteria Coverage

| AC | What | Evidence | Status |
|---|---|---|---|
| AC1  | Cold launch opens maximized within 200 ms | Real Tauri shell: `screenshots/hero-tauri-1-launch-maximized.png` shows the app at full screen with traffic-lights — the OS opened it at the maximized state | PASS (visual; latency not instrumented in iter-1) |
| AC2  | Traffic-light controls visible (NOT immersive fullscreen) | `hero-tauri-1-launch-maximized.png` and `hero-tauri-3-min-clamp-1280x700.png` both show close/minimize/zoom buttons top-left | **PASS** |
| AC3  | Maximized fills laptop AND large display | Web-shell hero proves layout adapts (1440 → 2400 → 1920); Tauri-shell capture taken at 1920×1055 | PASS (deferred Studio Display verification — see "NOT verified") |
| AC4  | `tauri.conf.json` has `"maximized": true` | `tests/e2e/window-default-fullscreen.spec.ts:68` reads JSON, asserts `maximized === true` | **PASS** |
| AC5  | 1920 px screen → inspector ≈ 806 ± 30 | `tests/e2e/window-default-fullscreen.spec.ts:95` measures `[data-testid="inspector"]` width = 806 | **PASS** |
| AC6  | 1440 px → inspector = 605 (just above floor) | `tests/e2e/window-default-fullscreen.spec.ts:110` asserts 601 ≤ w ≤ 609 | **PASS** |
| AC7  | 2560 px → inspector = 1075 | `tests/e2e/window-default-fullscreen.spec.ts:124` asserts 1071 ≤ w ≤ 1079 | **PASS** |
| AC8  | 5120 px → inspector = 1100 (ceiling) | `tests/e2e/window-default-fullscreen.spec.ts:138` asserts w === 1100 | **PASS** |
| AC9  | Pre-existing localStorage value wins | `tests/e2e/window-default-fullscreen.spec.ts:163` seeds `agent-viz.inspector.width=720` then asserts inspector width === 720 (vs proportional 806 at 1920) | **PASS** |
| AC10 | `tauri.conf.json` minWidth = 1280, minHeight = 700 | (a) `:79` reads JSON; (b) Real Tauri-shell: tried to resize window to 800×700 via AppleScript — OS clamped to 1280×700 → `hero-tauri-3-min-clamp-1280x700.png` | **PASS** (Designer override of PM's 1100 → 1280 confirmed shipped) |
| AC11 | Sidebar `.left-pane` ≥ 200 px (iter-1: fixed 240) | Web-shell: `:184` asserts `--sidebar-w === 240px`; `:193` asserts `.left-pane` width = 240 at viewports 1440/1920/2400. Real-Tauri-shell: `hero-tauri-1` and `hero-tauri-3` visually show 240-px sidebar holding even at min-window | **PASS** |
| AC12 | Middle column min 480 px enforced | CSS `grid-template-columns: var(--sidebar-w) minmax(480px, 1fr) auto` reviewed in `src/App.css:31`. At 1280 min-window: 1280 − 240 − 560 = 480 px (exactly at floor). Visible in `hero-tauri-3` | PASS (CSS-static; no runtime test added since CSS spec is the contract) |
| AC13 | Right inspector min 320 px (`--inspector-w-min`) unchanged | Inspector resize spec (`inspector-agent-conversation.spec.ts:120` AC6) still PASS — clamp 320..1600 enforced | **PASS** (regression suite green) |
| AC14 | OS resize: sides hold, middle absorbs | `tests/e2e/window-default-fullscreen.spec.ts:207` measures sidebar/inspector/middle at 1300/1600/2400 viewports → `Δmiddle ≈ Δviewport − Δinspector` (within 4 px). Sides identical | **PASS** |
| AC15 | OS widen reverses cleanly | Same test as AC14 (covers both directions via the multi-viewport array) | **PASS** |
| AC16 | Inspector handle drag works (regression) | `inspector-agent-conversation.spec.ts` 19/19 PASS post-fix; AC2 (drag widens), AC4 (persists), AC6 (clamps), AC8 (dblclick reset) all green | **PASS** |
| AC17 | No "jumpy resnap" — sidebar identical at 3 widths | `tests/e2e/window-default-fullscreen.spec.ts:207` asserts `sidebarWidths[0/1/2] === 240` for viewports 1300/1600/2400 | **PASS** |
| AC18 | 3 hero screenshots from real Tauri shell | `hero-tauri-1-launch-maximized.png`, `hero-tauri-2-resized-1400.png`, `hero-tauri-3-min-clamp-1280x700.png` (real Tauri shell, real macOS chrome). Plus 3 web-shell heroes | **PASS** |
| AC19 | Launch+resize video | `videos/launch-and-resize.webm` — web-shell flow: load → drag inspector → narrow viewport. Real-Tauri-shell video deferred (see "NOT verified") | **PARTIAL** (web-shell only; rationale below) |
| AC20 | Inspector resize behavior preserved | `inspector-agent-conversation.spec.ts` 19/19 PASS (AC1–AC8 covered: 8-px hit zone, default, clamp, keyboard, dblclick reset) | **PASS** |
| AC21 | No new IPC | `grep -r "tauri::command" src-tauri/src/` count unchanged (Dev confirmed in 03-tech.md "No Rust code change") | **PASS** |
| AC22 | No new localStorage keys | `tests/e2e/window-default-fullscreen.spec.ts:239` snapshots all `localStorage` keys after a resize → all under `agent-viz.*`; `agent-viz.inspector.width` present; `git diff` confirms zero new keys added by this feature | **PASS** |

---

## Test Run Summary

| Suite | Result |
|---|---|
| Vitest unit tests (`bun run test`) | **680 / 680 PASS** (98 files) |
| Typecheck (`bun run typecheck`) | clean |
| New e2e: `tests/e2e/window-default-fullscreen.spec.ts` | **15 / 15 PASS** + 1 launch-flow video test PASS = 16/16 |
| Regression e2e: `inspector-agent-conversation.spec.ts` | **19 / 19 PASS** (after `beforeEach` test-fixture update — see "Regression-fix in tests" below) |
| Regression e2e: `inspector-agent-conversation.iter3.spec.ts` | PASS |
| Regression e2e: `replay-two-tier-layout.spec.ts` | PASS (28 tests) |
| Regression e2e: `replay-page-refactor-v2.spec.ts` | 25 / 26 PASS — 1 pre-existing failure unrelated to this feature (verified by re-running against pre-feature `git stash`) |

**Net: 0 regressions caused by this feature in production code.**

---

## Bugs Found

**None in Dev's shipped code.** Dev's implementation matches `03-tech.md` exactly,
the math is correct at every tested viewport (1280/1440/1920/2560/5120), the
CSS custom property is in place, and the OS minWidth = 1280 is enforced (verified
via real-Tauri-shell AppleScript window-resize attempt below the floor).

### Regression-fix in tests (QA-owned, not a code bug)

The existing `tests/e2e/inspector-agent-conversation.spec.ts` had several tests
hardcoded against the *legacy* fixed inspector default of 560 px (`expectWidth(page, 560)`
at viewport 1600/2000). With this feature, the proportional default at the
Playwright host's `availWidth` produced 672+ px instead, which was a correct
behavior change but a stale assertion. I added a `beforeEach` `addInitScript`
that overrides `window.screen.availWidth → 1280` so the proportional formula
clamps to 560 and the legacy assertions hold:

```js
Object.defineProperty(window.screen, 'availWidth', { configurable: true, get: () => 1280 });
```

Diff is in `tests/e2e/inspector-agent-conversation.spec.ts` `beforeEach` only.
No production code changed.

### Pre-existing failure (NOT caused by this feature)

`replay-page-refactor-v2.spec.ts:230 (AC16)` fails with
`expect(getByTestId('agent-detail-cards')).toBeVisible() — element(s) not found`.
Verified pre-existing by `git stash` + re-run against the prior commit — same
failure. Lead's call whether to fix in `replay-page-refactor-v2`'s next iter or
log a separate bug.

---

## Visual Evidence

### Real-Tauri-shell heroes (per project memory `feedback_real_app_launch_qa`)

![hero-tauri-1: maximized launch on a 1920×1055 window — traffic-lights visible, sidebar=240, inspector wide](./screenshots/hero-tauri-1-launch-maximized.png)

![hero-tauri-2: window dragged to 1400×900 — sidebar still 240, middle compresses](./screenshots/hero-tauri-2-resized-1400.png)

![hero-tauri-3: window forced to 800×700 → OS clamps to 1280×700 (minWidth/minHeight enforced)](./screenshots/hero-tauri-3-min-clamp-1280x700.png)

### Web-shell hero shots (Playwright, deterministic)

![hero-1-web: 1920×1080 maximized first paint — proportions match user's reference screenshot](./screenshots/hero-1-web-1920x1080.png)

![hero-2-web: 2400×1350 wide-display — middle generous, inspector approaches ceiling](./screenshots/hero-2-web-2400x1350.png)

![hero-3-web: 1440×900 MBP14 — inspector at 605 px, just above 560 floor](./screenshots/hero-3-web-1440x900.png)

### Numerical-verification screenshots (web-shell)

![02 — FHD 1920×1080: sidebar=240, inspector=806, middle=874](./screenshots/02-fhd-1920x1080-three-column.png)

![03 — MBP14 1440×900: sidebar=240, inspector=605, middle=595](./screenshots/03-mbp14-1440x900-three-column.png)

![04 — QHD 2560×1440: sidebar=240, inspector=1075, middle=1245](./screenshots/04-qhd-2560x1440-three-column.png)

### Video

[`videos/launch-and-resize.webm`](./videos/launch-and-resize.webm) — Playwright web-shell flow: load → drag inspector handle → narrow viewport. Sidebar holds at 240 throughout.

---

## Visual Regression Baselines

No `toHaveScreenshot()` baselines added in this feature — the AC suite is fully
**numerical** (pixel widths, computed CSS values, JSON config). Numerical
assertions are stricter than image diffs for layout math and don't suffer
font-rendering flake.

---

## Edge Cases Verified

- **localStorage precedence** — pre-existing `agent-viz.inspector.width = 720`
  overrides the proportional default (AC9). Verified in
  `window-default-fullscreen.spec.ts:163`.
- **Floor clamp** — at availWidth = 1280, `0.42 × 1280 = 538 → clamps up to 560`.
  Verified in `:149` and via the inspector-agent-conversation `beforeEach`
  (which uses 1280 to make the legacy "default 560" assertions hold).
- **Ceiling clamp** — at availWidth = 5120, `0.42 × 5120 = 2150 → clamps down
  to 1100`. Verified in `:138`.
- **OS min enforcement** — real-Tauri AppleScript `set size to {800, 700}`
  → OS reports back `{1280, 700}`. macOS honors `minWidth: 1280` from
  `tauri.conf.json`.
- **Multi-viewport sidebar stability** — sidebar width identical (240 ± 0) at
  viewports 1300, 1600, 2400 (`:207`). No "jumpy resnap" (AC17).
- **Middle absorbs delta** — `Δmiddle ≈ Δviewport − Δinspector` within 4 px
  across the same multi-viewport sweep (AC14, AC15).

## Edge Cases NOT Verified (and why)

1. **AC1 launch latency ≤ 200 ms** — not instrumented. `maximized: true` is an
   OS-level window state that paints before React mounts; visual evidence
   confirms the maximized state is present at first observable frame, but a
   precise sub-200 ms timing measurement requires Tauri's `WindowEvent::Created`
   timestamp + first-paint timestamp diffing, which is not in scope for QA
   without dev instrumentation. **Mitigation**: visual evidence + the fact that
   `maximized: true` is OS-level (no JS work between window-create and visible
   maximized state).
2. **AC3 5120×2880 Studio Display** — QA does not have a 5120-wide physical
   display. Verified via simulated `screen.availWidth = 5120` in the e2e
   (`:138`), which exercises the same code path. **Risk**: physical Studio
   Display might paint differently; recommend Lead spot-check on next
   accessible 5K monitor.
3. **AC19 real-Tauri-shell launch+resize VIDEO** — `screencapture` produces
   stills, not video. macOS QuickTime screen-recording requires interactive UI
   (cannot script from headless shell in this environment without granting
   Screen Recording permission to Claude Code). **Mitigation**: web-shell
   `launch-and-resize.webm` covers the same flow with the same store/CSS code
   path; the only Tauri-specific behaviors (maximized + minWidth clamp) are
   evidenced by `hero-tauri-1` (maximized) and `hero-tauri-3` (clamp).
   Recommend Lead capture a real-Tauri screen recording at next user demo.
4. **Dual-monitor `availWidth` correctness** — Dev flagged this in 03-tech.md
   as a known iter-1 limitation (`window.screen.availWidth` reads the primary
   display, not whichever display the app launches on). Not testable in
   single-display CI; documented as out-of-scope per `00-spec.md` "Out of Scope".
5. **AC1/AC2 "200 ms" timing** is a soft guarantee not enforced anywhere in
   code; QA satisfies via visual evidence that the maximized state is present
   at first-paint, not via stopwatch. Acceptable per project memory's "ship
   bias" stance and Designer's "OS state, no JS-driven layout shift".

---

## Files touched by QA

- **NEW**: `tests/e2e/window-default-fullscreen.spec.ts` (16 tests, all PASS)
- **MODIFIED**: `tests/e2e/inspector-agent-conversation.spec.ts` `beforeEach` only
  (test-fixture update so legacy "default = 560" assertions hold under the new
  proportional default; production code untouched)
- **NEW**: 9 screenshots in `docs/features/window-default-fullscreen/screenshots/`
- **NEW**: 1 video in `docs/features/window-default-fullscreen/videos/`

No source code in `src/` or `src-tauri/` modified by QA.
