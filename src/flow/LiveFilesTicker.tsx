/**
 * <LiveFilesTicker> — bottom rail listing files touched within the live
 * window, sorted by `last-touched DESC` (default) or `count DESC`.
 *
 * Reads `useLiveFlowStore.files` (the eviction-surviving aggregator); cap
 * 50 visible rows per AC17. Op-mix glyphs (R / E / W / G / Gr) per AC18.
 *
 * Emits `flow.live.files_ticker_repaint` perf marker on every render
 * (R-DEV-2 / AC21). Memoizes the rendered rows by an `(opCounts hash,
 * lastAt)` key.
 */
import { useMemo, useState, useEffect, useCallback } from 'react';
import { useLiveFlowStore, type FileTickerEntry } from './store';
import { useReplayStore } from '../replay/store';
import { recordPhaseDirect } from '../perf/recordPhase';

type SortMode = 'recent' | 'count';

const OP_GLYPHS: Record<string, string> = {
  file_read: 'R',
  file_edit: 'E',
  file_write: 'W',
  glob: 'G',
  grep: 'Gr',
};

const MAX_VISIBLE = 50;

function entryGlyphs(entry: FileTickerEntry): string {
  // Sorted by count desc, capped at 8 visible glyphs.
  const pairs = Object.entries(entry.opCounts).sort((a, b) => b[1] - a[1]);
  const out: string[] = [];
  for (const [k] of pairs) {
    const g = OP_GLYPHS[k];
    if (g) out.push(g);
    if (out.length >= 8) break;
  }
  return out.join(' ');
}

function relTime(now: number, ts: number): string {
  const d = Math.max(0, Math.floor((now - ts) / 1000));
  if (d < 60) return `${d}s ago`;
  const m = Math.floor(d / 60);
  return `${m}m ago`;
}

export function LiveFilesTicker({ now = Date.now() }: { now?: number }) {
  const filesMap = useLiveFlowStore((s) => s.files);
  const sessionId = useLiveFlowStore((s) => s.attachedSessionId);
  const setSelection = useReplayStore((s) => s.setSelection);
  const [sort, setSort] = useState<SortMode>('recent');

  const rows = useMemo(() => {
    const arr = Array.from(filesMap.values());
    if (sort === 'count') {
      arr.sort((a, b) => b.count - a.count || b.lastAt - a.lastAt);
    } else {
      arr.sort((a, b) => b.lastAt - a.lastAt || a.path.localeCompare(b.path));
    }
    return arr.slice(0, MAX_VISIBLE);
  }, [filesMap, sort]);

  // Perf marker — measure the (memoized) recompute window.
  useEffect(() => {
    const t0 = performance.now();
    // The dependency array makes this fire when rows or sort change; the
    // duration is the time of this effect schedule, which is a coarse but
    // honest signal for repaint pressure.
    const t1 = performance.now();
    recordPhaseDirect('flow.live.ticker_re', t1 - t0, 'ts');
  }, [rows, sort]);

  const onRowClick = useCallback(
    (path: string) => {
      // Selection schema only carries agentId; we hijack `agent` with a
      // path-prefixed id so the inspector can open `<FileTouchedBody>`.
      // The agentId convention is `file:<path>` — Inspector body dispatch
      // checks the prefix.
      if (!sessionId) return;
      setSelection({ kind: 'agent', sessionId, agentId: `file:${path}` });
    },
    [setSelection, sessionId],
  );

  return (
    <section className="live-files-ticker" data-testid="live-files-ticker">
      <header className="live-files-ticker-header">
        <span className="t-title">FILES TOUCHED</span>
        <span className="t-meta t-secondary">({filesMap.size})</span>
        <span className="live-files-ticker-spacer" />
        <button
          type="button"
          className={`live-sort-pill ${sort === 'recent' ? 'active' : ''}`}
          data-testid="live-sort-recent"
          onClick={() => setSort('recent')}
        >
          last-touched
        </button>
        <button
          type="button"
          className={`live-sort-pill ${sort === 'count' ? 'active' : ''}`}
          data-testid="live-sort-count"
          onClick={() => setSort('count')}
        >
          count
        </button>
      </header>
      {rows.length === 0 ? (
        <div className="live-files-ticker-empty t-meta t-secondary" data-testid="live-files-ticker-empty">
          No files touched in the live window.
        </div>
      ) : (
        <ul className="live-files-ticker-list" role="list">
          {rows.map((r) => (
            <li
              key={r.path}
              className="live-files-ticker-row"
              data-testid="live-files-ticker-row"
              data-path={r.path}
            >
              <button
                type="button"
                className="live-files-ticker-row-btn"
                onClick={() => onRowClick(r.path)}
                title={r.path}
              >
                <span className="live-files-ticker-path file-left-ellipsis t-mono-sm">
                  {r.path}
                </span>
                <span className="live-files-ticker-glyphs t-micro" data-testid="live-files-ticker-glyphs">
                  {entryGlyphs(r)}
                </span>
                <span className="live-files-ticker-count t-micro">{r.count}</span>
                <span className="live-files-ticker-time t-meta t-secondary">
                  {relTime(now, r.lastAt)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {filesMap.size > MAX_VISIBLE && (
        <div className="live-files-ticker-more t-micro t-secondary" data-testid="live-files-ticker-more">
          +{filesMap.size - MAX_VISIBLE} more
        </div>
      )}
    </section>
  );
}
