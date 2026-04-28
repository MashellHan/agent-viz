/**
 * FlowCanvas — Canvas 2D primary paint of the 4-lane Flow surface, plus
 * an SVG overlay for the live edge particles.
 *
 * Iter-2.1 fix-pass (Sev1):
 *   The naive layout stacked every span vertically (canvas height ∝ N),
 *   which on real sessions (N ≈ 11k) requested >9 GB of canvas backing
 *   store. WebKit silently capped the allocation and painted nothing.
 *   We now use a *windowed* paint: only spans in
 *   [currentFrame - 30, currentFrame + 5] are drawn, translated so the
 *   active span lands at y ≈ 200 px inside a fixed-height canvas. See
 *   `windowedPaint.ts` for the math + rationale. `useFlowCamera` is
 *   mounted as the seam for future manual pan / zoom (currently the
 *   camera follows the playhead implicitly via the windowed layout).
 *
 * Width / height now come from the parent (FlowView's ResizeObserver),
 * never from defaults — defaults were the proximate cause of the Sev1.
 */
import { useEffect, useMemo, useRef } from 'react';
import type { Span } from '../../types/agent';
import { getLaneForKind, LANE_X_FRACTIONS, LANE_WIDTHS } from './lanes';
import { drawFlowNode, classifyState, NODE_HEIGHT } from './FlowNode';
import { EdgeWithParticles } from './EdgeWithParticles';
import { KIND_META } from '../../components/KindIcon';
import { useReplayStore } from '../store';
import {
  computeWindowedLayout,
  CANVAS_HEIGHT_WARN_PX,
  MAX_CANVAS_HEIGHT_PX,
} from './windowedPaint';
import { useFlowCamera } from './useFlowCamera';

interface Props {
  frames: Span[];
  currentFrame: number;
  /** Required: provided by FlowView ResizeObserver. */
  width: number;
  /** Required: provided by FlowView ResizeObserver (capped at MAX_CANVAS_HEIGHT_PX). */
  height: number;
}

const ROW_HEIGHT = 64;
const ACTIVE_Y = 200;

export function FlowCanvas({ frames, currentFrame, width, height }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const speed = useReplayStore((s) => s.speed);

  // Camera seam. Not yet wired to manual pan; follows the playhead through
  // the windowed layout. Exposing the hook here is the seam for AC51/AC52
  // (deferred to iter-2.2).
  const camera = useFlowCamera({ initialX: 0 });
  void camera; // explicitly mounted; suppress unused warning

  const layout = useMemo(
    () =>
      computeWindowedLayout({
        total: frames.length,
        current: currentFrame,
        rowHeight: ROW_HEIGHT,
        activeY: ACTIVE_Y,
        viewportHeight: height,
      }),
    [frames.length, currentFrame, height],
  );

  const canvasHeight = layout.canvasHeight;

  // Pre-compute per-painted-frame x/lane data.
  const positions = useMemo(() => {
    return layout.indices.map((i) => {
      const sp = frames[i];
      const lane = getLaneForKind(sp.action.kind);
      return {
        i,
        span: sp,
        lane,
        x: LANE_X_FRACTIONS[lane] * width,
        y: layout.yFor(i),
        laneWidth: LANE_WIDTHS[lane] * width,
        accent: KIND_META[sp.action.kind].color || '#888',
      };
    });
  }, [layout, frames, width]);

  // Canvas paint pass.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Defensive guard. The windowed-layout math caps canvasHeight at
    // MAX_CANVAS_HEIGHT_PX (1200), so this should never trip — but if a
    // future regression reintroduces an unbounded height, log loudly so
    // we don't silently paint into a zero-byte buffer again.
    if (canvasHeight > CANVAS_HEIGHT_WARN_PX) {
      // eslint-disable-next-line no-console
      console.warn(
        `[FlowCanvas] canvas height ${canvasHeight}px exceeds ${CANVAS_HEIGHT_WARN_PX}px — WebKit will silently cap the backing store. Sev1 fix regression?`,
      );
      return;
    }

    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(canvasHeight * dpr));
    canvas.style.width = `${width}px`;
    canvas.style.height = `${canvasHeight}px`;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, canvasHeight);

    // Lane band backgrounds (full visible canvas height).
    for (const lane of ['user', 'main', 'reason', 'tool'] as const) {
      const x = (LANE_X_FRACTIONS[lane] - LANE_WIDTHS[lane] / 2) * width;
      const w = LANE_WIDTHS[lane] * width;
      ctx.fillStyle = laneFill(lane);
      ctx.fillRect(x, 0, w, canvasHeight);
    }

    // Nodes — only paint indices that fall inside the visible canvas
    // (the windowed slice may extend past the bottom edge for slow
    // playback; we just clip rather than recompute the slice).
    for (const p of positions) {
      if (p.y + NODE_HEIGHT < 0 || p.y > canvasHeight) continue;
      const state = classifyState(p.i, currentFrame, 4);
      drawFlowNode(
        ctx,
        { span: p.span, laneX: p.x, laneWidth: p.laneWidth, y: p.y, accent: p.accent },
        state,
      );
    }
  }, [positions, currentFrame, width, canvasHeight]);

  // Active edge: previous → current node, both inside the painted slice.
  const activeEdge = useMemo(() => {
    if (positions.length < 2) return null;
    const cur = positions.find((p) => p.i === layout.current);
    const prev = positions.find((p) => p.i === layout.current - 1);
    if (!prev || !cur) return null;
    return {
      from: { x: prev.x, y: prev.y + NODE_HEIGHT / 2 },
      to: { x: cur.x, y: cur.y + NODE_HEIGHT / 2 },
      stroke: 'var(--edge-call)',
    };
  }, [positions, layout.current]);

  return (
    <div
      className="flow-canvas-stage"
      data-testid="flow-canvas"
      data-canvas-height={canvasHeight}
      data-window-start={layout.startIndex}
      data-window-end={layout.endIndex}
      style={{ width, height: canvasHeight, position: 'relative' }}
    >
      <canvas ref={canvasRef} className="flow-canvas-2d" />
      {activeEdge && (
        <svg
          className="flow-canvas-overlay"
          width={width}
          height={canvasHeight}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          <EdgeWithParticles
            from={activeEdge.from}
            to={activeEdge.to}
            stroke={activeEdge.stroke}
            speed={speed}
            showParticles
          />
        </svg>
      )}
    </div>
  );
}

function laneFill(lane: 'user' | 'main' | 'reason' | 'tool'): string {
  switch (lane) {
    case 'user':
      return '#1B2F33';
    case 'main':
      return '#182B30';
    case 'reason':
      return '#1A2D31';
    case 'tool':
      return '#16282D';
  }
}

export { MAX_CANVAS_HEIGHT_PX };
