import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { IslandMainCard } from '../src/replay/overview/IslandMainCard';
import type { OverviewMainAgent } from '../src/replay/selectors/deriveOverviewModel';

const NOW = 1_700_000_000_000;

function mkMain(o: Partial<OverviewMainAgent> = {}): OverviewMainAgent {
  return { ...o };
}

describe('IslandMainCard', () => {
  it('renders with stable testid + MAIN kind chip', () => {
    render(<IslandMainCard main={mkMain()} now={NOW} />);
    expect(screen.getByTestId('island-main-card')).toBeInTheDocument();
    expect(screen.getByTestId('main-card-kind').textContent).toBe('MAIN');
  });

  it('renders thinking… when no current tool', () => {
    render(<IslandMainCard main={mkMain()} now={NOW} />);
    const tool = screen.getByTestId('main-card-tool');
    expect(tool.textContent).toContain('thinking');
    expect(screen.getByTestId('island-main-card').getAttribute('data-tool-active')).toBe('false');
  });

  it('renders current tool with kind label and primary arg', () => {
    render(
      <IslandMainCard
        main={mkMain({
          currentTool: {
            spanId: 't1',
            kind: 'bash',
            primaryArg: 'pnpm test --filter auth',
            startedAt: NOW - 200,
          },
        })}
        now={NOW}
      />,
    );
    const tool = screen.getByTestId('main-card-tool');
    expect(tool.textContent).toContain('BASH');
    expect(tool.textContent).toContain('pnpm test --filter auth');
    expect(screen.getByTestId('island-main-card').getAttribute('data-tool-active')).toBe('true');
  });

  it('renders the last user message truncated to ~120 chars', () => {
    const long = 'a'.repeat(200);
    render(<IslandMainCard main={mkMain({ lastUserMsg: long })} now={NOW} />);
    const msg = screen.getByTestId('main-card-last-msg');
    // 120 chars budget; rendering wraps in `you: "..."`.
    expect(msg.textContent?.length).toBeLessThanOrEqual(132);
    expect(msg.textContent).toMatch(/you:/);
    expect(msg.textContent).toContain('…');
  });

  it('renders the current file with left-ellipsis class', () => {
    render(<IslandMainCard main={mkMain({ currentFile: 'src/auth/token.ts' })} now={NOW} />);
    const file = screen.getByTestId('main-card-file');
    expect(file).toBeInTheDocument();
    expect(file.className).toContain('file-left-ellipsis');
  });

  it('renders the freshness pip with sub-second precision', () => {
    render(<IslandMainCard main={mkMain({ freshness: 400 })} now={NOW} />);
    expect(screen.getByTestId('main-card-freshness').textContent).toMatch(/400ms/);
  });
});
