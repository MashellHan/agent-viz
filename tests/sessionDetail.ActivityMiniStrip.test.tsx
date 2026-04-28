import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ActivityMiniStrip } from '../src/replay/ActivityMiniStrip';
import type { Span } from '../src/types/agent';

const NOW = 1_700_000_000_000;

function span(o: {
  id: string;
  ts: number;
  sessionId?: string;
  isSidechain?: boolean;
  parentId?: string;
  kind?: Span['action']['kind'];
}): Span {
  return {
    id: o.id,
    sessionId: o.sessionId ?? 'main',
    timestamp: o.ts,
    parentId: o.parentId,
    isSidechain: o.isSidechain ?? false,
    action: { kind: o.kind ?? 'assistant_text', text: 'x' } as Span['action'],
    raw: {},
  };
}

describe('ActivityMiniStrip (Pass C)', () => {
  it('renders a row for the main agent', () => {
    const spans = [span({ id: 's1', ts: NOW - 1000 })];
    render(<ActivityMiniStrip spans={spans} now={NOW} />);
    expect(screen.getByTestId('activity-mini-strip')).toBeInTheDocument();
    const rows = screen.getAllByTestId('mini-strip-row');
    expect(rows.length).toBeGreaterThanOrEqual(1);
    expect(rows[0].getAttribute('data-row-kind')).toBe('main');
  });

  it('caps at 4 rows total (main + up to 3 sub-agents)', () => {
    // 6 sub-agents → expect main + 3 sub-rows + (per spec) merged "subs" row
    // OR cap at 4 (1 main + 3 subs + merge into one). Total ≤ 4.
    const spans: Span[] = [];
    for (let i = 0; i < 6; i++) {
      spans.push(span({ id: `c${i}`, ts: NOW - 1000 - i, sessionId: `sub-${i}`, isSidechain: true }));
    }
    spans.push(span({ id: 'main1', ts: NOW - 500 }));
    render(<ActivityMiniStrip spans={spans} now={NOW} />);
    const rows = screen.getAllByTestId('mini-strip-row');
    expect(rows.length).toBeLessThanOrEqual(4);
  });

  it('only renders dots from the last 60s window', () => {
    const spans = [
      span({ id: 'old', ts: NOW - 90_000 }), // 90s ago — out
      span({ id: 'new', ts: NOW - 5_000 }), // 5s ago — in
    ];
    render(<ActivityMiniStrip spans={spans} now={NOW} />);
    const dots = screen.getAllByTestId('mini-strip-dot');
    expect(dots).toHaveLength(1);
  });

  it('renders dots colored by kind via data-kind attr', () => {
    const spans = [
      span({ id: 's1', ts: NOW - 1000, kind: 'bash' }),
      span({ id: 's2', ts: NOW - 500, kind: 'file_edit' }),
    ];
    render(<ActivityMiniStrip spans={spans} now={NOW} />);
    const dots = screen.getAllByTestId('mini-strip-dot');
    const kinds = dots.map((d) => d.getAttribute('data-kind'));
    expect(kinds).toContain('bash');
    expect(kinds).toContain('file_edit');
  });

  it('merges overflow sub-agents into a single "subs" row when > 3', () => {
    const spans: Span[] = [];
    for (let i = 0; i < 5; i++) {
      spans.push(span({ id: `c${i}`, ts: NOW - 1000 - i, sessionId: `sub-${i}`, isSidechain: true }));
    }
    render(<ActivityMiniStrip spans={spans} now={NOW} />);
    const rows = screen.getAllByTestId('mini-strip-row');
    const merged = rows.find((r) => r.getAttribute('data-row-kind') === 'subs');
    expect(merged).toBeDefined();
  });
});
