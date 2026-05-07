import { render, screen, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MainAgentTier } from '../src/replay/MainAgentTier';
import { useReplayStore } from '../src/replay/store';

function reset() {
  useReplayStore.setState({ selection: null });
}

describe('MainAgentTier — main-agent-panel-clickable B1', () => {
  beforeEach(reset);
  afterEach(reset);

  it('the tier section is a button (role=button, tabIndex=0, aria-label)', () => {
    render(
      <MainAgentTier sessionId="s1">
        <div>child</div>
      </MainAgentTier>,
    );
    const tier = screen.getByTestId('main-agent-tier');
    expect(tier).toHaveAttribute('role', 'button');
    expect(tier.tabIndex).toBe(0);
    expect(tier.getAttribute('aria-label')).toMatch(
      /Main agent.*open conversation in Inspector/i,
    );
  });

  it('clicking anywhere inside the tier (even a deep child) selects the main agent', () => {
    render(
      <MainAgentTier sessionId="sess-1">
        <div data-testid="child-deep">
          <span data-testid="grand-child">deep</span>
        </div>
      </MainAgentTier>,
    );
    fireEvent.click(screen.getByTestId('grand-child'));
    const sel = useReplayStore.getState().selection;
    expect(sel).toEqual({ kind: 'agent', sessionId: 'sess-1', agentId: 'main' });
  });

  it('Enter key on the focused tier fires setSelection', () => {
    render(
      <MainAgentTier sessionId="sess-2">
        <div>child</div>
      </MainAgentTier>,
    );
    const tier = screen.getByTestId('main-agent-tier');
    tier.focus();
    fireEvent.keyDown(tier, { key: 'Enter' });
    expect(useReplayStore.getState().selection).toEqual({
      kind: 'agent',
      sessionId: 'sess-2',
      agentId: 'main',
    });
  });

  it('Space key on the focused tier fires setSelection (and prevents scroll)', () => {
    render(
      <MainAgentTier sessionId="sess-3">
        <div>child</div>
      </MainAgentTier>,
    );
    const tier = screen.getByTestId('main-agent-tier');
    tier.focus();
    const event = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
    tier.dispatchEvent(event);
    expect(useReplayStore.getState().selection).toEqual({
      kind: 'agent',
      sessionId: 'sess-3',
      agentId: 'main',
    });
  });

  it('aria-pressed reflects whether the main agent is currently selected', () => {
    const { rerender } = render(
      <MainAgentTier sessionId="sess-4">
        <div>child</div>
      </MainAgentTier>,
    );
    expect(screen.getByTestId('main-agent-tier')).toHaveAttribute('aria-pressed', 'false');
    useReplayStore.setState({
      selection: { kind: 'agent', sessionId: 'sess-4', agentId: 'main' },
    });
    rerender(
      <MainAgentTier sessionId="sess-4">
        <div>child</div>
      </MainAgentTier>,
    );
    expect(screen.getByTestId('main-agent-tier')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('main-agent-tier')).toHaveAttribute('data-selected', 'true');
  });

  it('an inner clickable child can stopPropagation to avoid double-firing', () => {
    let innerFired = 0;
    render(
      <MainAgentTier sessionId="sess-5">
        <button
          data-testid="inner-btn"
          onClick={(e) => {
            e.stopPropagation();
            innerFired += 1;
          }}
        >
          inner
        </button>
      </MainAgentTier>,
    );
    fireEvent.click(screen.getByTestId('inner-btn'));
    expect(innerFired).toBe(1);
    expect(useReplayStore.getState().selection).toBeNull();
  });
});
