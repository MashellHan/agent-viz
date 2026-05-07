/** Left pane: virtualized session list. */
import { useVirtualizer } from '@tanstack/react-virtual';
import { useEffect, useRef } from 'react';
import { deriveState, type Session } from '../types/agent';
import { deriveTitle, type DerivedTitle } from '../replay/selectors/deriveTitle';
import { deriveProjectLabel } from '../replay/selectors/deriveProjectLabel';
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

const TITLE_SOURCE_LABEL: Record<DerivedTitle['source'], string> = {
  'user-message': 'From first user message',
  cwd: 'From cwd basename',
  id: 'From session id',
};

const ROW_HEIGHT = 72;
const DIVIDER_HEIGHT = 32;

export function SessionList({
  sessions,
  selectedId,
  onSelect,
  titleFor,
  idleStartIndex = -1,
  dividerLabels,
}: {
  sessions: Session[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  /**
   * Optional: override per-session derived title. When omitted, the list
   * derives a title from session metadata only (no spans), which falls
   * through to cwd basename. App.tsx wires this from the replay store's
   * frame cache so titles upgrade in-place once a session is hydrated.
   */
  titleFor?: (s: Session) => DerivedTitle;
  /**
   * Optional: index of the first session that should render under an "IDLE"
   * group divider. Used by the merged Live tab to visually separate active
   * sessions (top) from idle ones (below). -1 / omitted = no divider.
   * Kept for backward compatibility — equivalent to passing
   * `dividerLabels = { [idleStartIndex]: 'IDLE' }`.
   */
  idleStartIndex?: number;
  /**
   * Generic divider map: render a label above the row at each given index.
   * Used by the Ended tab to render "TODAY" / "YESTERDAY" / month headers.
   * Takes precedence over `idleStartIndex` when both are provided.
   */
  dividerLabels?: Record<number, string>;
}) {
  const parentRef = useRef<HTMLDivElement>(null);
  // Resolve which indices have a divider above them. dividerLabels takes
  // precedence; falling back to idleStartIndex preserves the iter-3 Live
  // tab wiring without changes.
  const labelAt = (i: number): string | null => {
    if (dividerLabels && i in dividerLabels) return dividerLabels[i];
    if (i === idleStartIndex) return 'IDLE';
    return null;
  };
  const v = useVirtualizer({
    count: sessions.length,
    getScrollElement: () => parentRef.current,
    estimateSize: (i) => (labelAt(i) ? ROW_HEIGHT + DIVIDER_HEIGHT : ROW_HEIGHT),
    overscan: 8,
  });
  // When divider positions shift (sessions ageing into idle, or crossing
  // a date boundary in the Ended tab), the virtualizer's per-index size
  // cache is stale. Force a remeasure.
  useEffect(() => {
    v.measure();
  }, [v, idleStartIndex, dividerLabels, sessions.length]);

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
          const derived = titleFor ? titleFor(s) : deriveTitle(s, []);
          const project = deriveProjectLabel(s.cwd);
          // Iter-2 collision sentinel: if title fell through to cwd basename
          // and equals the project label, the row would render the same
          // string twice (line1 and line2). Suppress line1 to a muted
          // placeholder so hierarchy reads correctly.
          const titleCollides =
            derived.source === 'cwd' && derived.title === project.label;
          const titleText = titleCollides ? '(no preview)' : derived.title;
          const titleTooltip = titleCollides
            ? 'No first-user-message preview yet'
            : `${derived.title} — ${TITLE_SOURCE_LABEL[derived.source]}`;
          const projectLabel = midEllipsize(project.label, 30);
          const projectTooltip =
            project.source === 'missing' ? 'No cwd recorded' : project.tooltip ?? undefined;
          const metaCwd = midEllipsize(s.cwd || '(no cwd)');
          const dividerLabel = labelAt(item.index);
          return (
            <div key={s.id} style={{ display: 'contents' }}>
              {dividerLabel && (
                <div
                  className="idle-divider"
                  data-testid={
                    dividerLabel === 'IDLE' ? 'idle-divider' : `divider-${dividerLabel}`
                  }
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    height: DIVIDER_HEIGHT,
                    transform: `translateY(${item.start}px)`,
                  }}
                >
                  {dividerLabel}
                  <span className="idle-divider-rule" aria-hidden="true" />
                </div>
              )}
            <div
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
                height: ROW_HEIGHT,
                transform: `translateY(${item.start + (dividerLabel ? DIVIDER_HEIGHT : 0)}px)`,
              }}
            >
              <div className="session-row-line1">
                <Badge state={state} />
                <span
                  className="session-title t-title"
                  data-testid="session-row-project"
                  data-project-source={project.source}
                  title={projectTooltip}
                >
                  {projectLabel}
                </span>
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
              <div
                className="session-row-line2 t-project"
                data-testid="session-row-title"
                data-title-source={derived.source}
                data-title-collision={titleCollides ? 'suppressed' : undefined}
                title={titleTooltip}
              >
                {titleText}
              </div>
              <div
                className="session-row-line3 t-meta"
                data-testid="session-row-meta"
              >
                {metaCwd}
                {s.gitBranch && <> · {s.gitBranch}</>}
                {' · '}
                {s.spanCount} spans
                {' · '}
                {relTime(s.lastActivityAt)}
              </div>
            </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
