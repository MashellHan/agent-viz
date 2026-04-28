/**
 * FlowCanvas — iter-3 hotfix.
 *
 * Layered render stack (bottom → top):
 *   z=0  <canvas>  Lane band fills (4 vertical washes, literal hex via
 *                  LANE_FILL_HEX so var() resolution can never silently
 *                  fail). No text, no icons.
 *   z=1  <svg>     Edge spine — chained Bezier between every consecutive
 *                  pair of painted-window nodes; active edge in current-
 *                  kind color with the triple-tail particle group bound
 *                  to a stable path id "active-edge".
 *   z=2  <div>     DOM <FlowNodeDom> per painted span. CSS owns kind tint,
 *                  KindIcon, label, summary, state classes. Resolves the
 *                  iter-2 Sev1 root cause where Canvas2D dropped CSS
 *                  variable colors and produced empty rectangles.
 *
 * Iter-2.1's windowed-paint Sev1 fix is preserved: `computeWindowedLayout`
 * still caps the visible canvas height at MAX_CANVAS_HEIGHT_PX, and the
 * defensive guard that warns past CANVAS_HEIGHT_WARN_PX is intact.
 */
import { useEffect, useMemo, useRef } from 'react';
import type { Span } from '../../types/agent';
import { getLaneForKind, LANE_X_FRACTIONS, LANE_WIDTHS, LANE_FILL_HEX } from './lanes';
import { classifyState, NODE_HEIGHT } from './FlowNode';
import { FlowNodeDom } from './FlowNodeDom';
import { EdgeWithParticles, bezierPath } from './EdgeWithParticles';
import { KIND_META_HEX } from '../../components/KindIcon';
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
  width: number;
  height: number;
}

const ROW_HEIGHT = 64;
const ACTIVE_Y = 200;
const NODE_HEIGHT_DOM = 56;
const ACTIVE_EDGE_PATH_ID = 'active-edge';

export function FlowCanvas({ frames, currentFrame, width, height }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const speed = useReplayStore((s) => s.speed);

  const camera = useFlowCamera({ initialX: 0 });
  void camera;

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
        accentHex: KIND_META_HEX[sp.action.kind],
      };
    });
  }, [layout, frames, width]);

  // Lane band paint — Canvas2D, literal hex only (LANE_FILL_HEX).
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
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
    for (const lane of ['user', 'main', 'reason', 'tool'] as const) {
      const x = (LANE_X_FRACTIONS[lane] - LANE_WIDTHS[lane] / 2) * width;
      const w = LANE_WIDTHS[lane] * width;
      ctx.fillStyle = LANE_FILL_HEX[lane];
      ctx.fillRect(x, 0, w, canvasHeight);
    }
  }, [width, canvasHeight]);

  // Chained edge spine — every consecutive pair of painted-window nodes.
  const edgeChain = useMemo(() => {
    const out: Array<{
      key: string;
      from: { x: number; y: number };
      to: { x: number; y: number };
      stroke: string;
      isActive: boolean;
      isLookAhead: boolean;
    }> = [];
    for (let k = 0; k < positions.length - 1; k++) {
      const a = positions[k];
      const b = positions[k + 1];
      const isActive = b.i === layout.current && a.i === layout.current - 1;
      const isLookAhead = a.i === layout.current && b.i === layout.current + 1;
      const targetHex = isActive ? KIND_META_HEX[positions.find((p) => p.i === layout.current)?.span.action.kind ?? 'unknown'] : b.accentHex;
      out.push({
        key: `${a.i}-${b.i}`,
        from: { x: a.x, y: a.y + NODE_HEIGHT_DOM / 2 },
        to: { x: b.x, y: b.y + NODE_HEIGHT_DOM / 2 },
        stroke: targetHex,
        isActive,
        isLookAhead,
      });
    }
    return out;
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
      <svg
        className="flow-canvas-overlay"
        width={width}
        height={canvasHeight}
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        data-testid="flow-edge-svg"
      >
        {edgeChain.map((e) =>
          e.isActive ? (
            <EdgeWithParticles
              key={e.key}
              from={e.from}
              to={e.to}
              stroke={e.stroke}
              speed={speed}
              showParticles
              pathId={ACTIVE_EDGE_PATH_ID}
              strokeWidth={1.5}
              opacity={1}
            />
          ) : (
            <path
              key={e.key}
              d={bezierPath(e.from, e.to, 0.25)}
              fill="none"
              stroke={e.stroke}
              strokeWidth={1}
              strokeDasharray={e.isLookAhead ? '4 2' : undefined}
              opacity={e.isLookAhead ? 0.5 : 0.35}
              data-testid={`flow-edge-${e.key}`}
            />
          ),
        )}
      </svg>
      <div className="flow-canvas-nodes" data-testid="flow-canvas-nodes">
        {positions.map((p) => {
          if (p.y + NODE_HEIGHT_DOM < 0 || p.y > canvasHeight) return null;
          const state = classifyState(p.i, currentFrame, 4);
          const w = Math.min(220, Math.max(120, p.laneWidth - 16));
          return (
            <FlowNodeDom
              key={p.span.id}
              span={p.span}
              state={state}
              x={p.x}
              y={p.y}
              width={w}
              height={NODE_HEIGHT_DOM}
              ordinal={p.i + 1}
            />
          );
        })}
      </div>
    </div>
  );
}

void NODE_HEIGHT;

export { MAX_CANVAS_HEIGHT_PX };
