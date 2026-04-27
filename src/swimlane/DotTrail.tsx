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
import {
  buildElasticTimeline,
  elasticDotX,
  type ElasticTimeline,
} from './elasticGap';

interface DotTrailProps {
  spans: Span[];
  rightEdgeMs: number;
  plotWidthPx: number;
  pxPerSec: number;
  heightPx: number;
  isEnded?: boolean;
  /** When true, sessionId is used to record the burst anchor. */
  sessionId?: string;
}

const ELASTIC_SILENCE_MS = 30_000;
const ELASTIC_STAMP_PX = 12;

export const DotTrail = memo(function DotTrail({
  spans,
  rightEdgeMs,
  plotWidthPx,
  pxPerSec,
  heightPx,
  isEnded = false,
  sessionId,
}: DotTrailProps) {
  const selectedSpanId = useSwimlaneStore((s) => s.selectedSpanId);
  const setSelectedSpanId = useSwimlaneStore((s) => s.setSelectedSpanId);
  const elasticGap = useSwimlaneStore((s) => s.elasticGap);
  const setSelectedBurst = useSwimlaneStore((s) => s.setSelectedBurst);

  // Pre-compute the elastic timeline (no-op when off).
  const timeline: ElasticTimeline | null = useMemo(() => {
    if (!elasticGap) return null;
    return buildElasticTimeline(spans, {
      silenceThresholdMs: ELASTIC_SILENCE_MS,
      stampPx: ELASTIC_STAMP_PX,
      pxPerSec,
    });
  }, [elasticGap, spans, pxPerSec]);

  const xFor = (ts: number) =>
    timeline
      ? elasticDotX(ts, timeline, { rightEdgeMs, plotWidthPx, pxPerSec })
      : dotXForTimestamp({ timestampMs: ts, rightEdgeMs, plotWidthPx, pxPerSec });

  // Cull spans not visible in the window.
  const visible = useMemo(() => {
    const out: Span[] = [];
    for (const s of spans) {
      const x = xFor(s.timestamp);
      if (x >= -8 && x <= plotWidthPx + 8) out.push(s);
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spans, rightEdgeMs, plotWidthPx, pxPerSec, timeline]);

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
        const x = xFor(sp.timestamp);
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
        const x = xFor(c.centerMs);
        return (
          <BurstGlyph
            key={`burst-${i}`}
            cx={x}
            cy={cy}
            count={c.indices.length}
            dominantKind={c.dominantKind}
            onClick={
              sessionId
                ? () => {
                    const spanIds = c.indices.map((idx) => visible[idx]?.id).filter(Boolean) as string[];
                    setSelectedBurst({
                      sessionId,
                      spanIds,
                      anchorX: x,
                      anchorY: cy,
                    });
                  }
                : undefined
            }
          />
        );
      })}
      {/* Elastic-gap stamps */}
      {timeline?.gaps.map((g, i) => {
        const xStart = xFor(g.startMs);
        // The stamp sits between startMs (real) and endMs (real), occupies stampPx.
        const stampW = ELASTIC_STAMP_PX;
        return (
          <g key={`gap-${i}`}>
            <rect
              x={xStart + 1}
              y={cy - 4}
              width={stampW - 2}
              height={8}
              rx={2}
              fill="var(--bg-row-hover, #2a2a2e)"
              stroke="var(--border-hairline, #3a3a3e)"
              strokeDasharray="2 2"
              opacity={0.7}
            >
              <title>{`Silence: ${Math.round(g.origMs / 1000)}s compressed`}</title>
            </rect>
          </g>
        );
      })}
    </svg>
  );
});
