import { describe, expect, it } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { IslandExpandedOverlay } from '../src/replay/overview/IslandExpandedOverlay';
import type { OverviewChild } from '../src/replay/selectors/deriveOverviewModel';

function mkChild(over: Partial<OverviewChild> = {}): OverviewChild {
  return {
    id: 'sub-1',
    kind: 'subagent_dispatch',
    agentType: 'dev',
    filesTouchedCount: 4,
    lastActivity: 0,
    status: 'active',
    nestedCount: 0,
    ...over,
  };
}

describe('IslandExpandedOverlay', () => {
  const originBox = { x: 100, y: 100, width: 280, height: 96 };

  it('renders header with agent type, status, close button', () => {
    render(
      <IslandExpandedOverlay
        child={mkChild()}
        originBox={originBox}
        onClose={() => {}}
      />,
    );
    expect(screen.getByTestId('island-expanded-overlay')).toBeInTheDocument();
    expect(screen.getByTestId('overlay-status').textContent).toBe('ACTIVE');
    expect(screen.getByTestId('overlay-close')).toBeInTheDocument();
  });

  it('renders current tool when present', () => {
    render(
      <IslandExpandedOverlay
        child={mkChild({
          currentTool: { spanId: 't', kind: 'file_edit', primaryArg: 'token.ts:42', startedAt: 0 },
        })}
        originBox={originBox}
        onClose={() => {}}
      />,
    );
    expect(screen.getByTestId('overlay-tool').textContent).toContain('token.ts');
  });

  it('Esc fires onClose', () => {
    let closed = false;
    render(
      <IslandExpandedOverlay
        child={mkChild()}
        originBox={originBox}
        onClose={() => (closed = true)}
      />,
    );
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(closed).toBe(true);
  });

  it('clicking the close button fires onClose', () => {
    let closed = false;
    render(
      <IslandExpandedOverlay
        child={mkChild()}
        originBox={originBox}
        onClose={() => (closed = true)}
      />,
    );
    fireEvent.click(screen.getByTestId('overlay-close'));
    expect(closed).toBe(true);
  });

  it('"r" key fires onOpenInReplay when provided', () => {
    let opened = false;
    render(
      <IslandExpandedOverlay
        child={mkChild()}
        originBox={originBox}
        onClose={() => {}}
        onOpenInReplay={() => (opened = true)}
      />,
    );
    fireEvent.keyDown(document, { key: 'r' });
    expect(opened).toBe(true);
  });

  it('exposes role=region with descriptive aria-label', () => {
    render(
      <IslandExpandedOverlay
        child={mkChild({ agentType: 'qa' })}
        originBox={originBox}
        onClose={() => {}}
      />,
    );
    const overlay = screen.getByTestId('island-expanded-overlay');
    expect(overlay.getAttribute('role')).toBe('region');
    expect(overlay.getAttribute('aria-label')).toContain('qa');
  });
});
