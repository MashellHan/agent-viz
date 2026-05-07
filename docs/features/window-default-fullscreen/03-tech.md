# window-default-fullscreen — Implementation (iter-1)

## Files Changed

- `src-tauri/tauri.conf.json` — added `"maximized": true`; lowered `minWidth` 1200 → **1280** and `minHeight` 800 → **700** (Designer-binding numbers; PM's 1100 was math-incompatible with the 240-px sidebar + 560-px inspector floor — see 02-design.md "Min-width interaction").
- `src/App.css` — declared `:root { --sidebar-w: 240px; }`; replaced hardcoded `grid-template-columns: 317px minmax(0, 1fr) auto` with `var(--sidebar-w) minmax(480px, 1fr) auto`. Custom property pre-declared so iter-2 sidebar resize handle is a one-line CSS change.
- `src/inspector/computeInspectorDefault.ts` — **NEW** pure util implementing `clamp(560, 0.42 × viewportWidth, 1100)`. Exported alongside named constants `INSPECTOR_DEFAULT_FRACTION / MIN / MAX` so the formula is one source of truth.
- `src/replay/store.ts` — `loadInspectorWidth` now branches: if `localStorage['agent-viz.inspector.width']` present → honor it (clamped 320..1600 unchanged); otherwise → `computeInspectorDefault(window.screen.availWidth)`. Falls back to the legacy 560 constant only when neither localStorage nor `window.screen` is available (SSR / non-browser test envs).
- `tests/inspector.computeInspectorDefault.test.ts` — **NEW** 7 unit tests covering MBP14, FHD, QHD, Studio Display, narrow/huge viewports, and defensive NaN/Infinity/negative inputs.

## Key Decisions

1. **Followed Designer's override of PM verbatim**: sidebar 240 (not 225), window-min 1280 × 700 (not 1100 × 700). The math `240 + 480 + 560 = 1280` is the honest minimum; allowing 1100 would force one column under floor at the OS-min boundary (see 02-design.md "Min-width interaction" Option A).
2. **`window.screen.availWidth` not `window.innerWidth`** at module-init time (Q-DEV-1, option b). On Tauri's `maximized: true` window, `availWidth ≈ window-on-launch`, and it's reliable before React mounts — no layout-shift flicker on first paint. Dual-monitor caveat (refers to the primary display) accepted as iter-1 limitation.
3. **No localStorage migration** (Q-DEV-2, option a). Pre-existing `agent-viz.inspector.width` values win. Conservative; documented as a Known Limitation below.
4. **CSS custom property `--sidebar-w` declared in iter-1 even though no resize handle ships**. Per 02-design.md request: iter-2 handle becomes a 1-line CSS change + new component.
5. **No Rust code change**. Tauri 2's `"maximized": true` in the JSON config is sufficient on macOS (verified via Tauri 2 reference docs). Did not introduce a `setup` hook calling `set_maximized(true)` — would be redundant.
6. **Did NOT touch `INSPECTOR_WIDTH_DEFAULT = 560`** in the store. It remains the no-`window.screen` fallback so SSR / Node test environments stay deterministic. Existing `inspector.store.test.ts` "defaults to 380" test is unaffected because it explicitly resets via `setState`, not initial load.
7. **Inspector min `--inspector-w-min: 320px`** (post-drag floor) intentionally kept distinct from the 560-px first-paint floor — drag override always wins (matches 02-design.md "Edge cases").

## Public API / Component Surface

New exports from `src/inspector/computeInspectorDefault.ts`:

```ts
export const INSPECTOR_DEFAULT_FRACTION = 0.42;
export const INSPECTOR_DEFAULT_MIN = 560;
export const INSPECTOR_DEFAULT_MAX = 1100;
export function computeInspectorDefault(viewportWidth: number): number;
```

CSS custom property added to `:root`:
```css
--sidebar-w: 240px;
```

No new Tauri commands, no new IPC, no new localStorage keys.

## Tests

- `tests/inspector.computeInspectorDefault.test.ts` — 7 tests, all green:
  - 1440 → 605 (just above floor)
  - 1920 → 806 (sweet spot)
  - 2560 → 1075 (approaching ceiling)
  - 5120 → 1100 (ceiling clamp)
  - 1000 / 0 → 560 (floor clamp)
  - 10_000 → 1100 (ceiling clamp)
  - NaN → 560, -1 → 560, Infinity → 1100 (defensive)
- Full suite: `bun run test` → **680 / 680 passed** across 98 files. No regressions.
- `bun run typecheck` → clean.
- `cd src-tauri && cargo check` → clean (7.87s rebuild).

## Known Limitations

1. **No localStorage migration** (Q-DEV-2). Current dogfood users with a persisted `agent-viz.inspector.width` value will keep their old default until they clear that key from devtools / restart with localStorage cleared. This is the conservative iter-1 stance — no risk of clobbering a user's intentional resize.
2. **Dual-monitor `availWidth`** refers to the primary display, not whichever display the app launches on. Inspector default may be wrong by a few hundred px on a tiny external monitor before the user resizes once. Logged as out-of-scope ("per-display proportions" in 00-spec.md).
3. **No sidebar resize handle in iter-1** — sidebar fixed at 240 px. Iter-2 work item, pre-spec'd in 02-design.md "Sidebar resize handle — iter-2 pre-spec".
4. **The 880-px viewport assumption in three e2e specs** (`replay-page-refactor-v2.spec.ts`, `replay-two-tier-layout.spec.ts`) is *not* affected: those tests use Playwright's `setViewportSize`, which bypasses Tauri's window minWidth. They continue to assert the layout degrades gracefully below the new 1280-px floor. Did not touch them.
5. **`INSPECTOR_WIDTH_DEFAULT = 560` in `store.ts` is now only the SSR fallback.** It's no longer a "real" production default, but kept for clarity and to keep the store's `loadInspectorWidth` signature stable.

## Follow-ups

- **iter-2 sidebar resize handle** — pre-spec'd. Will need a new `SidebarResizeHandle.tsx` mirroring the inspector's `ResizeHandle`, a new `agent-viz.sidebar.width` localStorage key, and converting `--sidebar-w` literal to read from store state.
- **Optional**: an "AC9 regression" e2e test that asserts pre-existing `localStorage['agent-viz.inspector.width']` values are still honored under the new code path. Not blocking; QA owns whether to add.
- **Optional**: a "Reset window layout" menu item (out of scope per 00-spec.md "Out of Scope").
- **Consider** revisiting Q-DEV-2 once dogfood telemetry shows how many users hit the migration cliff.

## Architectural notes (for Lead, no proposal)

No cross-feature pattern introduced. The CSS custom property `--sidebar-w` is internal to the App grid layout. The new `computeInspectorDefault` util is co-located with the inspector and follows the existing pattern of pure functions (`subtitle.ts`, `kindVerbs.ts`, etc.). No `ARCHITECTURE.md` edit warranted.
