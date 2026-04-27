/** Left pane: virtualized session list. */
import { useVirtualizer } from '@tanstack/react-virtual';
import { useRef } from 'react';
import { deriveState, type Session } from '../types/agent';
import { Badge, SourceBadge } from './Badge';

function relTime(ms: number, now = Date.now()): string {
  if (!ms) return '—';
  const s = Math.floor((now - ms) / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}

function midEllipsize(s: string, max = 38): string {
  if (s.length <= max) return s;
  const half = Math.floor((max - 1) / 2);
  return s.slice(0, half) + '…' + s.slice(s.length - half);
}

function basename(p: string): string {
  if (!p) return '(no cwd)';
  const parts = p.split('/').filter(Boolean);
  return parts[parts.length - 1] || p;
}

export function SessionList({
  sessions,
  selectedId,
  onSelect,
}: {
  sessions: Session[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const parentRef = useRef<HTMLDivElement>(null);
  const v = useVirtualizer({
    count: sessions.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 56,
    overscan: 8,
  });

  return (
    <div className="session-list-scroller" ref={parentRef}>
      <div
        role="listbox"
        aria-label="Sessions"
        className="session-list-inner"
        style={{ height: v.getTotalSize(), position: 'relative' }}
      >
        {v.getVirtualItems().map((item) => {
          const s = sessions[item.index];
          const state = deriveState(s);
          const selected = s.id === selectedId;
          return (
            <div
              key={s.id}
              data-testid="session-row"
              className={`session-row ${selected ? 'selected' : ''}`}
              role="option"
              aria-selected={selected}
              tabIndex={0}
              onClick={() => onSelect(s.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(s.id);
                }
              }}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: 56,
                transform: `translateY(${item.start}px)`,
              }}
            >
              <div className="session-row-line1">
                <Badge state={state} />
                <span className="session-title t-title">{basename(s.cwd)}</span>
                <SourceBadge source={s.source} />
                {s.unparsedCount > 0 && (
                  <span
                    className="session-warn"
                    title={`${s.unparsedCount} unparsed entries — see right pane.`}
                  >
                    ⚠
                  </span>
                )}
              </div>
              <div className="session-row-line2 t-meta">
                {midEllipsize(s.cwd || '(no cwd)')}
                {s.gitBranch && <> · {s.gitBranch}</>}
                {' · '}
                {s.spanCount}
                {' · '}
                {relTime(s.lastActivityAt)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
