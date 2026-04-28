import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FilesTouchedPanel } from '../src/replay/FilesTouchedPanel';
import type { Span } from '../src/types/agent';

// Mock the opener plugin so we can test both happy path + fallback.
const mockReveal = vi.fn();
vi.mock('@tauri-apps/plugin-opener', () => ({
  revealItemInDir: (p: string) => mockReveal(p),
}));

function span(id: string, ts: number, action: Span['action']): Span {
  return { id, sessionId: 's', timestamp: ts, isSidechain: false, action, raw: {} };
}

describe('FilesTouchedPanel (Pass C)', () => {
  beforeEach(() => {
    mockReveal.mockReset();
    mockReveal.mockResolvedValue(undefined);
  });
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('renders empty state when no files touched', () => {
    render(<FilesTouchedPanel spans={[]} now={1_000_000} />);
    expect(screen.getByTestId('files-touched-panel')).toBeInTheDocument();
    expect(screen.getByTestId('files-touched-empty').textContent).toMatch(
      /No files touched yet/i,
    );
  });

  it('renders one row per unique file path with op chips', () => {
    const spans = [
      span('s1', 100, { kind: 'file_edit', filePath: '/a.ts', replaceAll: false }),
      span('s2', 200, { kind: 'file_write', filePath: '/b.ts' }),
    ];
    render(<FilesTouchedPanel spans={spans} now={1_000_000} />);
    const rows = screen.getAllByTestId('files-touched-row');
    expect(rows).toHaveLength(2);
    const opChips = screen.getAllByTestId('files-touched-op');
    expect(opChips.length).toBeGreaterThanOrEqual(2);
  });

  it('renders rows sorted by lastAt desc', () => {
    const spans = [
      span('s1', 100, { kind: 'file_write', filePath: '/old.ts' }),
      span('s2', 500, { kind: 'file_write', filePath: '/recent.ts' }),
    ];
    render(<FilesTouchedPanel spans={spans} now={1_000_000} />);
    const rows = screen.getAllByTestId('files-touched-row');
    expect(rows[0].getAttribute('data-path')).toBe('/recent.ts');
    expect(rows[1].getAttribute('data-path')).toBe('/old.ts');
  });

  it('calls revealItemInDir on row click when Tauri available', async () => {
    const spans = [
      span('s1', 100, { kind: 'file_write', filePath: '/x/a.ts' }),
    ];
    render(<FilesTouchedPanel spans={spans} now={1_000_000} />);
    const reveal = screen.getByTestId('files-touched-reveal');
    fireEvent.click(reveal);
    await waitFor(() => expect(mockReveal).toHaveBeenCalledWith('/x/a.ts'));
  });

  it('falls back to clipboard + tooltip when reveal throws', async () => {
    mockReveal.mockRejectedValueOnce(new Error('not allowed'));
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    const spans = [
      span('s1', 100, { kind: 'file_write', filePath: '/x/a.ts' }),
    ];
    render(<FilesTouchedPanel spans={spans} now={1_000_000} />);
    fireEvent.click(screen.getByTestId('files-touched-reveal'));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('/x/a.ts'));
    await waitFor(() =>
      expect(screen.getByTestId('files-touched-toast').textContent).toMatch(
        /Path copied/i,
      ),
    );
  });

  it('renders the count of files in the header', () => {
    const spans = [
      span('s1', 100, { kind: 'file_write', filePath: '/a.ts' }),
      span('s2', 200, { kind: 'file_write', filePath: '/b.ts' }),
      span('s3', 300, { kind: 'file_write', filePath: '/c.ts' }),
    ];
    render(<FilesTouchedPanel spans={spans} now={1_000_000} />);
    expect(screen.getByTestId('files-touched-header').textContent).toMatch(/3/);
  });
});
