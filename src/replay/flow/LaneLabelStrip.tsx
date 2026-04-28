/**
 * LaneLabelStrip — fixed 32px header above the FlowCanvas with the four
 * lane labels positioned at LANE_X_FRACTIONS centers.
 *
 * Iter-2.1 (Sev2-A): the rightmost label ("TOOLING") was being clipped to
 * "TOOLI" because the strip used a stale `width=800` default while the
 * actual stage was wider — so the centered transform pushed the label
 * past the strip's right edge. Two fixes:
 *   1. FlowView now passes the real stage width via ResizeObserver.
 *   2. The rightmost lane is right-anchored as a defensive belt: even if
 *      the parent ever forgets to forward width, the label won't clip.
 */
import { LANES, LANE_X_FRACTIONS, laneLabel } from './lanes';

interface Props {
  width?: number;
}

export function LaneLabelStrip({ width = 800 }: Props) {
  return (
    <div className="lane-label-strip" data-testid="lane-label-strip" style={{ width }}>
      {LANES.map((lane, idx) => {
        const isLast = idx === LANES.length - 1;
        const style: React.CSSProperties = isLast
          ? { right: 8, transform: 'translateY(-50%)', left: 'auto' }
          : { left: LANE_X_FRACTIONS[lane] * width };
        return (
          <div
            key={lane}
            className="lane-label"
            data-testid={`lane-label-${laneLabel(lane)}`}
            style={style}
          >
            {laneLabel(lane)}
          </div>
        );
      })}
    </div>
  );
}
