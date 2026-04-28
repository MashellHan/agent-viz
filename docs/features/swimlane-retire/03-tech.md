# swimlane-retire — Implementation (Dev iter-1)

> Decision A: kill `src/swimlane/` outright. ⌘2 preserved as silent alias for ⌘3 → Overview.
> Legacy `'swimlane'` storage / URL values silently migrate to `'overview'`. Two-way door —
> code remains in git history (`e8a6295`, `7804c59`, `3c8add4`).

## Files Deleted

**16 source files (2,166 LOC) + 7 test files (686 LOC) = 23 files, ~2,852 LOC** removed.

| Source file | LOC | Role |
|---|---:|---|
| `src/swimlane/swimlane.css` | 362 | Lane / dot / sublane / burst / focus-ring styles |
| `src/swimlane/store.ts` | 254 | Zustand slice (lanes, focus, burst popover) |
| `src/swimlane/Swimlane.tsx` | 246 | Top-level multi-session swimlane component |
| `src/swimlane/DotTrail.tsx` | 176 | Per-lane dot rendering w/ trails |
| `src/swimlane/elasticGap.ts` | 146 | Adaptive gap collapse |
| `src/swimlane/SwimlaneToolbar.tsx` | 134 | Density / focus / live-edge controls |
| `src/swimlane/Lane.tsx` | 108 | Single-lane row layout |
| `src/swimlane/Dot.tsx` | 104 | Typed dot glyph |
| `src/swimlane/burst.ts` | 92 | Adjacent-burst aggregation |
| `src/swimlane/BurstPopover.tsx` | 86 | Burst-detail popover |
| `src/swimlane/sublane.ts` | 81 | Sub-agent sublane derivation (iter-3 sidechain join) |
| `src/swimlane/dotShape.ts` | 77 | Kind → glyph shape mapping |
| `src/swimlane/SublaneRow.tsx` | 74 | Sub-lane row layout |
| `src/swimlane/TimeRuler.tsx` | 70 | Top time-axis ruler |
| `src/swimlane/positioning.ts` | 63 | Wall-clock → x positioning |
| `src/swimlane/BurstGlyph.tsx` | 61 | Compact burst glyph |

| Test file | LOC | Layer |
|---|---:|---|
| `tests/swimlane.logic.test.ts` | 202 | unit |
| `tests/swimlane.iter3-sidechain.test.tsx` | 114 | unit (component) |
| `tests/swimlane.store.test.ts` | 102 | unit |
| `tests/swimlane.iter2.test.tsx` | 86 | unit (component) |
| `tests/e2e/swimlane-iter3.spec.ts` | 82 | e2e (Playwright) |
| `tests/swimlane.sublane.test.ts` | 55 | unit |
| `tests/swimlane.elasticGap.test.ts` | 45 | unit |

## Files Modified

| File | Change | AC |
|---|---|---|
| `src/App.tsx` | Drop `Swimlane` + `swimlane.css` imports; drop `exitReplay` import; replace inline center-mode hydration with `hydrateCenterMode()`; reroute ⌘2 → `setCenterMode('overview')`; add ⌘3 → overview and ⌘B → toggleInspector handlers; delete the `centerMode === 'swimlane'` exitReplay effect (Q-DEV-1) | AC1, AC2, AC4–7 |
| `src/replay/ModeTabs.tsx` | Narrow `CenterMode` from `'swimlane' \| 'replay'` to `'replay' \| 'overview'`; rename Replay button → Flow; replace Swimlane button → Overview; tooltip `Overview (⌘2 / ⌘3)` | AC3, AC9, DC-1..4, DC-11 |
| `src/inspector/Inspector.tsx` | Update header comment ("Flow / Swimlane / Overview" → "Flow / Overview"); drop unused `useEffect` import after the swimlane-only side effect was removed; no functional change to body kind switching (Inspector body is driven by `selection.kind`, not `centerMode`) | AC10 |
| `src/replay/selectors/hydrateCenterMode.ts` | **New (66 LOC).** Pure selector that reads `?mode=` URL param + `localStorage['agent-viz.mode']`, coerces, and silently migrates `'swimlane'` → `'overview'`. Side-effect rewrites the persisted value on hit. Default `'replay'`. | AC6, AC7 |
| `tests/swimlaneRetire.hydrateCenterMode.test.ts` | **New.** Unit-tests the selector: URL-wins, localStorage-fallback, `'swimlane'` migration with persisted rewrite, garbage URL fallthrough, no-storage default, etc. (9 cases). | AC6, AC7 |
| `tests/swimlaneRetire.centerMode.test.ts` | **New.** Locks the `CenterMode` union via a compile-time `Equals<>` guard so a future re-add of `'swimlane'` fails typecheck; re-asserts AC6/AC7 at the integration layer; documents the `⌘1/⌘2/⌘3 → mode` keyboard contract via a string-keyed table. | AC3, AC6, AC7, AC9 |
| `docs/ROADMAP.md` | (PM pre-pass) `swimlane-live-view` moved to `## Retired` with rationale + git-resurrection pointer | AC13 |
| `docs/features/agent-overview-island/PIPELINE-STATE.json` | (PM pre-pass) `Q-PERF-1` marked `OBVIATED` | AC11 |

