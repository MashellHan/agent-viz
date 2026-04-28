import { describe, expect, it } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { IslandNestedPip } from '../src/replay/overview/IslandNestedPip';
import { IslandAmbientHalo } from '../src/replay/overview/IslandAmbientHalo';
import { IslandOverflowPill, IslandOverflowModal } from '../src/replay/overview/IslandOverflow';
import type { OverviewChild } from '../src/replay/selectors/deriveOverviewModel';

describe('IslandNestedPip', () => {
  it('renders +N for counts 1..8', () => {
    render(<IslandNestedPip count={3} />);
    expect(screen.getByTestId('island-nested-pip').textContent).toBe('+3');
  });

  it('renders +9+ when count is 9 (cap)', () => {
    render(<IslandNestedPip count={9} />);
    expect(screen.getByTestId('island-nested-pip').textContent).toBe('+9+');
  });

  it('renders nothing for count <= 0', () => {
    const { container } = render(<IslandNestedPip count={0} />);
    expect(container.firstChild).toBeNull();
  });

  it('fires onClick when clicked', () => {
    let clicked = false;
    render(<IslandNestedPip count={2} onClick={() => (clicked = true)} />);
    fireEvent.click(screen.getByTestId('island-nested-pip'));
    expect(clicked).toBe(true);
  });
});

describe('IslandAmbientHalo', () => {
  it('renders nothing when not active', () => {
    const { container } = render(<IslandAmbientHalo colorHex="#FF0000" active={false} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders nothing when no color', () => {
    const { container } = render(<IslandAmbientHalo active={true} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders the halo div with --halo-color when active', () => {
    render(<IslandAmbientHalo colorHex="#0A84FF" active={true} />);
    const halo = screen.getByTestId('island-ambient-halo');
    expect(halo.style.getPropertyValue('--halo-color')).toBe('#0A84FF');
    expect(halo.getAttribute('aria-hidden')).toBe('true');
  });
});

describe('IslandOverflowPill', () => {
  it('renders +N text and fires onClick', () => {
    let clicked = false;
    render(<IslandOverflowPill count={14} onClick={() => (clicked = true)} />);
    const pill = screen.getByTestId('island-overflow-pill');
    expect(pill.textContent).toContain('14');
    fireEvent.click(pill);
    expect(clicked).toBe(true);
  });

  it('renders nothing when count is 0', () => {
    const { container } = render(<IslandOverflowPill count={0} onClick={() => {}} />);
    expect(container.firstChild).toBeNull();
  });
});

describe('IslandOverflowModal', () => {
  function mkChild(id: string): OverviewChild {
    return {
      id,
      kind: 'subagent_dispatch',
      agentType: 'qa',
      filesTouchedCount: 2,
      lastActivity: 0,
      status: 'done',
      nestedCount: 0,
    };
  }

  it('does not render when closed', () => {
    const { container } = render(
      <IslandOverflowModal open={false} items={[mkChild('a')]} onClose={() => {}} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders one mini-card per item when open', () => {
    render(
      <IslandOverflowModal
        open={true}
        items={[mkChild('a'), mkChild('b'), mkChild('c')]}
        onClose={() => {}}
      />,
    );
    expect(screen.getAllByTestId('overflow-mini-card')).toHaveLength(3);
  });

  it('Esc closes', () => {
    let closed = false;
    render(
      <IslandOverflowModal
        open={true}
        items={[mkChild('a')]}
        onClose={() => (closed = true)}
      />,
    );
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(closed).toBe(true);
  });

  it('clicking the backdrop closes', () => {
    let closed = false;
    render(
      <IslandOverflowModal
        open={true}
        items={[mkChild('a')]}
        onClose={() => (closed = true)}
      />,
    );
    fireEvent.click(screen.getByTestId('island-overflow-modal-backdrop'));
    expect(closed).toBe(true);
  });
});
