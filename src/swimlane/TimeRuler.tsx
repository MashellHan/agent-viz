/**
 * TimeRuler — shared bottom time axis. Major ticks every 1m in the 10m view,
 * minor ticks every 10s. Labels are relative (`-9m, -8m, …, NOW`) by default.
 */

import { memo, useMemo } from 'react';
import { ZOOM_PRESETS, type ZoomPreset } from './positioning';
import { LANE_HEADER_W } from './Lane';

interface TimeRulerProps {
  zoom: ZoomPreset;
  plotWidthPx: number;
  /** Total plot height the live-edge hairline spans (for callers that draw the live edge here). */
  heightPx?: number;
}

export const TimeRuler = memo(function TimeRuler({
  zoom,
  plotWidthPx,
}: TimeRulerProps) {
  const windowMs = ZOOM_PRESETS[zoom];
  const pxPerSec = (plotWidthPx * 1000) / windowMs;

  // Major tick step: 1 min if window <= 10m, 10 min if <= 1h, 1h if <= 6h.
  const majorStepSec = windowMs <= 10 * 60_000 ? 60 : windowMs <= 60 * 60_000 ? 600 : 3600;
  const minorStepSec = majorStepSec / 6;

  const ticks = useMemo(() => {
    const out: { x: number; major: boolean; label?: string }[] = [];
    const totalSec = windowMs / 1000;
    for (let s = 0; s <= totalSec; s += minorStepSec) {
      const isMajor = s % majorStepSec === 0;
      const x = plotWidthPx - s * pxPerSec;
      const minutesAgo = Math.round(s / 60);
      const label = isMajor ? (minutesAgo === 0 ? 'NOW' : `−${minutesAgo}m`) : undefined;
      out.push({ x, major: isMajor, label });
    }
    return out;
  }, [windowMs, majorStepSec, minorStepSec, pxPerSec, plotWidthPx]);

  return (
    <div className="time-ruler" data-testid="time-ruler" style={{ paddingLeft: LANE_HEADER_W }}>
      <svg width={plotWidthPx} height={22} role="presentation">
        {ticks.map((t, i) => (
          <g key={i}>
            <line
              x1={t.x}
              x2={t.x}
              y1={0}
              y2={t.major ? 6 : 3}
              stroke={t.major ? 'var(--swimlane-tick-major, var(--gray-4))' : 'var(--swimlane-tick-minor, var(--gray-3))'}
            />
            {t.label && (
              <text
                x={t.x}
                y={18}
                textAnchor={t.label === 'NOW' ? 'end' : 'middle'}
                fontSize={10}
                fontWeight={t.label === 'NOW' ? 600 : 400}
                fill={t.label === 'NOW' ? 'var(--state-live)' : 'var(--text-secondary)'}
              >
                {t.label}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
});
