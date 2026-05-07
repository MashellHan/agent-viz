# window-default-fullscreen — Review (iter-1)

## Verdict
**APPROVE_WITH_NITS**

Ship it. The implementation is small, honest, and well-documented. The
Designer override of PM (sidebar 225→240, window-min 1100→1280) is reflected
in code, tests, and QA evidence. No blockers. Three minor nits below — none
worth holding the merge.

---

## Blocking issues
None.

---

## Non-blocking nits

1. **`computeInspectorDefault` defensive branch is slightly redundant.**
   In `src/inspector/computeInspectorDefault.ts:28`:
   ```ts
   if (!Number.isFinite(viewportWidth) || Number.isNaN(viewportWidth)) {
   ```
   `Number.isFinite(NaN)` is already `false`, so the `Number.isNaN(...)`
   disjunct never fires. Drop it for clarity, or keep with a one-line
   comment ("belt-and-braces") — either is fine. Comment on line 26 says
   "NaN propagates through arithmetic" which is the *real* reason; the
   `isNaN` check is redundant defense. Cosmetic; fix in next inspector
   touch.

2. **Tauri fallback `width/height` was bumped from 800×600 → 1600×1000**
   in the same diff (not called out in `03-tech.md`'s "Files Changed"
   bullet for `tauri.conf.json`). The change is correct (fallback should
   exceed the new 1280×700 min), but the doc only mentions `maximized: true`
   and the min keys. Minor doc-vs-diff drift; harmless because the new
   numbers are sane and the spec/Designer never specified a fallback size.
   Suggest a one-line addendum to `03-tech.md` "Files Changed" so future
   archeology lines up.

3. **`computeInspectorDefault` location**: `src/inspector/` is reasonable
   and matches the existing pattern (`src/inspector/Inspector.tsx`,
   `src/inspector/inspector.css`). However, it is consumed only from
   `src/replay/store.ts`, which means `src/replay/` now imports from
   `src/inspector/` for a width formula. Acceptable — the inspector is
   the *thing being sized* — but worth a future eye if `src/replay/` and
   `src/inspector/` start growing more cross-imports. No action.

---

## Spec ↔ Implementation alignment

| Item | Spec / Designer-binding | Code | OK |
|---|---|---|---|
| Sidebar width | 240 px (Designer override of PM 225) | `--sidebar-w: 240px` declared on `:root`, used in grid template | ✔ |
| Window min | 1280 × 700 (Designer override of PM 1100) | `tauri.conf.json` `minWidth: 1280, minHeight: 700` | ✔ |
| Maximized launch | `"maximized": true` Tauri JSON key | Present | ✔ |
| Inspector first-paint | clamp(560, 0.42 × availWidth, 1100) | `computeInspectorDefault` exact match | ✔ |
| Middle floor | 480 px | `minmax(480px, 1fr)` in grid template | ✔ |
| localStorage wins | Pre-existing user value preserved | `loadInspectorWidth` checks localStorage first | ✔ |
| `--inspector-w-min` 320 post-drag floor | Unchanged | `INSPECTOR_WIDTH_MIN = 320` untouched | ✔ |
| No new IPC | AC21 | Confirmed — only `tauri.conf.json` JSON edits, no Rust | ✔ |
| No new localStorage keys | AC22 | Confirmed via diff | ✔ |
| CSS custom property pre-declared for iter-2 handle | Designer requested | `--sidebar-w` declared and consumed | ✔ |

No drift. Every binding number matches.

---

## Design system compliance

- Sidebar 240 px aligns with `DESIGN-SYSTEM.md:908`. Designer made this
  the binding choice and Dev shipped it. **Compliant.**
- No new tokens introduced (Designer explicitly stated this in
  02-design.md "Visual treatment summary"). Verified: zero diff lines in
  `docs/DESIGN-SYSTEM.md` from this feature.
- The 560 / 1100 inspector clamp bounds inherit from
  `inspector-agent-conversation` iter-4 — correctly cited in the new
  util's JSDoc and store comments. **Compliant.**

---

## Architecture impact

- No change to `ARCHITECTURE.md` warranted (Dev correctly self-assessed
  this in 03-tech.md "Architectural notes").
- `computeInspectorDefault` is a pure util with no I/O — fits the existing
  `subtitle.ts`/`kindVerbs.ts` pure-function pattern. Co-location under
  `src/inspector/` is reasonable (see Nit 3 above for the only quibble).
- No new IPC, no new Tauri commands, no new persistence keys. The only
  Tauri-shell behavior added is one declarative JSON key (`maximized: true`)
  + two min-dim keys. **Lowest-risk Tauri change shape.**

---

## Test quality assessment

