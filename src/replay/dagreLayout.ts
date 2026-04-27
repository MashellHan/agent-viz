/**
 * Two-pass Dagre layout for the Replay graph view.
 *
 * Pass 1 — for each `subagent_dispatch` group, lay out its child spans
 *          internally with a fresh dagre instance (rankdir TB). Records the
 *          group's bounding box.
 * Pass 2 — outer dagre over all top-level (depth-0) nodes + groups (each
 *          group treated as a single node sized by its bbox).
 *
 * Fallback: if the two-pass measurement exceeds `budgetMs`, return a
 * single-pass layout result with `nodesep: 12`. Caller logs the fallback.
 *
 * This module is pure — no React Flow imports, no DOM. It returns plain
 * `{ nodes, edges }` arrays the GraphView wraps into RF nodes.
 */

import dagre from 'dagre';
import type { Span } from '../types/agent';

export interface LayoutNode {
  id: string;
  /** Top-level x,y in the React Flow coordinate space. */
  x: number;
  y: number;
  width: number;
  height: number;
  span: Span;
  parentGroupId: string | null;
  /** Only set on group nodes themselves. */
  isGroup: boolean;
  /** For child nodes inside a group, position is relative to the group. */
  relX?: number;
  relY?: number;
}

export interface LayoutEdge {
  id: string;
  source: string;
  target: string;
  type: 'spine' | 'fork' | 'join' | 'mcp';
}

export interface LayoutResult {
  nodes: LayoutNode[];
  edges: LayoutEdge[];
  /** True if we fell back to single-pass. */
  singlePass: boolean;
  /** Layout time in ms (for logging). */
  layoutMs: number;
}

const NODE_W_DEFAULTS = {
  conversation: 280,
  toolCapsule: 200,
  mcpCapsule: 220,
  skillDiamond: 180,
  hookTriangle: 140,
  unknownDot: 100,
  subagentReturn: 160,
  groupHeader: 240,
} as const;

const NODE_H_DEFAULTS = {
  conversation: 80,
  toolCapsule: 44,
  mcpCapsule: 44,
  skillDiamond: 100,
  hookTriangle: 80,
  unknownDot: 32,
  subagentReturn: 36,
} as const;

export function nodeSizeForSpan(span: Span): { w: number; h: number } {
  const k = span.action.kind;
  switch (k) {
    case 'user_message':
    case 'assistant_text':
    case 'assistant_thinking':
      return { w: NODE_W_DEFAULTS.conversation, h: NODE_H_DEFAULTS.conversation };
    case 'mcp_tool_call':
      return { w: NODE_W_DEFAULTS.mcpCapsule, h: NODE_H_DEFAULTS.mcpCapsule };
    case 'skill_invoke':
      return { w: NODE_W_DEFAULTS.skillDiamond, h: NODE_H_DEFAULTS.skillDiamond };
    case 'hook_fired':
      return { w: NODE_W_DEFAULTS.hookTriangle, h: NODE_H_DEFAULTS.hookTriangle };
    case 'unknown':
      return { w: NODE_W_DEFAULTS.unknownDot, h: NODE_H_DEFAULTS.unknownDot };
    case 'subagent_return':
      return { w: NODE_W_DEFAULTS.subagentReturn, h: NODE_H_DEFAULTS.subagentReturn };
    case 'subagent_dispatch':
      return { w: NODE_W_DEFAULTS.groupHeader, h: 60 };
    default:
      return { w: NODE_W_DEFAULTS.toolCapsule, h: NODE_H_DEFAULTS.toolCapsule };
  }
}

interface BuildOpts {
  budgetMs?: number;
  forceSinglePass?: boolean;
}

/**
 * Build Dagre-laid-out nodes & edges.
 *
 * Group structure: a `subagent_dispatch` opens a group; every following span
 * with `isSidechain: true` whose stack-depth matches goes inside; the
 * matching `subagent_return` closes the group.
 *
 * Defensive guards:
 *   - Sessions over `MAX_NODES_HARD` (default 1500) skip dagre entirely and
 *     use a deterministic vertical strip fallback. Real agent-viz sessions
 *     reach 3000+ spans which blow dagre's recursive DFS stack (dagre
 *     `acyclic.js` walks edges with un-trampolined recursion).
 *   - Any layout exception falls back to the same vertical strip rather
 *     than rendering an empty canvas.
 */
const MAX_NODES_HARD = 1500;

export function layoutGraph(frames: Span[], opts: BuildOpts = {}): LayoutResult {
  const t0 = perfNow();
  const budget = opts.budgetMs ?? 200;

  if (frames.length === 0) {
    return { nodes: [], edges: [], singlePass: true, layoutMs: 0 };
  }
  if (frames.length > MAX_NODES_HARD && !opts.forceSinglePass) {
    return verticalStripFallback(frames, t0);
  }

  try {
    return layoutGraphInner(frames, opts, t0, budget);
  } catch {
    return verticalStripFallback(frames, t0);
  }
}

