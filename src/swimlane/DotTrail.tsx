/**
 * DotTrail — the per-lane SVG plot. Renders dots at their wall-clock x,
 * computes burst clusters incrementally, draws the live-edge hairline.
 *
 * All positioning math lives in pure functions in `./positioning.ts` and
 * `./burst.ts`; this component just translates them into JSX.
 */

import { memo, useMemo } from 'react';
import type { Span } from '../types/agent';
import { Dot } from './Dot';
import { BurstGlyph } from './BurstGlyph';
import { dotXForTimestamp } from './positioning';
import { computeBursts } from './burst';
import { isFailure } from './dotShape';
import { useSwimlaneStore } from './store';

interface DotTrailProps {
  spans: Span[];
  rightEdgeMs: number;
  plotWidthPx: number;
  pxPerSec: number;
  heightPx: number;
  isEnded?: boolean;
}

export const DotTrail = memo(function DotTrail({
  spans,
  rightEdgeMs,
  plotWidthPx,
  pxPerSec,
  heightPx,
  isEnded = false,
}: DotTrailProps) {
  const selectedSpanId = useSwimlaneStore((s) => s.selectedSpanId);
  const setSelectedSpanId = useSwimlaneStore((s) => s.setSelectedSpanId);

  // Cull spans not visible in the window.
  const visible = useMemo(() => {
    const out: Span[] = [];
    for (const s of spans) {
      const x = dotXForTimestamp({
        timestampMs: s.timestamp,
        rightEdgeMs,
        plotWidthPx,
        pxPerSec,
      });
      if (x >= -8 && x <= plotWidthPx + 8) out.push(s);
    }
    return out;
  }, [spans, rightEdgeMs, plotWidthPx, pxPerSec]);

  const bursts = useMemo(
    () => computeBursts(visible, { pxPerSec }),
    [visible, pxPerSec],
  );
  const burstedIdx = useMemo(() => {
    const set = new Set<number>();
    for (const c of bursts) for (const i of c.indices) set.add(i);
    return set;
  }, [bursts]);

  const cy = heightPx / 2;
  const ended = isEnded;
  const liveEdgeX = plotWidthPx; // right edge

  return (
    <svg
      data-testid="dot-trail"
      className="dot-trail"
      width={plotWidthPx}
      height={heightPx}
      role="presentation"
      style={{ display: 'block' }}
    >
      {/* Live-edge hairline */}
      <line
        x1={liveEdgeX}
        x2={liveEdgeX}
        y1={0}
        y2={heightPx}
        stroke="var(--swimlane-live-edge, var(--state-live))"
        strokeWidth={1}
        opacity={0.85}
      />
      {visible.map((sp, idx) => {
        if (burstedIdx.has(idx)) return null;
        const x = dotXForTimestamp({
          timestampMs: sp.timestamp,
          rightEdgeMs,
          plotWidthPx,
          pxPerSec,
        });
        return (
          <Dot
            key={sp.id}
            kind={sp.action.kind}
            cx={x}
            cy={ended ? cy : cy}
            failure={isFailure(sp.action as never)}
            selected={selectedSpanId === sp.id}
            spawnTimeMs={sp.timestamp}
            onClick={() => setSelectedSpanId(sp.id)}
          />
        );
      })}
      {bursts.map((c, i) => {
        const x = dotXForTimestamp({
          timestampMs: c.centerMs,
          rightEdgeMs,
          plotWidthPx,
          pxPerSec,
        });
        return (
          <BurstGlyph
            key={`burst-${i}`}
            cx={x}
            cy={cy}
            count={c.indices.length}
            dominantKind={c.dominantKind}
          />
        );
      })}
    </svg>
  );
});
