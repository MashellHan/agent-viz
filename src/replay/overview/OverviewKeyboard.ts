/**
 * OverviewKeyboard — Tab/Enter/Esc/r keyboard model for the Agent Overview.
 *
 * Designer §14:
 *   Tab / Shift+Tab — cycle focus (browser default; we don't intercept)
 *   Enter / Space   — open expanded overlay for focused card
 *   Esc             — cascading: overflow modal → expanded overlay →
 *                     focus reset to Island root → fall back to default
 *   r               — (when overlay open) trigger Open in Replay
 *   f               — (when overlay open) focus Files-Touched section
 *                     (deferred — files panel not built in this overlay)
 *
 * Esc cascade is owned by the page-level handler in `Overview.tsx`. This
 * module exports the small pure helpers that decide what each keypress
 * means given the current overlay/modal state.
 */

export type OverviewKeyAction =
  | { type: 'noop' }
  | { type: 'expand-focused' }
  | { type: 'close-overlay' }
  | { type: 'close-modal' }
  | { type: 'blur-island' }
  | { type: 'open-in-replay' }
  | { type: 'focus-files' };

export interface KeyContext {
  overlayOpen: boolean;
  modalOpen: boolean;
  /** Whether focus is on a known card (main or sub). */
  cardFocused: boolean;
}

/**
 * Map a keyboard event + context into the next intent. Pure function — no
 * DOM access. Caller dispatches the result.
 */
export function decideOverviewKey(
  key: string,
  ctx: KeyContext,
): OverviewKeyAction {
  if (key === 'Escape') {
    if (ctx.modalOpen) return { type: 'close-modal' };
    if (ctx.overlayOpen) return { type: 'close-overlay' };
    return { type: 'blur-island' };
  }
  if (key === 'Enter' || key === ' ') {
    if (!ctx.overlayOpen && !ctx.modalOpen && ctx.cardFocused) {
      return { type: 'expand-focused' };
    }
    return { type: 'noop' };
  }
  if (key === 'r' && ctx.overlayOpen) return { type: 'open-in-replay' };
  if (key === 'f' && ctx.overlayOpen) return { type: 'focus-files' };
  return { type: 'noop' };
}
