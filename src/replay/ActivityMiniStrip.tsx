/**
 * ActivityMiniStrip — 40px pinned-bottom strip rendering the last 60s of
 * spans across the selected session. Replaces the dense overlapping
 * timeline (AC42).
 *
 * Layout:
 *  - Up to 4 rows total: main on top, then up to 3 sub-agents.
 *  - When more than 3 sub-agents are present, the overflow merges into a
 *    single "subs" row (still keeping total ≤ 4).
 *  - Time axis: last 60s anchored at `now` on the right. Dot x-position
 *    computed as a percentage of the 60s window.
 *  - Dot color is conveyed via `data-kind` so CSS picks the canonical
 *    palette token (`--kind-<name>`).
 *
 * Pure render component — no animation; the parent re-renders on store
 * updates. Suitable for the 1Hz/onSessionUpdated cadence.
 *
 * AC39–AC42.
 */

import { useMemo } from 'react';
import type { Span } from '../types/agent';

interface Props {
  spans: Span[];
  /** ms epoch — usually Date.now(). */
  now: number;
}

const WINDOW_MS = 60_000;
const MAX_ROWS = 4;
const MAX_SUB_LANES = 3; // main + 3 subs = 4

interface RowSpec {
  key: string;
  rowKind: 'main' | 'sub' | 'subs';
  spans: Span[];
  label: string;
}

function isMainRow(s: Span): boolean {
  return !s.isSidechain;
}

export function ActivityMiniStrip({ spans, now }: Props) {
  const rows: RowSpec[] = useMemo(() => {
    const cutoff = now - WINDOW_MS;
    const recent = spans.filter((s) => s.timestamp >= cutoff);

    // Bucket: main vs sub (per sub-agent sessionId).
    const main: Span[] = [];
    const subBySession = new Map<string, Span[]>();
    for (const sp of recent) {
      if (isMainRow(sp)) {
        main.push(sp);
      } else {
        const arr = subBySession.get(sp.sessionId);
        if (arr) arr.push(sp);
        else subBySession.set(sp.sessionId, [sp]);
      }
    }

    // Rank sub-agents by recent activity (most-recent span timestamp).
    const subAgents = Array.from(subBySession.entries())
      .map(([sid, ss]) => ({ sid, lastTs: Math.max(...ss.map((s) => s.timestamp)), ss }))
      .sort((a, b) => b.lastTs - a.lastTs);

    const out: RowSpec[] = [
      { key: 'main', rowKind: 'main', spans: main, label: 'main' },
    ];

    if (subAgents.length <= MAX_SUB_LANES) {
      for (const sa of subAgents) {
        out.push({ key: sa.sid, rowKind: 'sub', spans: sa.ss, label: sa.sid.slice(0, 6) });
      }
    } else {
      // Top-2 individual + merged "subs" row for the rest.
      const topN = MAX_SUB_LANES - 1; // 2
      for (let i = 0; i < topN; i++) {
        const sa = subAgents[i];
        out.push({ key: sa.sid, rowKind: 'sub', spans: sa.ss, label: sa.sid.slice(0, 6) });
      }
      const merged: Span[] = [];
      for (let i = topN; i < subAgents.length; i++) {
        merged.push(...subAgents[i].ss);
      }
      out.push({ key: 'subs-merged', rowKind: 'subs', spans: merged, label: 'subs' });
    }

    return out.slice(0, MAX_ROWS);
  }, [spans, now]);

  return (
    <div
      className="activity-mini-strip"
      data-testid="activity-mini-strip"
      role="img"
      aria-label="Activity over the last minute"
    >
      {rows.map((r) => (
        <div
          key={r.key}
          className={`mini-strip-row mini-strip-row-${r.rowKind}`}
          data-testid="mini-strip-row"
          data-row-kind={r.rowKind}
        >
          <span className="mini-strip-label t-micro t-tertiary">{r.label}</span>
          <div className="mini-strip-track">
            {r.spans.map((sp) => {
              // x = (now - ts) / WINDOW_MS → 0..1 (right edge = now).
              const dx = Math.max(0, Math.min(1, (now - sp.timestamp) / WINDOW_MS));
              const left = (1 - dx) * 100;
              return (
                <span
                  key={sp.id}
                  className="mini-strip-dot"
                  data-testid="mini-strip-dot"
                  data-kind={sp.action.kind}
                  style={{ left: `${left}%` }}
                />
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
