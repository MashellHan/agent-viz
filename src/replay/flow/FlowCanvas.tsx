/**
 * FlowCanvas — flow-layout-redesign iter-1 wiring.
 *
 * Layered render stack (bottom → top):
 *   z=0  <canvas>  Lane band fills + 1px lane-edge separators (AC19).
 *   z=1  <svg>     Edge spine (non-active edges at 0.55 opacity / 1.25 stroke;
 *                  AC22). Active edge with particles unchanged.
 *   z=2  <div>     <FlowNodeDom> per painted span. x-anchor uses
 *                  `computeNodeX` (AC21 — no left-edge clip).
 *   z=3  overlays  Ordinal ruler (AC23), in-window count (AC27),
 *                  overflow chips + gradient cues (AC24).
 *
 * Iter-2.1 windowed-paint Sev1 fix preserved (MAX_CANVAS_HEIGHT_PX cap +
 * CANVAS_HEIGHT_WARN_PX guard).
 */
import { useEffect, useMemo, useRef } from 'react';
import type { Span } from '../../types/agent';
import {
  getLaneForKind,
  LANE_X_FRACTIONS,
  LANE_WIDTHS,
  LANE_FILL_HEX,
  LANE_SEPARATOR_HEX,
} from './lanes';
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
import {
  computeNodeX,
  computeOverflow,
  shouldShowOrdinalRuler,
} from './canvasGeometry';

interface Props {
  frames: Span[];
  currentFrame: number;
  width: number;
  height: number;
  onSelectSpan?: (span: Span) => void;
}

const ROW_HEIGHT = 64;
const ACTIVE_Y = 200;
const NODE_HEIGHT_DOM = 56;
const ACTIVE_EDGE_PATH_ID = 'active-edge';
const NON_ACTIVE_EDGE_OPACITY = 0.55;
const NON_ACTIVE_EDGE_STROKE = 1.25;

