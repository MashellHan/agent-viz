import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { FlowCanvas } from '../src/replay/flow/FlowCanvas';
import type { Span } from '../src/types/agent';
import { MAX_CANVAS_HEIGHT_PX } from '../src/replay/flow/windowedPaint';

function mkSpan(i: number): Span {
  return {
    id: `s${i}`,
    sessionId: 'sess',
    timestamp: i * 10,
    isSidechain: false,
    action: { kind: 'bash', command: `echo ${i}`, timedOut: false },
    raw: {},
  };
}

describe('FlowCanvas windowed paint (Sev1 fix)', () => {
  it('caps the canvas backing-store height regardless of N', () => {
    const huge = Array.from({ length: 11_475 }, (_, i) => mkSpan(i));
    const { getByTestId } = render(
      <FlowCanvas frames={huge} currentFrame={5000} width={1259} height={600} />,
    );
    const stage = getByTestId('flow-canvas');
    const canvasHeight = Number(stage.getAttribute('data-canvas-height'));
    expect(canvasHeight).toBeGreaterThan(0);
    expect(canvasHeight).toBeLessThanOrEqual(MAX_CANVAS_HEIGHT_PX);
  });

  it('paints only the windowed slice (≤ ~36 spans) regardless of N', () => {
    const huge = Array.from({ length: 11_475 }, (_, i) => mkSpan(i));
    const { getByTestId } = render(
      <FlowCanvas frames={huge} currentFrame={5000} width={1259} height={600} />,
    );
    const stage = getByTestId('flow-canvas');
    const start = Number(stage.getAttribute('data-window-start'));
    const end = Number(stage.getAttribute('data-window-end'));
    expect(start).toBe(4970); // current - 30
    expect(end).toBe(5005); // current + 5
    expect(end - start + 1).toBeLessThanOrEqual(36);
  });

  it('clamps the window at the start of the session', () => {
    const session = Array.from({ length: 100 }, (_, i) => mkSpan(i));
    const { getByTestId } = render(
      <FlowCanvas frames={session} currentFrame={0} width={1259} height={600} />,
    );
    const stage = getByTestId('flow-canvas');
    expect(stage.getAttribute('data-window-start')).toBe('0');
    expect(stage.getAttribute('data-window-end')).toBe('5');
  });
});
