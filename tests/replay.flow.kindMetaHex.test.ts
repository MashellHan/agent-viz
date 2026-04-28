/**
 * Iter-3 regression: KIND_META_HEX literal-hex table.
 *
 * Iter-2 Sev1 root cause was Canvas2D rejecting `var(--kind-mcp)` strings
 * silently and falling back to default fill, producing the empty-rectangle
 * bug. KIND_META_HEX is the literal-hex mirror of KIND_META.color used by
 * any Canvas2D consumer (lane bands, debug overlays, the FlowNodeDom
 * gradient string). This test enforces that:
 *
 *   1. The key set matches KIND_META exactly (every kind covered).
 *   2. Every value is a literal `#rrggbb` hex (no `var(...)`, no `rgb()`,
 *      no named colors). If anyone re-introduces a `var(...)` it will be
 *      caught here, not in a real-shell screenshot.
 */
import { describe, expect, it } from 'vitest';
import { KIND_META, KIND_META_HEX } from '../src/components/KindIcon';

const HEX_6 = /^#[0-9a-fA-F]{6}$/;

describe('KIND_META_HEX (iter-3 Canvas2D safety table)', () => {
  it('covers every key in KIND_META', () => {
    const metaKeys = Object.keys(KIND_META).sort();
    const hexKeys = Object.keys(KIND_META_HEX).sort();
    expect(hexKeys).toEqual(metaKeys);
  });

  it('every value is a literal #rrggbb (no var(), no rgb(), no name)', () => {
    for (const [k, v] of Object.entries(KIND_META_HEX)) {
      expect(v, `KIND_META_HEX[${k}] = ${v}`).toMatch(HEX_6);
      expect(v).not.toContain('var(');
      expect(v).not.toContain('rgb');
    }
  });

  it('the iter-2 culprits (mcp_tool_call, file_edit, subagent_dispatch) resolve to canonical palette values', () => {
    expect(KIND_META_HEX.mcp_tool_call).toBe('#64D2FF');
    expect(KIND_META_HEX.file_edit).toBe('#0A84FF');
    expect(KIND_META_HEX.subagent_dispatch).toBe('#FF9F0A');
  });
});