export function FlowCanvas({
  frames,
  currentFrame,
  width,
  height,
  onSelectSpan,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const speed = useReplayStore((s) => s.speed);
  const setCurrentFrame = useReplayStore((s) => s.setCurrentFrame);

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
      // Card width is computed identically downstream so we can pass the
      // already-clamped left x to FlowNodeDom (which expects x = card center).
      const w = Math.min(220, Math.max(120, LANE_WIDTHS[lane] * width - 16));
      const left = computeNodeX({ lane, width, nodeWidth: w });
      const center = left + w / 2;
      return {
        i,
        span: sp,
        lane,
        x: center,
        y: layout.yFor(i),
        width: w,
        accentHex: KIND_META_HEX[sp.action.kind],
      };
    });
  }, [layout, frames, width]);

  // Lane band paint — Canvas2D, literal hex only (LANE_FILL_HEX).
  // Adds a 1px lane-edge separator between bands (AC19).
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
    // 1 px lane-edge separators (AC19) — paint at the right edge of every
    // lane except the last.
    ctx.fillStyle = LANE_SEPARATOR_HEX;
    const laneOrder = ['user', 'main', 'reason', 'tool'] as const;
    for (let li = 0; li < laneOrder.length - 1; li++) {
      const lane = laneOrder[li];
      const sepX = (LANE_X_FRACTIONS[lane] + LANE_WIDTHS[lane] / 2) * width;
      ctx.fillRect(Math.round(sepX) - 0.5, 0, 1, canvasHeight);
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
      const targetHex = isActive
        ? KIND_META_HEX[
            positions.find((p) => p.i === layout.current)?.span.action.kind ??
              'unknown'
          ]
        : b.accentHex;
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

  // Overflow / ruler / count overlays.
  const overflow = useMemo(
    () =>
      computeOverflow({
        total: frames.length,
        startIndex: layout.startIndex,
        endIndex: layout.endIndex,
      }),
    [frames.length, layout.startIndex, layout.endIndex],
  );
  const visibleCount = layout.indices.length;
  const showRuler = shouldShowOrdinalRuler(visibleCount);

  const rulerTicks = useMemo(() => {
    if (!showRuler || frames.length <= 0) return [];
    const total = frames.length;
    const targetGapRaw = Math.max(50, Math.round(total / 12));
    // Round to a nice multiple (50/100/250/500/1000).
    const niceSteps = [50, 100, 250, 500, 1000];
    const gap =
      niceSteps.find((n) => n >= targetGapRaw) ??
      niceSteps[niceSteps.length - 1];
    const out: number[] = [];
    for (let n = 0; n <= total - 1; n += gap) out.push(n);
    if (out[out.length - 1] !== total - 1) out.push(total - 1);
    return out;
  }, [showRuler, frames.length]);

  const handleScrollToTop = () => {
    if (overflow.above > 0) setCurrentFrame(Math.max(0, layout.startIndex - 1));
  };
  const handleScrollToBottom = () => {
    if (overflow.below > 0)
      setCurrentFrame(Math.min(frames.length - 1, layout.endIndex + 1));
  };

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
              strokeWidth={NON_ACTIVE_EDGE_STROKE}
              strokeDasharray={e.isLookAhead ? '4 2' : undefined}
              opacity={
                e.isLookAhead ? 0.7 : NON_ACTIVE_EDGE_OPACITY
              }
              data-testid={`flow-edge-${e.key}`}
            />
          ),
        )}
      </svg>
      {showRuler && (
        <div
          className="flow-ordinal-ruler"
          data-testid="flow-ordinal-ruler"
          style={{ height: canvasHeight }}
        >
          {rulerTicks.map((t) => {
            // Distribute evenly: ordinal 0 at top, total-1 at bottom.
            const denom = Math.max(1, frames.length - 1);
            const top = (t / denom) * canvasHeight;
            return (
              <span
                key={t}
                className="flow-ordinal-tick"
                style={{ top: `${top}px` }}
              >
                {t}
              </span>
            );
          })}
        </div>
      )}
      <div className="flow-canvas-nodes" data-testid="flow-canvas-nodes">
        {positions.map((p) => {
          if (p.y + NODE_HEIGHT_DOM < 0 || p.y > canvasHeight) return null;
          const state = classifyState(p.i, currentFrame, 4);
          return (
            <FlowNodeDom
              key={p.span.id}
              span={p.span}
              state={state}
              x={p.x}
              y={p.y}
              width={p.width}
              height={NODE_HEIGHT_DOM}
              ordinal={p.i + 1}
              onClick={onSelectSpan}
            />
          );
        })}
      </div>
      {/* In-window count (AC27) */}
      <div
        className="flow-window-count"
        data-testid="flow-window-count"
      >
        {visibleCount} of {frames.length.toLocaleString()} visible
        {overflow.below > 0 && <> · {overflow.below.toLocaleString()} below</>}
      </div>
      {/* Above-window cue + chip (AC24) */}
      {overflow.above > 0 && (
        <>
          <div
            className="flow-overflow-cue flow-overflow-cue-top"
            aria-hidden="true"
          />
          <button
            type="button"
            className="flow-overflow-chip flow-overflow-chip-top"
            data-testid="flow-overflow-chip-top"
            onClick={handleScrollToTop}
            title="Scroll up"
          >
            ↑ +{overflow.above.toLocaleString()} above
          </button>
        </>
      )}
      {/* Below-window cue + chip (AC24) */}
      {overflow.below > 0 && (
        <>
          <div
            className="flow-overflow-cue flow-overflow-cue-bot"
            aria-hidden="true"
          />
          <button
            type="button"
            className="flow-overflow-chip flow-overflow-chip-bot"
            data-testid="flow-overflow-chip-bot"
            onClick={handleScrollToBottom}
            title="Scroll down"
          >
            ↓ +{overflow.below.toLocaleString()} below
          </button>
        </>
      )}
    </div>
  );
}

void NODE_HEIGHT;

export { MAX_CANVAS_HEIGHT_PX };
