import { describe, expect, it } from 'vitest';
import { clusterGrid, pickTopByActivity } from '../src/replay/overview/clusterLayout';

describe('clusterGrid — pure dendrogram positions', () => {
  it('returns empty for n=0', () => {
    const g = clusterGrid(0);
    expect(g.cols).toBe(0);
    expect(g.rows).toBe(0);
    expect(g.positions).toEqual([]);
  });

  it('5 children → 5 cols × 1 row', () => {
    const g = clusterGrid(5);
    expect(g.cols).toBe(5);
    expect(g.rows).toBe(1);
    expect(g.positions).toHaveLength(5);
    expect(g.positions[0].row).toBe(0);
    expect(g.positions[4].col).toBe(4);
  });

  it('12 children → 5 cols × 3 rows (last row partial)', () => {
    const g = clusterGrid(12);
    expect(g.cols).toBe(5);
    expect(g.rows).toBe(3);
    expect(g.positions[10].row).toBe(2);
    expect(g.positions[10].col).toBe(0);
  });

  it('all positions are normalized to [0,1]', () => {
    const g = clusterGrid(20);
    for (const p of g.positions) {
      expect(p.nx).toBeGreaterThanOrEqual(0);
      expect(p.nx).toBeLessThanOrEqual(1);
      expect(p.ny).toBeGreaterThanOrEqual(0);
      expect(p.ny).toBeLessThanOrEqual(1);
    }
  });

  it('partial last row centers around 0.5', () => {
    // 7 children → row 0 has 5, row 1 has 2 → row-1 cards should be near center.
    const g = clusterGrid(7);
    const r1 = g.positions.filter((p) => p.row === 1);
    expect(r1).toHaveLength(2);
    const center = (r1[0].nx + r1[1].nx) / 2;
    expect(Math.abs(center - 0.5)).toBeLessThan(0.05);
  });
});

describe('pickTopByActivity', () => {
  it('returns the K most-recently-active items', () => {
    const items = [
      { id: 'a', lastActivity: 100 },
      { id: 'b', lastActivity: 500 },
      { id: 'c', lastActivity: 200 },
      { id: 'd', lastActivity: 800 },
    ];
    const top2 = pickTopByActivity(items, 2);
    expect(top2.map((i) => i.id)).toEqual(['d', 'b']);
  });

  it('breaks ties by stable original order', () => {
    const items = [
      { id: 'a', lastActivity: 100 },
      { id: 'b', lastActivity: 100 },
      { id: 'c', lastActivity: 100 },
    ];
    const top2 = pickTopByActivity(items, 2);
    expect(top2.map((i) => i.id)).toEqual(['a', 'b']);
  });

  it('returns at most K items', () => {
    const items = Array.from({ length: 5 }, (_, i) => ({
      id: String(i),
      lastActivity: i * 1000,
    }));
    expect(pickTopByActivity(items, 3)).toHaveLength(3);
    expect(pickTopByActivity(items, 99)).toHaveLength(5);
  });
});
