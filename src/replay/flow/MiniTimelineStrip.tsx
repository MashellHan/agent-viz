/**
 * MiniTimelineStrip — overview at the bottom of the Flow surface.
 *
 * Three tiers based on frame count:
 *   ≤ 400  → 2px tick per frame
 *   < 1200 → adaptive bucketing (bucket size = ceil(n/400))
 *   ≥ 1200 → 4-band heatmap by lane
 *
 * The current playhead is overlaid as a thin vertical guide.
 */
import { useMemo } from 'react';
import type { Span } from '../../types/agent';
import { getLaneForKind, LANES } from './lanes';

export type StripTier = 'ticks' | 'buckets' | 'heatmap';

export function selectTier(n: number): StripTier {
  if (n <= 400) return 'ticks';
  if (n < 1200) return 'buckets';
  return 'heatmap';
}

interface Props {
  frames: Span[];
  currentFrame: number;
  width?: number;
  height?: number;
}

export function MiniTimelineStrip({ frames, currentFrame, width = 800, height = 40 }: Props) {
  const tier = selectTier(frames.length);
  const playheadX = frames.length === 0 ? 0 : (currentFrame / Math.max(1, frames.length - 1)) * width;

  const ticks = useMemo(() => {
    if (tier !== 'ticks') return null;
    return frames.map((sp, i) => {
      const x = (i / Math.max(1, frames.length - 1)) * width;
      return { x, lane: getLaneForKind(sp.action.kind), id: sp.id };
    });
  }, [tier, frames, width]);

  const buckets = useMemo(() => {
    if (tier !== 'buckets') return null;
    const bucketSize = Math.ceil(frames.length / 400);
    const out: Array<{ x: number; w: number; counts: Record<string, number> }> = [];
    for (let i = 0; i < frames.length; i += bucketSize) {
      const slice = frames.slice(i, i + bucketSize);
      const counts: Record<string, number> = { user: 0, main: 0, reason: 0, tool: 0 };
      for (const sp of slice) counts[getLaneForKind(sp.action.kind)] += 1;
      const x = (i / Math.max(1, frames.length - 1)) * width;
      const w = (bucketSize / Math.max(1, frames.length - 1)) * width;
      out.push({ x, w, counts });
    }
    return out;
  }, [tier, frames, width]);

  const heatmap = useMemo(() => {
    if (tier !== 'heatmap') return null;
    const bands = 4; // one row per lane
    const cols = Math.min(400, frames.length);
    const colSize = Math.ceil(frames.length / cols);
    const grid: number[][] = LANES.map(() => new Array(cols).fill(0));
    for (let i = 0; i < frames.length; i++) {
      const sp = frames[i];
      const laneIdx = LANES.indexOf(getLaneForKind(sp.action.kind));
      const colIdx = Math.min(cols - 1, Math.floor(i / colSize));
      grid[laneIdx][colIdx] += 1;
    }
    const max = grid.flat().reduce((m, v) => (v > m ? v : m), 1);
    return { bands, cols, grid, max };
  }, [tier, frames]);

  return (
    <svg
      className="mini-timeline-strip"
      data-testid="mini-timeline-strip"
      data-tier={tier}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
    >
      <rect x={0} y={0} width={width} height={height} fill="var(--lane-tool)" opacity={0.4} />
      {tier === 'ticks' &&
        ticks!.map((t) => (
          <line
            key={t.id}
            x1={t.x}
            y1={4}
            x2={t.x}
            y2={height - 4}
            stroke={`var(--lane-${t.lane === 'reason' ? 'rsn' : t.lane})`}
            strokeWidth={2}
            opacity={0.7}
          />
        ))}
      {tier === 'buckets' &&
        buckets!.map((b, i) => {
          const total = b.counts.user + b.counts.main + b.counts.reason + b.counts.tool || 1;
          let acc = 0;
          return (
            <g key={i} data-testid="strip-bucket">
              {(['user', 'main', 'reason', 'tool'] as const).map((lane) => {
                const h = ((b.counts[lane] / total) * (height - 8));
                const y = 4 + acc;
                acc += h;
                return (
                  <rect
                    key={lane}
                    x={b.x}
                    y={y}
                    width={Math.max(1, b.w)}
                    height={h}
                    fill={`var(--lane-${lane === 'reason' ? 'rsn' : lane})`}
                    opacity={0.85}
                  />
                );
              })}
            </g>
          );
        })}
      {tier === 'heatmap' && heatmap && (
        <g data-testid="strip-heatmap">
          {heatmap.grid.map((row, laneIdx) =>
            row.map((v, colIdx) => {
              const cellW = width / heatmap.cols;
              const cellH = (height - 8) / heatmap.bands;
              const lane = LANES[laneIdx];
              return (
                <rect
                  key={`${laneIdx}-${colIdx}`}
                  x={colIdx * cellW}
                  y={4 + laneIdx * cellH}
                  width={cellW}
                  height={cellH}
                  fill={`var(--lane-${lane === 'reason' ? 'rsn' : lane})`}
                  opacity={Math.min(1, v / heatmap.max)}
                />
              );
            }),
          )}
        </g>
      )}
      <line
        x1={playheadX}
        y1={0}
        x2={playheadX}
        y2={height}
        stroke="var(--accent)"
        strokeWidth={1.5}
        data-testid="strip-playhead"
      />
    </svg>
  );
}
