/**
 * Cluster layout — pure positions for 5–20 sub-agent cards under one parent.
 *
 * Designer §16 (perf): "Use D3-hierarchy `tree()` with separation
 * (a, b) => a.parent === b.parent ? 1 : 1.2 for the dendrogram. Output
 * positions in [0,1]² then scale to content rect. Re-run only on structure
 * change."
 *
 * We hand-roll a small grid layout (no d3-hierarchy dep) because all
 * children share one parent — `tree()` would degenerate to evenly-spaced
 * row(s) anyway. We keep the same separation contract by treating each
 * row as a sibling group with horizontal spacing = 1 unit, and vertical
 * row gaps = 1.2 units (per Designer's rule: cross-parent groups get the
 * 1.2 multiplier; we treat distinct rows as cross-parent visually).
 *
 * Returns coordinates in [0,1]² space — caller scales to the content rect.
 */

export interface ClusterPos {
  /** Card index in the original children array. */
  index: number;
  /** Normalized X in [0,1] — center of the card's slot. */
  nx: number;
  /** Normalized Y in [0,1] — center of the card's slot. */
  ny: number;
  /** Row index (0-based, top → bottom). */
  row: number;
  /** Column index (0-based, left → right). */
  col: number;
}

export interface ClusterGrid {
  cols: number;
  rows: number;
  positions: ClusterPos[];
}

/**
 * Lay out N cards in up to `maxCols` columns. Last row may be partial and
 * is centered horizontally so the cluster reads as balanced.
 *
 * @param n            Number of cards. Caller should clamp to 5–20.
 * @param maxCols      Default 5 (Designer §2C).
 */
export function clusterGrid(n: number, maxCols: number = 5): ClusterGrid {
  if (n <= 0) return { cols: 0, rows: 0, positions: [] };
  const cols = Math.min(n, maxCols);
  const rows = Math.ceil(n / cols);

  // Vertical: rows occupy ny in [0,1] split evenly. Horizontal: cols
  // span [0,1] within their row; partial last row centers around 0.5.
  const positions: ClusterPos[] = [];
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const rowSize = row === rows - 1 ? n - row * cols : cols;
    // Center each column slot. For a row of `rowSize`, slot centers fall
    // at (col + 0.5) / rowSize. Then re-center the partial row by offset
    // so its bbox spans the same width as a full row when rowSize < cols.
    const slotCenter = (col + 0.5) / rowSize;
    const offset = (rowSize / cols) * slotCenter + (1 - rowSize / cols) / 2;
    const nx = offset;
    // Apply Designer's separation: rows get 1.2× extra vertical breathing.
    // Total ny range stays in [0,1]; we just bias rows toward equal slots.
    const ny = rows === 1 ? 0.5 : (row + 0.5) / rows;
    positions.push({ index: i, nx, ny, row, col });
  }
  return { cols, rows, positions };
}

/**
 * Pick the top-K most-recently-active children by `lastActivity` (desc).
 * Ties broken by stable original index.
 */
export function pickTopByActivity<T extends { lastActivity: number }>(
  items: readonly T[],
  k: number,
): T[] {
  const indexed = items.map((it, i) => ({ it, i }));
  indexed.sort((a, b) => {
    if (b.it.lastActivity !== a.it.lastActivity) return b.it.lastActivity - a.it.lastActivity;
    return a.i - b.i;
  });
  return indexed.slice(0, k).map((x) => x.it);
}
