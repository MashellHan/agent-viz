/**
 * Iter-3 chained edge spine + stable particle path id.
 *
 * Iter-2 painted only one edge (current↔current-1). Iter-3 paints the
 * full painted-window chain and the active edge gets the particle group
 * with a stable, deterministic path id ("active-edge"), so that
 * <animateMotion> does not cold-start on every render at 1×.
 *
 * We mount FlowCanvas with a 12-span synthetic session at currentFrame=4
 * and assert:
 *   - ≥ 3 edges rendered in the chain (multiple `flow-edge-*` paths +
 *     the one EdgeWithParticles `<g data-testid="edge-with-particles">`).
 *   - The particle group's path uses the stable id "active-edge".
 *   - Re-rendering with the same currentFrame keeps the path id stable
 *     (the literal "active-edge", not a per-render useId() hash).
 */
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { FlowCanvas } from '../src/replay/flow/FlowCanvas';
import type { Span } from '../src/types/agent';

function makeSpans(n: number): Span[] {
  const kinds = [
    'user_message', 'assistant_text', 'assistant_thinking',
    'file_read', 'file_edit', 'bash', 'mcp_tool_call', 'subagent_dispatch',
  ] as const;
  return Array.from({ length: n }, (_, i) => {
    const kind = kinds[i % kinds.length];
    let action: Span['action'];
    switch (kind) {
      case 'user_message':
        action = { kind, text: `hi ${i}`, isMeta: false }; break;
      case 'assistant_text':
        action = { kind, text: `say ${i}`, isMeta: false }; break;
      case 'assistant_thinking':
        action = { kind, text: `think ${i}`, isMeta: false }; break;
      case 'file_read':
        action = { kind, filePath: `src/${i}.ts` }; break;
      case 'file_edit':
        action = { kind, filePath: `src/${i}.ts`, replaceAll: false, oldString: 'a', newString: 'b' }; break;
      case 'bash':
        action = { kind, command: `echo ${i}`, exitCode: 0 }; break;
      case 'mcp_tool_call':
        action = { kind, server: 'srv', tool: 'tl', ok: true, args: {}, result: {} }; break;
      case 'subagent_dispatch':
        action = { kind, agentType: 'pm', prompt: 'go' }; break;
    }
    return { id: `s-${i}`, sessionId: 'sess', timestamp: i * 100, isSidechain: false, action, raw: {} };
  });
}

describe('FlowCanvas iter-3 chained edge spine', () => {
  it('renders ≥ 3 edges in the painted-window chain', () => {
    const spans = makeSpans(12);
    const { container } = render(
      <FlowCanvas frames={spans} currentFrame={4} width={800} height={600} />,
    );
    const dashedOrSolidPaths = container.querySelectorAll('[data-testid^="flow-edge-"]');
    const particleGroup = container.querySelectorAll('[data-testid="edge-with-particles"]');
    // Total edges = static paths + the one particle-bearing active edge group.
    const total = dashedOrSolidPaths.length + particleGroup.length;
    expect(total).toBeGreaterThanOrEqual(3);
  });

  it('active edge particle group uses the stable path id "active-edge"', () => {
    const spans = makeSpans(12);
    const { container } = render(
      <FlowCanvas frames={spans} currentFrame={4} width={800} height={600} />,
    );
    const group = container.querySelector('[data-testid="edge-with-particles"]');
    expect(group).not.toBeNull();
    expect(group!.getAttribute('data-path-id')).toBe('active-edge');
    const path = group!.querySelector('path');
    expect(path?.getAttribute('id')).toBe('active-edge');
  });

  it('re-render with same currentFrame keeps the active-edge path id literal-stable', () => {
    const spans = makeSpans(12);
    const { container, rerender } = render(
      <FlowCanvas frames={spans} currentFrame={4} width={800} height={600} />,
    );
    const before = container.querySelector('[data-testid="edge-with-particles"]')?.getAttribute('data-path-id');
    rerender(<FlowCanvas frames={spans} currentFrame={4} width={800} height={600} />);
    const after = container.querySelector('[data-testid="edge-with-particles"]')?.getAttribute('data-path-id');
    expect(before).toBe('active-edge');
    expect(after).toBe('active-edge');
  });

  it('advancing currentFrame still uses the SAME stable id (not per-frame useId hash)', () => {
    const spans = makeSpans(12);
    const { container, rerender } = render(
      <FlowCanvas frames={spans} currentFrame={4} width={800} height={600} />,
    );
    rerender(<FlowCanvas frames={spans} currentFrame={5} width={800} height={600} />);
    const group = container.querySelector('[data-testid="edge-with-particles"]');
    expect(group?.getAttribute('data-path-id')).toBe('active-edge');
  });

  it('every painted node is rendered as a DOM <article class="flow-node"> with crisp text content', () => {
    const spans = makeSpans(12);
    const { container } = render(
      <FlowCanvas frames={spans} currentFrame={4} width={800} height={600} />,
    );
    const articles = container.querySelectorAll('article.flow-node');
    // Painted-window is bounded; expect at least a few rendered.
    expect(articles.length).toBeGreaterThanOrEqual(3);
    // Each must have a kind label rendered as DOM text (this is the iter-3
    // visual-fix bar — iter-2 rendered nothing inside the box).
    for (const a of Array.from(articles).slice(0, 5)) {
      const label = a.querySelector('[data-testid="flow-node-label"]');
      expect(label?.textContent ?? '').toMatch(/[A-Z]+/);
    }
  });
});
