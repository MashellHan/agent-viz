/**
 * StepInspector — populated and empty states (iter-3).
 *
 * Validates AC #75 / #83-87:
 *   - Title bar reads "STEP INSPECTOR" (not the iter-2 untitled chrome).
 *   - Identity card carries the kind label, ordinal, summary.
 *   - ACTIONS row shows kind-specific verb chips PLUS always-on Prev/Next.
 *   - CONTEXT row peeks render the prev/next neighbors.
 *   - Empty state copy explicitly removes the iter-2 lie
 *     "Click any frame to inspect its node".
 */
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { StepInspector, StepInspectorEmpty } from '../src/replay/flow/StepInspector';
import type { Span } from '../src/types/agent';

const frames: Span[] = [
  {
    id: 'a', sessionId: 's', timestamp: 0, isSidechain: false,
    action: { kind: 'user_message', text: 'hi', isMeta: false },
    raw: {},
  },
  {
    id: 'b', sessionId: 's', timestamp: 1000, isSidechain: false,
    action: { kind: 'file_edit', filePath: 'src/x.ts', replaceAll: false, oldString: 'a', newString: 'b' },
    raw: {},
  },
  {
    id: 'c', sessionId: 's', timestamp: 2000, isSidechain: false,
    action: { kind: 'bash', command: 'npm test', exitCode: 0 },
    raw: {},
  },
];

describe('StepInspector populated', () => {
  it('renders the STEP INSPECTOR title bar', () => {
    const { getByTestId } = render(<StepInspector frames={frames} currentFrame={1} />);
    const title = getByTestId('step-inspector-title');
    expect(title.textContent).toContain('STEP INSPECTOR');
  });

  it('identity card carries kind label + ordinal for the current frame', () => {
    const { getByTestId } = render(<StepInspector frames={frames} currentFrame={1} />);
    const kind = getByTestId('step-identity-kind');
    expect(kind.textContent).toBe('EDIT');
    const ord = getByTestId('step-identity-ordinal');
    expect(ord.textContent).toMatch(/step 2 \/ 3/);
  });

  it('ACTIONS row shows kind-specific verbs (file_edit → Open in Finder + Copy path) and Prev/Next', () => {
    const { getByTestId } = render(<StepInspector frames={frames} currentFrame={1} />);
    expect(getByTestId('step-action-open-finder')).toBeDefined();
    expect(getByTestId('step-action-copy-path')).toBeDefined();
    expect(getByTestId('step-action-prev')).toBeDefined();
    expect(getByTestId('step-action-next')).toBeDefined();
  });

  it('ACTIONS row for bash → Copy command', () => {
    const { getByTestId } = render(<StepInspector frames={frames} currentFrame={2} />);
    expect(getByTestId('step-action-copy-cmd')).toBeDefined();
  });

  it('CONTEXT row renders prev (USER) and next (BASH) peeks', () => {
    const { getByTestId } = render(<StepInspector frames={frames} currentFrame={1} />);
    const prev = getByTestId('step-context-prev');
    const next = getByTestId('step-context-next');
    expect(prev.textContent).toContain('USER');
    expect(next.textContent).toContain('BASH');
  });

  it('CONTEXT row prev shows empty-label at frame 0', () => {
    const { getByTestId } = render(<StepInspector frames={frames} currentFrame={0} />);
    const prev = getByTestId('step-context-prev');
    expect(prev.className).toContain('peek-empty');
  });

  it('inspector root carries data-kind=current kind for CSS theming', () => {
    const { getByTestId } = render(<StepInspector frames={frames} currentFrame={2} />);
    const root = getByTestId('step-inspector');
    expect(root.getAttribute('data-kind')).toBe('bash');
  });
});

describe('StepInspector empty state', () => {
  it('shows STEP INSPECTOR title bar even when empty', () => {
    const { getByTestId } = render(<StepInspectorEmpty />);
    const title = getByTestId('step-inspector-title');
    expect(title.textContent).toContain('STEP INSPECTOR');
  });

  it('uses the new auto-follow narration copy with kbd hints', () => {
    const { getByText, getByTestId } = render(<StepInspectorEmpty />);
    expect(getByText(/narrates whatever step the playhead is on/i)).toBeDefined();
    const body = getByTestId('step-inspector-empty-body');
    // KbdHint elements rendered for Space + arrows.
    expect(body.querySelectorAll('kbd').length).toBeGreaterThanOrEqual(3);
  });

  it('does NOT contain the iter-2 misleading copy "Click any frame to inspect its node"', () => {
    const { container } = render(<StepInspectorEmpty />);
    expect(container.textContent ?? '').not.toContain('Click any frame to inspect its node');
  });

  it('falls into empty state when frame index is out of range on the live component', () => {
    const { getByTestId } = render(<StepInspector frames={frames} currentFrame={999} />);
    const root = getByTestId('step-inspector');
    expect(root.getAttribute('data-empty')).toBe('true');
  });
});