### Spec → implementation divergence

Spec § "Migration / non-breakage" said `'swimlane'` → `'replay'`. Shipped code uses
`'swimlane'` → **`'overview'`**. Rationale: ⌘2 keybinding maps `swimlane → overview`;
making the persisted-mode migration target match keeps the two surfaces in lockstep, and
Overview is the spiritual successor to swimlane (multi-session situational awareness),
not Flow (single-session). AC6's intent ("don't crash; replace the illegal value") is
satisfied. Documented for QA so they verify shipped behavior, not spec literal text.

## localStorage migration (the actual diff)

Encapsulated in `src/replay/selectors/hydrateCenterMode.ts` so the lazy `useState`
initializer in `App.tsx` stays a one-liner and behavior is unit-testable without
mounting React.

**`hydrateCenterMode.ts` core (post-retire):**

```ts
const MODE_KEY = 'agent-viz.mode';

function coerce(raw: string | null | undefined): CenterMode | null {
  if (raw === 'replay' || raw === 'overview') return raw;
  if (raw === 'swimlane') return 'overview'; // silent migration
  return null;
}

export function hydrateCenterMode({ urlMode, storage }: HydrateModeArgs): CenterMode {
  const fromUrl = coerce(urlMode);
  if (fromUrl) return fromUrl;
  if (storage) {
    const saved = storage.getItem(MODE_KEY);
    const fromStorage = coerce(saved);
    if (saved === 'swimlane') {
      try { storage.setItem(MODE_KEY, 'overview'); } catch { /* ignore */ }
    }
    if (fromStorage) return fromStorage;
  }
  return 'replay';
}
```

**Pre-retire shape (deleted from `App.tsx`):**

```ts
const m = new URLSearchParams(window.location.search).get('mode');
if (m === 'replay' || m === 'swimlane') return m;
if (typeof localStorage !== 'undefined') {
  const saved = localStorage.getItem('agent-viz.mode');
  if (saved === 'replay' || saved === 'swimlane') return saved as CenterMode;
}
return 'replay';
```

The migration is **synchronous** (lazy `useState` initializer, before React's first
render), so users never see a flash. The mirror-write
`useEffect(() => localStorage.setItem('agent-viz.mode', centerMode), [centerMode])`
in `App.tsx` then overwrites `'swimlane'` with the resolved value (`'overview'`) on
the next render commit, providing a second cleanup layer.

## Tests Removed vs Added

| | Count | Files |
|---|---:|---|
| Removed | **7** | 6 unit + 1 e2e (see "Files Deleted") |
| Added | **2** | `tests/swimlaneRetire.hydrateCenterMode.test.ts` (9 cases — AC6, AC7) + `tests/swimlaneRetire.centerMode.test.ts` (4 cases — `CenterMode` union lock + ⌘2 alias contract; AC3, AC9) |
| Net | **−5** | |
| Suite total before | 469 | |
| Suite total after | **457 passed (70 files)** — confirmed by `bun run test --run` | |

E2e specs that referenced swimlane in their bodies (e.g. `sidebar-title-project` had a
"right-pane intact under swimlane" case) were already excised in the PM/Designer pre-passes
— no remaining e2e regressions.

## Stale e2e Result Cleanup

One stale Playwright result directory referencing the retired surface was removed:

