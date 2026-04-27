/**
 * BurstPopover — small floating panel anchored on a clicked BurstGlyph.
 * Lists the spans inside the cluster grouped by kind, click to dive into
 * the row in the right pane (re-uses setSelectedSpanId).
 */

import { memo, useEffect, useRef } from 'react';
import { useSwimlaneStore } from './store';
import type { Span } from '../types/agent';

interface BurstPopoverProps {
  /** All spans across all visible lanes (looked up by id). */
  spansById: Map<string, Span>;
}

export const BurstPopover = memo(function BurstPopover({ spansById }: BurstPopoverProps) {
  const burst = useSwimlaneStore((s) => s.selectedBurst);
  const setBurst = useSwimlaneStore((s) => s.setSelectedBurst);
  const setSelectedSpanId = useSwimlaneStore((s) => s.setSelectedSpanId);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!burst) return;
    const onDocClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setBurst(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBurst(null);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [burst, setBurst]);

  if (!burst) return null;

  const spans = burst.spanIds.map((id) => spansById.get(id)).filter(Boolean) as Span[];
  // Group by kind.
  const byKind = new Map<string, Span[]>();
  for (const s of spans) {
    const k = s.action.kind;
    if (!byKind.has(k)) byKind.set(k, []);
    byKind.get(k)!.push(s);
  }
  const sortedKinds = [...byKind.entries()].sort((a, b) => b[1].length - a[1].length);

  // Position to the right of the anchor; clamp to viewport (best-effort).
  const left = burst.anchorX + 220; // +200 lane header + 20 gap
  const top = Math.max(burst.anchorY + 60, 80);

  return (
    <div
      ref={ref}
      data-testid="burst-popover"
      className="burst-popover"
      style={{ left, top }}
      role="dialog"
      aria-label="Burst cluster details"
    >
      <div className="burst-popover-head">
        <span className="t-meta">burst · {spans.length} spans</span>
        <button className="burst-popover-close" onClick={() => setBurst(null)} aria-label="Close">
          ×
        </button>
      </div>
      <div className="burst-popover-body">
        {sortedKinds.map(([kind, list]) => (
          <button
            key={kind}
            className="burst-popover-row"
            onClick={() => {
              setSelectedSpanId(list[0].id);
              setBurst(null);
            }}
          >
            <span className="burst-popover-kind">{kind.replace(/_/g, ' ')}</span>
            <span className="burst-popover-count">{list.length}</span>
          </button>
        ))}
      </div>
    </div>
  );
});
