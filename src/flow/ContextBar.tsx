/**
 * <ContextBar> — 6 px horizontal bar showing per-agent context-window usage.
 *
 * Threshold tinting per spec § 4.6 / design § 4 / AC15:
 *   0–69 % → --accent (ok)
 *   70–89 % → --warn (amber)
 *   ≥ 90 % → --state-error (red)
 *
 * Plus a 1.5 px white tick stroke at the threshold edge so achromatic users
 * see the threshold even without the color shift (R-DEV-3).
 *
 * When the model's context window is unknown (e.g. third-party model not in
 * `MODEL_CONTEXT_TABLE`), the bar renders as a 1 px hairline with no fill
 * and the label reads `<used> / ?` in the tile (handled by caller).
 */
import { ctxThreshold } from '../perf/modelContext';

interface Props {
  /** Percent in 0..100, or null when context window is unknown. */
  pct: number | null;
}

const COLOR_BY_THRESHOLD = {
  ok: 'var(--accent, #0A84FF)',
  warn: 'var(--warn, #FFB020)',
  danger: 'var(--state-error, #FF453A)',
} as const;

export function ContextBar({ pct }: Props) {
  const threshold = ctxThreshold(pct);
  const fill = pct ?? 0;
  if (pct == null) {
    return (
      <div
        className="ctx-bar ctx-bar-unknown"
        data-testid="ctx-bar"
        data-threshold="unknown"
        role="progressbar"
        aria-valuetext="unknown context window"
      >
        <div className="ctx-bar-track" />
      </div>
    );
  }
  return (
    <div
      className="ctx-bar"
      data-testid="ctx-bar"
      data-threshold={threshold}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(fill)}
    >
      <div className="ctx-bar-track">
        <div
          className="ctx-bar-fill"
          style={{
            width: `${fill}%`,
            background: COLOR_BY_THRESHOLD[threshold],
          }}
          data-testid="ctx-bar-fill"
        />
      </div>
    </div>
  );
}
