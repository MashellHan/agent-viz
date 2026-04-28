import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import FlowView from '../src/replay/flow/FlowView';
import { useReplayStore } from '../src/replay/store';
import { buildDemoSpans } from '../src/replay/flow/demoLoop';

describe('FlowView composition', () => {
  it('mounts canvas + lane labels + mini-strip using demo spans when no session', () => {
    useReplayStore.getState().exitReplay();
    const { getByTestId, queryByTestId } = render(<FlowView />);
    expect(getByTestId('flow-view').getAttribute('data-demo')).toBe('true');
    expect(getByTestId('flow-canvas')).toBeDefined();
    expect(getByTestId('lane-label-strip')).toBeDefined();
    expect(getByTestId('lane-label-USER INPUT')).toBeDefined();
    expect(getByTestId('lane-label-TOOLING')).toBeDefined();
    expect(getByTestId('mini-timeline-strip')).toBeDefined();
    // flow-layout-redesign: in-canvas StepInspector retired; <Inspector>
    // mounts in App's page shell instead.
    expect(queryByTestId('step-inspector')).toBeNull();
  });

  it('uses real session spans when an active session is present', () => {
    useReplayStore.getState().enterReplay('s', 's', buildDemoSpans(), 0);
    const { getByTestId } = render(<FlowView />);
    expect(getByTestId('flow-view').getAttribute('data-demo')).toBe('false');
    useReplayStore.getState().exitReplay();
  });
});