**`tests/inspector.computeInspectorDefault.test.ts` (7 cases):** meaningful
coverage — boundary at floor (1000, 0), boundary at ceiling (5120, 10000),
mid-range proportional sweet spots (1440/1920/2560), defensive (NaN /
Infinity / negative). Numbers are taken verbatim from the design verification
table — direct spec ↔ test linkage. Not coverage inflation.

**`tests/e2e/window-default-fullscreen.spec.ts`:** 16 tests covering ACs
4–17 / 22 with numerical assertions (computed widths, JSON config reads,
multi-viewport sweeps). The AC17 "no jumpy resnap" test (asserts sidebar
identical at 3 widths) is a particularly good honest test — it would catch
a regression where someone re-introduces a percentage-based sidebar.

**QA's test-fixture update to `inspector-agent-conversation.spec.ts`:**
Reviewed the diff. The `addInitScript` overrides `window.screen.availWidth →
1280` so the proportional formula clamps to 560 and the legacy "default 560"
assertions in that suite remain meaningful. The inline comment correctly
documents *why* localStorage is NOT cleared (AC4/AC6 reload-and-persist
tests need the seeded value to survive). This is the right surgical fix —
it preserves the original test intent without weakening it. **Not a code
bug masked as a test fix.**

**Real-Tauri-shell evidence:** `hero-tauri-3-min-clamp-1280x700.png`
(OS-enforced 1280 floor via AppleScript resize-below-min) is the strongest
piece of evidence in the report — it proves the Designer-binding 1280
number is honored by macOS at the OS level, not just declared in JSON.

---

## Coexistence with recently-shipped features

- **`inspector-agent-conversation` (commit 5d3fe1d)**: 19/19 e2e PASS after
  test-fixture update. Production code path for resize/persist/clamp
  unchanged. The 320 post-drag floor (`--inspector-w-min`) is untouched,
  the 560/1100 clamp bounds for first-paint are sourced from this feature
  by reference. ✔
- **`replay-content-density` (commit 977ab43)**: Not in the diff
  surface. CSS changes are limited to `src/App.css` grid line + new
  `:root` custom property; density tokens live elsewhere. No conflict. ✔
- **`flow-live-activity` (commit 18b8189)**: Working tree shows other
  modified files from that pipeline (already merged). The
  `window-default-fullscreen` diff does not touch any of those files.
  No interaction. ✔

---

## Honesty check on Dev's "Known Limitations"

Cross-checked against actual code. Dev correctly listed:
1. ✔ No localStorage migration (matches code: localStorage path runs first
   without rewriting).
2. ✔ Dual-monitor `availWidth` reads primary display (matches `window.screen.availWidth` use).
3. ✔ No sidebar resize handle in iter-1 (matches `--sidebar-w` literal,
   no handle component).
4. ✔ Three pre-existing 880-px e2e specs unaffected (Playwright bypasses
   Tauri minWidth — true).
5. ✔ `INSPECTOR_WIDTH_DEFAULT = 560` is now SSR-only fallback (matches
   code: only reached when `window.screen` is absent).

No omitted limitation that I can spot. **Honest.**

---

## Risks accepted (Dev-flagged) — reviewer concurs

- **Dual-monitor edge case** is genuinely rare for a personal-tool dogfood
  user; iter-1 acceptance is reasonable.
- **Persisted-localStorage users keep old default** is the *conservative*
  choice — clobbering a user's intentional resize is a worse failure mode
  than leaving them on their previous width. Lead-acknowledged in
  `lead_decisions`.

---

## Recommendations for follow-up (PM intake material)

1. **Iter-2 `sidebar-resize-handle`** — already pre-spec'd in
   `02-design.md`. Becomes a one-line CSS change (`--sidebar-w` literal →
   read from store) plus a new `SidebarResizeHandle.tsx` mirroring the
   existing inspector handle. Suggest filing as a roadmap item now while
   the Designer pre-spec is fresh.
2. **Optional `agent-viz.inspector.width` migration** — once dogfood
   telemetry shows how many users sit on the legacy 560 default, decide
   whether to (a) leave alone, (b) one-time migrate via a version-bump key,
   (c) add a "Reset window layout" menu item. Not urgent.
3. **Per-display proportional snapshot** — the dual-monitor caveat
   becomes annoying if/when the user actually plugs into a Studio
   Display + laptop simultaneously. Worth a roadmap entry under "Later".
4. **Real-Tauri screen-recording in QA** — the AC19 video deferral
   (Screen Recording permission required) is a recurring QA-flow gap.
   Consider granting that permission once and updating the QA harness.
   Not specific to this feature.
5. **Tiny `03-tech.md` addendum** — note the fallback `width/height` bump
   to 1600×1000 alongside the `maximized: true` line for future archeology
   accuracy.