function layoutGraphInner(frames: Span[], opts: BuildOpts, t0: number, budget: number): LayoutResult {
  // Pass 1: walk frames, classify into top-level vs grouped.
  type GroupInfo = {
    dispatchSpan: Span;
    returnSpan?: Span;
    children: Span[];
  };
  const groups: GroupInfo[] = [];
  const groupStack: GroupInfo[] = [];
  const topLevel: Span[] = [];
  const childToGroup = new Map<string, GroupInfo>();

  for (const sp of frames) {
    if (sp.action.kind === 'subagent_dispatch') {
      const g: GroupInfo = { dispatchSpan: sp, children: [] };
      groups.push(g);
      if (groupStack.length === 0) topLevel.push(sp);
      else {
        groupStack[groupStack.length - 1].children.push(sp);
        childToGroup.set(sp.id, groupStack[groupStack.length - 1]);
      }
      groupStack.push(g);
    } else if (sp.action.kind === 'subagent_return') {
      if (groupStack.length > 0) {
        const g = groupStack.pop()!;
        g.returnSpan = sp;
        g.children.push(sp);
        childToGroup.set(sp.id, g);
      } else {
        topLevel.push(sp);
      }
    } else {
      if (groupStack.length > 0 && sp.isSidechain) {
        const g = groupStack[groupStack.length - 1];
        g.children.push(sp);
        childToGroup.set(sp.id, g);
      } else {
        topLevel.push(sp);
      }
    }
  }

  if (opts.forceSinglePass) {
    return singlePass(frames, t0);
  }

  // Pass 2 (inner): lay out each group's children with its own dagre.
  const groupBBox = new Map<string, { w: number; h: number; relPos: Map<string, { x: number; y: number }> }>();
  for (const g of groups) {
    const inner = new dagre.graphlib.Graph();
    inner.setGraph({ rankdir: 'TB', nodesep: 24, ranksep: 36, marginx: 16, marginy: 32 });
    inner.setDefaultEdgeLabel(() => ({}));
    if (g.children.length === 0) {
      // Empty group — give it a tiny placeholder size.
      groupBBox.set(g.dispatchSpan.id, { w: NODE_W_DEFAULTS.groupHeader, h: 80, relPos: new Map() });
      continue;
    }
    for (const c of g.children) {
      const { w, h } = nodeSizeForSpan(c);
      inner.setNode(c.id, { width: w, height: h });
    }
    // Spine edges between consecutive children.
    for (let i = 1; i < g.children.length; i++) {
      const prev = g.children[i - 1];
      const cur = g.children[i];
      // Don't draw edges INTO another nested group's content from outside;
      // children whose group is `g` directly have parentGroupId === g.dispatchSpan.id.
      // For simplicity, link consecutive direct children only.
      if (childToGroup.get(prev.id) === g && childToGroup.get(cur.id) === g) {
        inner.setEdge(prev.id, cur.id);
      }
    }
    dagre.layout(inner);
    const relPos = new Map<string, { x: number; y: number }>();
    let maxX = 0;
    let maxY = 0;
    for (const c of g.children) {
      const n = inner.node(c.id);
      if (!n) continue;
      relPos.set(c.id, { x: n.x - n.width / 2, y: n.y - n.height / 2 });
      maxX = Math.max(maxX, n.x + n.width / 2);
      maxY = Math.max(maxY, n.y + n.height / 2);
    }
    groupBBox.set(g.dispatchSpan.id, {
      w: Math.max(NODE_W_DEFAULTS.groupHeader, maxX + 16),
      h: Math.max(60, maxY + 16),
      relPos,
    });
  }

  // Check budget after inner pass.
  const innerMs = perfNow() - t0;
  if (innerMs > budget) {
    return singlePass(frames, t0);
  }

  // Pass 2 (outer): lay out top-level nodes (groups treated as single nodes).
  const outer = new dagre.graphlib.Graph();
  outer.setGraph({ rankdir: 'TB', nodesep: 32, ranksep: 48, marginx: 24, marginy: 24 });
  outer.setDefaultEdgeLabel(() => ({}));
  for (const sp of topLevel) {
    if (sp.action.kind === 'subagent_dispatch') {
      const bb = groupBBox.get(sp.id)!;
      outer.setNode(sp.id, { width: bb.w, height: bb.h });
    } else {
      const { w, h } = nodeSizeForSpan(sp);
      outer.setNode(sp.id, { width: w, height: h });
    }
  }
  for (let i = 1; i < topLevel.length; i++) {
    outer.setEdge(topLevel[i - 1].id, topLevel[i].id);
  }
  dagre.layout(outer);

  // Materialize nodes.
  const nodes: LayoutNode[] = [];
  for (const sp of topLevel) {
    const n = outer.node(sp.id);
    if (!n) continue;
    const x = n.x - n.width / 2;
    const y = n.y - n.height / 2;
    if (sp.action.kind === 'subagent_dispatch') {
      const bb = groupBBox.get(sp.id)!;
      nodes.push({
        id: sp.id,
        x,
        y,
        width: bb.w,
        height: bb.h,
        span: sp,
        parentGroupId: null,
        isGroup: true,
      });
      // Children placed RELATIVE to the group node (React Flow `parentNode`).
      for (const c of (groups.find((g) => g.dispatchSpan.id === sp.id)?.children ?? [])) {
        const rp = bb.relPos.get(c.id);
        if (!rp) continue;
        const sz = nodeSizeForSpan(c);
        nodes.push({
          id: c.id,
          x: x + rp.x,
          y: y + rp.y,
          width: sz.w,
          height: sz.h,
          span: c,
          parentGroupId: sp.id,
          isGroup: false,
          relX: rp.x,
          relY: rp.y,
        });
      }
    } else {
      const sz = nodeSizeForSpan(sp);
      nodes.push({
        id: sp.id,
        x,
        y,
        width: sz.w,
        height: sz.h,
        span: sp,
        parentGroupId: null,
        isGroup: false,
      });
    }
  }

  // Edges: spine between consecutive top-level; fork from dispatch to first
  // child; join from last child to return.
  const edges: LayoutEdge[] = [];
  for (let i = 1; i < topLevel.length; i++) {
    edges.push({
      id: `e-${topLevel[i - 1].id}-${topLevel[i].id}`,
      source: topLevel[i - 1].id,
      target: topLevel[i].id,
      type: 'spine',
    });
  }
  for (const g of groups) {
    if (g.children.length === 0) continue;
    edges.push({
      id: `fork-${g.dispatchSpan.id}-${g.children[0].id}`,
      source: g.dispatchSpan.id,
      target: g.children[0].id,
      type: 'fork',
    });
    if (g.returnSpan) {
      const last = g.children[g.children.length - 1];
      if (last.id !== g.returnSpan.id) {
        edges.push({
          id: `join-${last.id}-${g.returnSpan.id}`,
          source: last.id,
          target: g.returnSpan.id,
          type: 'join',
        });
      }
    }
    // Inner spine edges between direct children.
    let prev: Span | null = null;
    for (const c of g.children) {
      if (childToGroup.get(c.id) !== g) continue;
      if (prev) {
        edges.push({
          id: `e-${prev.id}-${c.id}`,
          source: prev.id,
          target: c.id,
          type: 'spine',
        });
      }
      prev = c;
    }
  }

  return {
    nodes,
    edges,
    singlePass: false,
    layoutMs: perfNow() - t0,
  };
}

