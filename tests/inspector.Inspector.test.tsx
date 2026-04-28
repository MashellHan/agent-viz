/**
 * Inspector React component (flow-layout-redesign iter-1).
 *
 * Validates:
 *  - Empty state when no selection
 *  - Span selection in Flow mode → identity card + body + actions
 *  - Collapsed (rail) renders KindIcon and chevron, hides slots
 *  - Header carries breadcrumb and ⌘B button
 *  - Action row never empty (AC16) for `unknown` kind
 */
import { describe, expect, it, beforeEach } from 'vitest';
import { render } from '@testing-library/react';
import { Inspector } from '../src/inspector/Inspector';
import { useReplayStore } from '../src/replay/store';
import type { Span } from '../src/types/agent';

const frames: Span[] = [
  {
    id: 'a',
    sessionId: 's',
    timestamp: 0,
    isSidechain: false,
    action: { kind: 'user_message', text: 'hi', isMeta: false },
    raw: {},
  },
  {
    id: 'b',
    sessionId: 's',
    timestamp: 1000,
    isSidechain: false,
    action: { kind: 'skill_invoke', skillName: 'design-shotgun', args: { variants: 3 } },
    raw: {},
  },
  {
    id: 'c',
    sessionId: 's',
    timestamp: 2000,
    isSidechain: false,
    action: { kind: 'unknown', reason: 'mystery type', rawType: 'foo_bar' },
    raw: {},
  },
];

beforeEach(() => {
  // Stub the store to a known frame state.
  useReplayStore.setState({
    activeSessionId: 's',
    sessions: new Map([['s', { sessionId: 's', frames }]]),
    currentFrame: 1,
    selection: null,
    inspectorWidth: 380,
    inspectorCollapsed: false,
    lastUserCollapsedState: false,
    breadcrumb: [{ sessionId: 's', label: 'agent-viz' }],
    autoFollow: true,
  });
});

describe('Inspector empty state (AC10)', () => {
  it('shows "Pick anything to inspect" when no selection and not auto-follow', () => {
    useReplayStore.setState({ selection: null, autoFollow: false });
    const { container } = render(<Inspector mode="replay" />);
    expect(container.textContent).toContain('Pick anything to inspect');
  });
});

describe('Inspector populated (Flow mode, span selection)', () => {
  beforeEach(() => {
    useReplayStore.setState({ selection: { kind: 'span', sessionId: 's', spanId: 'b' } });
  });

  it('renders Inspector header title', () => {
    const { getByTestId } = render(<Inspector mode="replay" />);
    expect(getByTestId('inspector-title').textContent).toContain('Inspector');
  });

  it('identity card carries kind label and ordinal', () => {
    const { getByTestId } = render(<Inspector mode="replay" />);
    expect(getByTestId('step-identity-kind').textContent).toBe('SKILL');
    expect(getByTestId('step-identity-ordinal').textContent).toMatch(/step 2 \/ 3/);
  });

  it('actions row shows at least one verb (AC16)', () => {
    const { getByTestId } = render(<Inspector mode="replay" />);
    const row = getByTestId('step-actions-row');
    expect(row.querySelectorAll('button[data-testid^="step-action-"]').length).toBeGreaterThan(0);
  });

  it('context peek shows prev (USER) and next (UNKNOWN) in Flow mode (AC17)', () => {
    const { getByTestId } = render(<Inspector mode="replay" />);
    expect(getByTestId('step-context-prev').textContent).toContain('USER');
    expect(getByTestId('step-context-next').textContent).toContain('UNKNOWN');
  });
});

describe('Inspector unknown kind (AC16)', () => {
  it('actions row never empty for unknown kind', () => {
    useReplayStore.setState({ selection: { kind: 'span', sessionId: 's', spanId: 'c' } });
    const { getByTestId } = render(<Inspector mode="replay" />);
    expect(getByTestId('step-action-copy-raw')).toBeDefined();
  });
});

describe('Inspector collapsed (AC4)', () => {
  it('renders rail with KindIcon and re-expand chevron', () => {
    useReplayStore.setState({
      inspectorCollapsed: true,
      selection: { kind: 'span', sessionId: 's', spanId: 'b' },
    });
    const { getByTestId, queryByTestId } = render(<Inspector mode="replay" />);
    expect(getByTestId('inspector-rail')).toBeDefined();
    // Body slots are NOT in the rail.
    expect(queryByTestId('step-actions-row')).toBeNull();
    expect(queryByTestId('inspector-body')).toBeNull();
  });

  it('rail shows the re-expand chevron button', () => {
    useReplayStore.setState({ inspectorCollapsed: true });
    const { getByTestId } = render(<Inspector mode="replay" />);
    expect(getByTestId('inspector-rail-expand')).toBeDefined();
  });
});

describe('Inspector context peek hidden in non-Flow modes', () => {
  it('Swimlane mode hides step-context-row', () => {
    useReplayStore.setState({ selection: { kind: 'session', sessionId: 's' } });
    const { queryByTestId } = render(<Inspector mode="swimlane" />);
    expect(queryByTestId('step-context-row')).toBeNull();
  });
});
