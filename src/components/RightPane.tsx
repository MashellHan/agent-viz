/** Right pane: virtualized span list for the selected session, plus header. */
import { useEffect, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { getSessionSpans, onSessionUpdated } from '../ipc/sessions';
import { deriveState, type Session, type Span } from '../types/agent';
import { Badge } from './Badge';
import { SpanRow } from './SpanRow';

function fmtAbsTime(ms: number): string {
  if (!ms) return '—';
  return new Date(ms).toLocaleTimeString();
}

export function RightPane({ session }: { session: Session | null }) {
  const [spans, setSpans] = useState<Span[]>([]);
  const [loading, setLoading] = useState(false);
  const parentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    if (!session) {
      setSpans([]);
      return;
    }
    setLoading(true);
    getSessionSpans(session.id).then((ss) => {
      if (cancelled) return;
      setSpans(ss);
      setLoading(false);
    });
    let unlisten: (() => void) | null = null;
    onSessionUpdated((sid) => {
      if (sid !== session.id) return;
      getSessionSpans(session.id).then((ss) => {
        if (!cancelled) setSpans(ss);
      });
    }).then((u) => {
      if (cancelled) u();
      else unlisten = u;
    });
    return () => {
      cancelled = true;
      if (unlisten) unlisten();
    };
  }, [session?.id]);

  const v = useVirtualizer({
    count: spans.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 36,
    overscan: 16,
  });

  if (!session) {
    return (
      <div className="right-empty" role="region" aria-label="Span list">
        <div className="t-display">Select a session</div>
        <div className="t-body t-secondary">Use ↑↓ in the left list to navigate.</div>
      </div>
    );
  }

  return (
    <div className="right-pane" role="region" aria-label={`Span list for ${session.id}`}>
      <header className="right-header">
        <div className="right-title t-title">{session.cwd || '(no cwd)'}</div>
        <div className="right-sub t-meta">
          {session.gitBranch && <>branch: {session.gitBranch} · </>}
          <Badge state={deriveState(session)} /> · {session.spanCount} spans · started{' '}
          {fmtAbsTime(session.startedAt)}
          {session.jsonlVersion && <> · v{session.jsonlVersion}</>}
        </div>
      </header>

      {session.unparsedCount > 0 && (
        <div className="partial-parse-banner" role="status">
          <span className="dot" />
          <span>{session.unparsedCount} entries unparsed in this session</span>
        </div>
      )}

      {loading ? (
        <div className="right-loading t-body">Loading spans…</div>
      ) : spans.length === 0 ? (
        <div className="right-empty">
          <div className="t-body t-secondary">Waiting for the first action…</div>
        </div>
      ) : (
        <div className="span-scroller" ref={parentRef}>
          <div style={{ height: v.getTotalSize(), position: 'relative' }} role="list">
            {v.getVirtualItems().map((item) => (
              <div
                key={spans[item.index].id}
                ref={v.measureElement}
                data-index={item.index}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  transform: `translateY(${item.start}px)`,
                }}
              >
                <SpanRow span={spans[item.index]} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
