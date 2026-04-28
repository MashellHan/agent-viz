/**
 * FlowNode — drawing helpers for FlowCanvas. The canvas paints rounded
 * rectangles per kind; per-kind icon glyphs are layered as absolutely-
 * positioned <KindIcon/> overlays in FlowCanvas (canvas2D + foreign DOM
 * is the simplest path to crisp 14px glyphs without bitmap-baking icons).
 *
 * `drawFlowNode(ctx, node, state)` returns the bounds it would draw and
 * exits early when ctx is null (test-friendly).
 */
import type { Span } from '../../types/agent';

export type FlowNodeState = 'past' | 'active' | 'future-fading' | 'future';

export interface FlowNodeRenderInput {
  span: Span;
  /** Lane center x (canvas coords). */
  laneX: number;
  /** Lane band width (canvas coords) — used to clamp node width. */
  laneWidth: number;
  /** Vertical position (canvas coords). */
  y: number;
  /** Per-kind accent (CSS color or hex). */
  accent: string;
}

export interface FlowNodeBounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const NODE_WIDTH = 140;
export const NODE_HEIGHT = 40;
export const NODE_RADIUS = 6;

export function drawFlowNode(
  ctx: CanvasRenderingContext2D | null,
  input: FlowNodeRenderInput,
  state: FlowNodeState,
): FlowNodeBounds {
  const w = Math.min(NODE_WIDTH, Math.max(40, input.laneWidth - 16));
  const x = input.laneX - w / 2;
  const y = input.y;
  const bounds: FlowNodeBounds = { x, y, w, h: NODE_HEIGHT };
  if (!ctx) return bounds;

  ctx.save();
  // Opacity per state.
  const opacity =
    state === 'past' ? 0.25
      : state === 'future' ? 0
      : state === 'future-fading' ? 0.6
      : 1;
  ctx.globalAlpha = opacity;
  // Rounded rect fill.
  roundRect(ctx, x, y, w, NODE_HEIGHT, NODE_RADIUS);
  ctx.fillStyle = input.accent;
  ctx.fill();
  // Outline.
  ctx.lineWidth = state === 'active' ? 2 : 1;
  ctx.strokeStyle = state === 'active' ? '#FFFFFF' : 'rgba(255,255,255,0.18)';
  ctx.stroke();
  ctx.restore();
  return bounds;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Per-frame state classifier used by FlowCanvas. The fade-in window
 * (future-fading) is the 600 ms before the node becomes the playhead.
 */
export function classifyState(
  nodeFrame: number,
  currentFrame: number,
  fadeInLeadFrames = 4,
): FlowNodeState {
  if (nodeFrame < currentFrame) return 'past';
  if (nodeFrame === currentFrame) return 'active';
  if (nodeFrame - currentFrame <= fadeInLeadFrames) return 'future-fading';
  return 'future';
}
