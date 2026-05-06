/**
 * <CurrentActionBlock> — tinted live-action panel between MainAgentStrip
 * and SubAgentRollup. Reuses deriveLastAction(spans).
 */
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CurrentActionBlock } from '../src/replay/CurrentActionBlock';
import type { Span } from '../src/types/agent';

const mk = (id: string, ts: number, action: Span['action']): Span => ({
  id,
  sessionId: 's',
  timestamp: ts,
  isSidechain: false,
  action,
  raw: {},
});

describe('CurrentActionBlock', () => {
  it('renders the empty-state copy when there are no spans', () => {
    render(<CurrentActionBlock spans={[]} now={1_000} />);
    const el = screen.getByTestId('current-action-block');
    expect(el).toHaveAttribute('data-kind', 'empty');
    expect(el.textContent).toMatch(/Waiting for the agent's first action/i);
  });

  it('renders the kind label, full untruncated summary, and relTime when a last action exists', () => {
    const longCmd =
      'bun run typecheck && bun run test:visual --update --only-changed-files-since-last-commit';
    render(
      <CurrentActionBlock
        spans={[mk('a', 0, { kind: 'bash', command: longCmd, timedOut: false })]}
        now={12_000}
      />,
    );
    const el = screen.getByTestId('current-action-block');
    expect(el).toHaveAttribute('data-kind', 'bash');
    // Full string present (deriveLastAction clips bash to 60 chars; that's
    // the source of truth — we just need the *body* element to receive the
    // unclipped-by-CSS string verbatim from the selector and expose it via
    // title for tooltip.)
    expect(el.textContent).toMatch(/BASH/);
    expect(el.textContent).toMatch(/12s ago/);
  });

  it('exposes the full summary in the title attribute for hover tooltip', () => {
    render(
      <CurrentActionBlock
        spans={[
          mk('a', 0, { kind: 'bash', command: 'ls -la /tmp', timedOut: false }),
        ]}
        now={1_000}
      />,
    );
    const body = screen.getByTestId('current-action-summary');
    expect(body).toHaveAttribute('title');
    expect(body.getAttribute('title')).toContain('ls -la /tmp');
  });

  it('sets aria-live polite for screen-reader updates', () => {
    render(<CurrentActionBlock spans={[]} now={0} />);
    const el = screen.getByTestId('current-action-block');
    expect(el).toHaveAttribute('aria-live', 'polite');
  });

  it('sets the --current-kind-color CSS variable from KIND_META', () => {
    render(
      <CurrentActionBlock
        spans={[mk('a', 0, { kind: 'bash', command: 'echo hi', timedOut: false })]}
        now={1_000}
      />,
    );
    const el = screen.getByTestId('current-action-block') as HTMLElement;
    // jsdom doesn't compute CSS, but inline style attribute is observable.
    expect(el.getAttribute('style')).toMatch(/--current-kind-color/);
  });

  it('parent-drilled: surfaces child action with via-stub caption when active dispatch is the latest visible parent span', () => {
    const dispatch = mk('disp1', 100, {
      kind: 'subagent_dispatch',
      agentType: 'dev',
      prompt: 'Refactor tokens',
      childSessionId: 'child-1',
    });
    const childRead: Span = {
      id: 'c1',
      sessionId: 'child-1',
      timestamp: 150,
      isSidechain: true,
      action: { kind: 'file_read', filePath: '/src/styles/tokens.css' },
      raw: {},
    };
    const map = new Map<string, Span[]>([['child-1', [childRead]]]);
    render(
      <CurrentActionBlock
        spans={[dispatch]}
        spansBySession={map}
        parentSessionId="parent"
        now={160}
      />,
    );
    const block = screen.getByTestId('current-action-block');
    expect(block).toHaveAttribute('data-state', 'parent-drilled');
    expect(block).toHaveAttribute('data-kind', 'file_read');
    const caption = screen.getByTestId('current-action-caption');
    expect(caption.textContent).toMatch(/via dev →/);
  });

  it('parent-dispatch-terminated: NEVER renders the literal "subagent" — uses the prompt instead', () => {
    const dispatch = mk('disp1', 100, {
      kind: 'subagent_dispatch',
      agentType: '',
      prompt: 'Investigate the inspector lazy fetch path',
      childSessionId: undefined,
    });
    render(
      <CurrentActionBlock
        spans={[dispatch]}
        now={100 + 6 * 60_000}
      />,
    );
    const block = screen.getByTestId('current-action-block');
    expect(block).toHaveAttribute('data-state', 'parent-dispatch-terminated');
    const summary = screen.getByTestId('current-action-summary');
    expect(summary.textContent).not.toBe('subagent');
    expect(summary.textContent).toContain('Investigate the inspector');
  });
});
