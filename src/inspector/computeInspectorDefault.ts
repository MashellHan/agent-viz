/**
 * Proportional first-paint inspector width default.
 *
 * Introduced by `window-default-fullscreen` iter-1 (Q-DESIGN-2). The user's
 * reference screenshot measures ~850 / ~2000 ≈ 42.5% inspector / viewport;
 * we round down to 42% to keep the middle column from getting squeezed at
 * sub-1600 widths. Bounds [560, 1100] inherit from
 * `inspector-agent-conversation` iter-4 (560 = readability floor for the
 * conversation transcript, 1100 = wide-display ceiling).
 *
 * Pure function. The caller (`src/replay/store.ts > loadInspectorWidth`)
 * passes `window.screen.availWidth` at module-init time so the first paint
 * is correct without a layout-shift flicker on Tauri's `maximized: true`
 * window. A pre-existing `localStorage['agent-viz.inspector.width']` value
 * still wins over this default (per Q-DEV-2; no migration in iter-1).
 *
 * The 320-px absolute floor (`--inspector-w-min`) is a *post-drag* clamp
 * enforced by `setInspectorWidth`; this proportional default is purely a
 * first-paint initialization concern, hence the 560 floor here.
 */
export const INSPECTOR_DEFAULT_FRACTION = 0.42;
export const INSPECTOR_DEFAULT_MIN = 560;
export const INSPECTOR_DEFAULT_MAX = 1100;

export function computeInspectorDefault(viewportWidth: number): number {
  // Defensive: NaN propagates through arithmetic; treat as "no signal" and
  // return the readability floor.
  if (!Number.isFinite(viewportWidth) || Number.isNaN(viewportWidth)) {
    if (viewportWidth === Infinity) return INSPECTOR_DEFAULT_MAX;
    return INSPECTOR_DEFAULT_MIN;
  }
  const proportional = Math.round(viewportWidth * INSPECTOR_DEFAULT_FRACTION);
  if (proportional < INSPECTOR_DEFAULT_MIN) return INSPECTOR_DEFAULT_MIN;
  if (proportional > INSPECTOR_DEFAULT_MAX) return INSPECTOR_DEFAULT_MAX;
  return proportional;
}
