/**
 * Regression: GraphView must mount React Flow with at least one node when
 * the active session has frames. This is the floor against the iter1 bug
 * where Graph view rendered as an empty white box.
 *
 * We don't try to render the full ReactFlow component (jsdom doesn't paint
 * an SVG), so we assert at the data layer: the layoutGraph output that
 * GraphView feeds into ReactFlow must produce ≥1 node and the rendered
 * .graph-canvas wrapper must mount.
 */
import { render, screen } from '@testing-library/react';
import { describe, expect, it, beforeEach } from 'vitest';
import { GraphView } from '../src/replay/GraphView';
import { useReplayStore } from '../src/replay/store';
import { layoutGraph } from '../src/replay/dagreLayout';
import type { AgentAction, Span } from '../src/types/agent';

let counter = 0;
function mk(action: AgentAction, opts: Partial<Span> = {}): Span {
  counter += 1;
  return {
    id: `s${counter}`,
    sessionId: 'sess',
    timestamp: counter,
    isSidechain: false,
    action,
    raw: {},
    ...opts,
  };
}

beforeEach(() => {
  counter = 0;
  useReplayStore.setState({
    activeSessionId: null,
    sessions: new Map(),
    currentFrame: 0,
    selectedSpanId: null,
    breadcrumb: [],
  });
});

describe('GraphView regression: white-canvas iter1 bug', () => {
  it('layoutGraph produces ≥1 node for a non-empty session', () => {
    const frames: Span[] = [
      mk({ kind: 'user_message', text: 'hi', isMeta: false }),
      mk({ kind: 'assistant_text', text: 'hello' }),
      mk({ kind: 'bash', command: 'ls', timedOut: false }),
    ];
    const layout = layoutGraph(frames);
    expect(layout.nodes.length).toBeGreaterThanOrEqual(frames.length);
  });

  it('mounts .graph-canvas wrapper when frames are present', () => {
    const frames: Span[] = [
      mk({ kind: 'user_message', text: 'hi', isMeta: false }),
      mk({ kind: 'assistant_text', text: 'hello' }),
    ];
    useReplayStore.getState().enterReplay('sess', 'sess', frames, 0);
    render(<GraphView />);
    const canvas = screen.getByTestId('graph-view');
    expect(canvas).toBeInTheDocument();
    // data-single-pass attribute should be set (either "true" or "false").
    const sp = canvas.getAttribute('data-single-pass');
    expect(sp === 'true' || sp === 'false').toBe(true);
  });

  it('handles a 200-span synthetic session without throwing or producing 0 nodes', () => {
    const frames: Span[] = [];
    for (let i = 0; i < 200; i++) {
      frames.push(
        mk(
          i % 5 === 0
            ? { kind: 'bash', command: `cmd-${i}`, timedOut: false }
            : { kind: 'assistant_text', text: `t-${i}` },
        ),
      );
    }
    const layout = layoutGraph(frames);
    expect(layout.nodes.length).toBeGreaterThan(0);
    // Either two-pass succeeded, or single-pass fallback ran — both fine,
    // but neither may return 0 nodes against a real (non-empty) input.
  });
});