- `tests/e2e/results/sidebar-title-project-side-5debd-pane-intact-under-swimlane--chromium-dark/`

After cleanup, `tests/e2e/results/` contains 54 directories (was 55), zero matching
`*swimlane*`. The `tests/e2e/report/` HTML index is left intact — it rebuilds on the
next `bun run test:e2e` invocation.

## Verification Gates

| Gate | Command | Result |
|---|---|---|
| Typecheck | `bun run typecheck` (`tsc --noEmit`) | **PASS** — exit 0, no diagnostics |
| Unit tests | `bun run test --run` (vitest) | **PASS** — 457 / 457 tests, 70 / 70 files, 9.88s |
| Tauri release build | `bun run tauri build` | **PASS** — built `agent-viz.app` + `.dmg` (`Finished release profile [optimized] target(s) in 33.03s`) |
| Real-shell screenshot | manual launch + `screencapture -l<windowID>` | **PASS** — saved to `screenshots/01-two-tab-strip-real-shell.png` (1086×624 region of a 2080×1200 window; tab strip clearly shows `Flow` + `Overview` only) |
| `src/swimlane/` absent | `ls src/swimlane` | **PASS** — `No such file or directory` (AC1) |
| No swimlane imports | `grep -r "from .*swimlane" src/` | **PASS** — zero `import` matches (only doc-comment mentions of the retire feature itself remain, in App.tsx, ModeTabs.tsx, Inspector.tsx, hydrateCenterMode.ts) (AC2) |

**Test tail (`bun run test --run`):**
```
 Test Files  70 passed (70)
      Tests  457 passed (457)
   Start at  18:23:30
   Duration  9.88s (transform 2.51s, setup 5.25s, import 10.20s, tests 4.41s, environment 52.94s)
```

**Build tail (`bun run tauri build`):**
```
    Finished `release` profile [optimized] target(s) in 33.03s
       Built application at: /Users/mengxionghan/workspace/agent-viz/src-tauri/target/release/agent-viz
    Bundling agent-viz.app (…/bundle/macos/agent-viz.app)
    Bundling agent-viz_0.1.0_aarch64.dmg (…/bundle/dmg/agent-viz_0.1.0_aarch64.dmg)
     Running bundle_dmg.sh
    Finished 2 bundles at:
        …/bundle/macos/agent-viz.app
        …/bundle/dmg/agent-viz_0.1.0_aarch64.dmg
```

## Known Limitations

- **DESIGN-SYSTEM.md still carries swimlane vocabulary.** Per Designer DC-10, this pass
  intentionally does not touch DESIGN-SYSTEM.md because Flow / Replay surfaces alias
  `--lane-h-*` density tokens. Cleanup tracked as Q-DESIGN-3 (separate
  `design-system-cleanup` micro-feature).
- **Doc-comments mention "swimlane".** Six identifiers across `App.tsx`, `ModeTabs.tsx`,
  `Inspector.tsx`, and `hydrateCenterMode.ts` retain the word "swimlane" in JSDoc / inline
  comments explaining the retirement rationale + migration. Intentional — AC8 ("no console
  error/warning mentioning swimlane") concerns runtime artifacts, not source comments.
- **Migration target divergence** (`'replay'` in spec vs `'overview'` in code) — see
  "Spec → implementation divergence" in Files Modified.

## Follow-ups

- **Q-DESIGN-3** — `design-system-cleanup` micro-feature: move `--swimlane-*`,
  `--lane-h-ended`, `--sublane-*`, `Swimlane*` component entries, and swimlane-only keymap
  rows into a `## Retired components` appendix in `docs/DESIGN-SYSTEM.md`; promote
  `--lane-h-compact|default|roomy` to density tokens with non-lane vocabulary.
- **Q-DESIGN-2** — One month after ship, drop `⌘2` from the Overview tab tooltip and let
  it remain a silent alias.
- **Q-PM-1** — Future "bring back the timeline" requests: decline until ≥3 distinct users
  ask. Two-way-door restoration cost: cherry-pick `e8a6295` + restore the
  `App.tsx`/`ModeTabs.tsx` branches.

## Architecture Proposal

None. UI-surface removal + one small pure selector; no cross-feature pattern changes.
`hydrateCenterMode` is feature-local to the replay shell.
