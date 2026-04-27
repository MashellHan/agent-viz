/**
 * Sub-agent bracket / depth math.
 *
 * Spans carry `parentId` + `isSidechain`. A sub-agent group begins at a
 * `subagent_dispatch` span and contains every following sidechain span whose
 * `parentId` chains back to that dispatch (transitively). The chain ends at
 * the matching `subagent_return`.
 *
 * In timeline view we render up to 4 levels of nesting. Each level steps the
 * bracket opacity down (70 / 55 / 40 / 25 % roughly — multiplier 0.85 each
 * level starting from 70%).
 *
 * This module is pure: in → array of `{ depth, bracketGlyph }` aligned 1:1
 * with the input frames.
 */

import type { Span } from '../types/agent';

export type BracketGlyph = 'start' | 'mid' | 'end' | null;

export interface BracketInfo {
  depth: number; // 0 = main thread; 1..4 = nesting level
  glyph: BracketGlyph; // ╭ start, │ mid, ╰ end, null when no bracket
  capped: boolean; // true if depth > 4 in source data (rendered as depth=4 + chip)
  rawDepth: number; // actual depth ignoring cap
}

const MAX_RENDERED_DEPTH = 4;

/**
 * Build a parent-id → depth map by walking the spans in chronological order.
 * Depth 0 = main thread. Each `subagent_dispatch` opens a new sub-agent at
 * depth+1. Each `subagent_return` closes it.
 *
 * For sidechain spans whose parentId we cannot resolve (parent not in array),
 * we fall back to "still inside the most recently opened sub-agent" — this
 * matches what users expect visually.
 */
export function computeBracketInfo(frames: Span[]): BracketInfo[] {
  const out: BracketInfo[] = [];
  // Stack entries: { dispatchId, agentType, returnSeen }
  type StackEntry = { dispatchId: string; childIds: Set<string> };
  const stack: StackEntry[] = [];
  // For each span, decide the depth.
  for (let i = 0; i < frames.length; i++) {
    const sp = frames[i];
    const prevDepth = stack.length;
    let depth = prevDepth;
    let glyph: BracketGlyph = null;

    if (sp.action.kind === 'subagent_dispatch') {
      // Opens a new bracket at depth+1.
      const newEntry: StackEntry = {
        dispatchId: sp.id,
        childIds: new Set(),
      };
      stack.push(newEntry);
      depth = stack.length; // new depth = inside the just-pushed group
      glyph = 'start';
    } else if (sp.action.kind === 'subagent_return') {
      // Closes the most recent bracket. The return belongs to that bracket.
      if (stack.length > 0) {
        depth = stack.length;
        glyph = 'end';
        stack.pop();
      } else {
        depth = 0;
        glyph = null;
      }
    } else {
      // Mid-bracket span if we're inside any open sub-agent AND the span is
      // sidechain or chains to an open dispatch.
      if (stack.length > 0 && sp.isSidechain) {
        depth = stack.length;
        glyph = 'mid';
        // Track the parent chain so future spans can resolve.
        if (sp.parentId) stack[stack.length - 1].childIds.add(sp.id);
      } else {
        depth = 0;
        glyph = null;
      }
    }

    const rawDepth = depth;
    const capped = depth > MAX_RENDERED_DEPTH;
    if (capped) depth = MAX_RENDERED_DEPTH;

    out.push({ depth, glyph, capped, rawDepth });
  }
  return out;
}

/** Bracket opacity per depth level (depth 1=0.70, 2=0.55, 3=0.40, 4=0.25). */
export function bracketOpacityForDepth(depth: number): number {
  if (depth <= 0) return 0;
  // 0.70 → 0.55 → 0.40 → 0.25 (decrement 0.15 per level)
  const op = 0.7 - (depth - 1) * 0.15;
  return Math.max(0.1, Math.min(1, op));
}

export { MAX_RENDERED_DEPTH };
