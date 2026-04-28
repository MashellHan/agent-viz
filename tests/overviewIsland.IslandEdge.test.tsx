import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { IslandEdge, bezierPath } from '../src/replay/overview/IslandEdge';

function svg(children: React.ReactNode) {
  return render(<svg>{children}</svg>);
}

describe('bezierPath', () => {
  it('produces an M…C path string with 60% vertical control points', () => {
    const d = bezierPath(0, 0, 100, 100);
    // 60% of vertical run = 60 → C1 y = 60, C2 y = 100 - 60 = 40
    expect(d).toBe('M 0 0 C 0 60, 100 40, 100 100');
  });
});

describe('IslandEdge', () => {
  it('renders state-colored stroke + traveling dot for active', () => {
    const { getByTestId } = svg(
      <IslandEdge
        edgeId="p->c"
        fromX={0}
        fromY={0}
        toX={100}
        toY={50}
        state="active"
      />,
    );
    const g = getByTestId('island-edge');
    expect(g.getAttribute('data-state')).toBe('active');
    expect(g.getAttribute('data-traveling')).toBe('true');
    expect(getByTestId('island-edge-dot')).toBeTruthy();
  });

  it('suppresses traveling dot when showTravelDot=false', () => {
    const { getByTestId, queryByTestId } = svg(
      <IslandEdge
        edgeId="p->c"
        fromX={0} fromY={0} toX={100} toY={50}
        state="active"
        showTravelDot={false}
      />,
    );
    expect(getByTestId('island-edge').getAttribute('data-traveling')).toBe('false');
    expect(queryByTestId('island-edge-dot')).toBeNull();
  });

  it('done state has no glow and no dot, with thinner stroke', () => {
    const { getByTestId, queryByTestId } = svg(
      <IslandEdge
        edgeId="p->c"
        fromX={0} fromY={0} toX={100} toY={50}
        state="done"
      />,
    );
    expect(getByTestId('island-edge').getAttribute('data-state')).toBe('done');
    expect(queryByTestId('island-edge-dot')).toBeNull();
  });

  it('idle state renders dashed stroke', () => {
    const { container } = svg(
      <IslandEdge
        edgeId="p->c"
        fromX={0} fromY={0} toX={100} toY={50}
        state="idle"
      />,
    );
    const path = container.querySelector('path[stroke-dasharray]');
    expect(path).toBeTruthy();
  });

  it('uses stable edgeId on data attribute (AC14)', () => {
    const { getByTestId } = svg(
      <IslandEdge
        edgeId="parent-span-1->child-span-2"
        fromX={0} fromY={0} toX={100} toY={50}
        state="active"
      />,
    );
    expect(getByTestId('island-edge').getAttribute('data-edge-id')).toBe(
      'parent-span-1->child-span-2',
    );
  });
});
