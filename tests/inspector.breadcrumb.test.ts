/**
 * Inspector breadcrumb format (flow-layout-redesign 02-design.md §3.2).
 *
 * Max 3 visible crumbs; deeper than 3 collapses to `first › … › last₂`.
 * Per-crumb truncation at 14 chars with `…`.
 */
import { describe, expect, it } from 'vitest';
import { formatBreadcrumb } from '../src/inspector/breadcrumb';

describe('formatBreadcrumb', () => {
  it('returns single-crumb path for root session only', () => {
    const out = formatBreadcrumb(['agent-viz']);
    expect(out.visible).toEqual(['agent-viz']);
    expect(out.elided).toBe(false);
  });

  it('returns 2 crumbs unchanged', () => {
    const out = formatBreadcrumb(['agent-viz', 'main']);
    expect(out.visible).toEqual(['agent-viz', 'main']);
    expect(out.elided).toBe(false);
  });

  it('returns 3 crumbs unchanged', () => {
    const out = formatBreadcrumb(['agent-viz', 'main', 'designer']);
    expect(out.visible).toEqual(['agent-viz', 'main', 'designer']);
    expect(out.elided).toBe(false);
  });

  it('elides middle when 4+ crumbs: first › … › last2', () => {
    const out = formatBreadcrumb(['agent-viz', 'main', 'pm', 'designer', 'research']);
    expect(out.visible).toEqual(['agent-viz', '…', 'designer', 'research']);
    expect(out.elided).toBe(true);
    expect(out.fullChain).toBe('agent-viz › main › pm › designer › research');
  });

  it('truncates per-crumb at 14 chars with ellipsis', () => {
    const out = formatBreadcrumb(['this-is-a-very-long-name', 'main']);
    expect(out.visible[0]).toBe('this-is-a-very…');
    expect(out.visible[0].length).toBe(15); // 14 + ellipsis char
    expect(out.visible[1]).toBe('main');
  });

  it('separator is rsaquo (›)', () => {
    expect(formatBreadcrumb(['a', 'b']).separator).toBe('›');
  });

  it('empty crumb list returns empty visible', () => {
    expect(formatBreadcrumb([]).visible).toEqual([]);
  });
});
