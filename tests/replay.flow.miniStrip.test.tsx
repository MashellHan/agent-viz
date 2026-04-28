import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { MiniTimelineStrip, selectTier } from '../src/replay/flow/MiniTimelineStrip';
import type { Span } from '../src/types/agent';

function mk(n: number): Span[] {
  const out: Span[] = [];
  for (let i = 0; i < n; i++) {
    out.push({
      id: `s${i}`,
      sessionId: 'sess',
      timestamp: i,
      isSidechain: false,
      action: i % 4 === 0 ? { kind: 'bash', command: 'x', timedOut: false }
        : i % 4 === 1 ? { kind: 'assistant_text', text: 't' }
        : i % 4 === 2 ? { kind: 'assistant_thinking', text: 'r' }
        : { kind: 'user_message', text: 'u', isMeta: false },
      raw: {},
    });
  }
  return out;
}

describe('MiniTimelineStrip tier selection', () => {
  it('boundaries: 400 stays in ticks, 401 → buckets, 1199 → buckets, 1200 → heatmap', () => {
    expect(selectTier(0)).toBe('ticks');
    expect(selectTier(400)).toBe('ticks');
    expect(selectTier(401)).toBe('buckets');
    expect(selectTier(1199)).toBe('buckets');
    expect(selectTier(1200)).toBe('heatmap');
    expect(selectTier(5000)).toBe('heatmap');
  });

  it('renders tier=ticks for n=10', () => {
    const { getByTestId } = render(<MiniTimelineStrip frames={mk(10)} currentFrame={0} />);
    expect(getByTestId('mini-timeline-strip').getAttribute('data-tier')).toBe('ticks');
  });

  it('renders tier=buckets for n=600', () => {
    const { getByTestId } = render(<MiniTimelineStrip frames={mk(600)} currentFrame={0} />);
    expect(getByTestId('mini-timeline-strip').getAttribute('data-tier')).toBe('buckets');
  });

  it('renders tier=heatmap for n=1500', () => {
    const { getByTestId } = render(<MiniTimelineStrip frames={mk(1500)} currentFrame={0} />);
    expect(getByTestId('mini-timeline-strip').getAttribute('data-tier')).toBe('heatmap');
  });

  it('always overlays a playhead line', () => {
    const { getByTestId } = render(<MiniTimelineStrip frames={mk(50)} currentFrame={25} />);
    expect(getByTestId('strip-playhead')).toBeDefined();
  });
});