function singlePass(frames: Span[], t0: number): LayoutResult {
  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: 'TB', nodesep: 12, ranksep: 36, marginx: 24, marginy: 24 });
  g.setDefaultEdgeLabel(() => ({}));
  for (const sp of frames) {
    const { w, h } = nodeSizeForSpan(sp);
    g.setNode(sp.id, { width: w, height: h });
  }
  for (let i = 1; i < frames.length; i++) {
    g.setEdge(frames[i - 1].id, frames[i].id);
  }
  dagre.layout(g);
  const nodes: LayoutNode[] = [];
  for (const sp of frames) {
    const n = g.node(sp.id);
    if (!n) continue;
    const sz = nodeSizeForSpan(sp);
    nodes.push({
      id: sp.id,
      x: n.x - n.width / 2,
      y: n.y - n.height / 2,
      width: sz.w,
      height: sz.h,
      span: sp,
      parentGroupId: null,
      isGroup: false,
    });
  }
  const edges: LayoutEdge[] = [];
  for (let i = 1; i < frames.length; i++) {
    edges.push({
      id: `e-${frames[i - 1].id}-${frames[i].id}`,
      source: frames[i - 1].id,
      target: frames[i].id,
      type: 'spine',
    });
  }
  return { nodes, edges, singlePass: true, layoutMs: perfNow() - t0 };
}

function perfNow(): number {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}

/**
 * Stack-safe fallback used for huge sessions (or when dagre throws).
 * Lays every span out as a deterministic vertical strip — no edges, no
 * groups — so the user at least sees a navigable canvas instead of an
 * empty box. Real shipping sessions hit this path because dagre's
 * `acyclic.js` walks edges with un-trampolined recursion that overflows
 * around 800-1200 chained nodes (verified via stack-overflow repro test).
 */
function verticalStripFallback(frames: Span[], t0: number): LayoutResult {
  const VSTEP = 64;
  const COL_W = 280;
  const nodes: LayoutNode[] = [];
  for (let i = 0; i < frames.length; i++) {
    const sp = frames[i];
    const { w, h } = nodeSizeForSpan(sp);
    nodes.push({
      id: sp.id,
      x: 0,
      y: i * VSTEP,
      width: Math.min(w, COL_W),
      height: h,
      span: sp,
      parentGroupId: null,
      isGroup: false,
    });
  }
  // Skip edges entirely in fallback — drawing 3000 SVG paths kills FPS,
  // and the spine is implicit in the vertical ordering.
  return { nodes, edges: [], singlePass: true, layoutMs: perfNow() - t0 };
}
