/**
 * NodeDetailDrawer — 420px right-pane in Replay mode. Per-kind body via
 * <NodeBody/>. file_edit lazy-loads react-diff-viewer-continued (handled
 * inside NodeBody).
 */
import { useActiveFrames, useReplayStore } from './store';
import { KIND_META, KindIcon } from '../components/KindIcon';
import NodeBody, { fmtAbsTime, fmtRel } from './NodeBody';

export function NodeDetailDrawer({ onNavigateChild }: { onNavigateChild?: (childSessionId: string, label: string) => void }) {
  const drawerOpen = useReplayStore((s) => s.drawerOpen);
  const selectedSpanId = useReplayStore((s) => s.selectedSpanId);
  const setSelected = useReplayStore((s) => s.setSelected);
  const frames = useActiveFrames();

  if (!drawerOpen || !selectedSpanId) {
    return (
      <aside className="node-drawer" data-testid="node-drawer-empty">
        <div className="node-drawer-empty">
          Click any frame to inspect its node.
          <br />
          <span style={{ color: 'var(--text-tertiary)', fontSize: 11 }}>Esc closes the drawer.</span>
        </div>
      </aside>
    );
  }

  const idx = frames.findIndex((f) => f.id === selectedSpanId);
  const span = idx >= 0 ? frames[idx] : null;
  if (!span) {
    return <aside className="node-drawer" data-testid="node-drawer-empty" />;
  }
  const meta = KIND_META[span.action.kind];
  const baseMs = frames[0]?.timestamp ?? 0;

  return (
    <aside className="node-drawer" data-testid="node-drawer">
      <div className="drawer-header">
        <div className="drawer-header-row1">
          <KindIcon kind={span.action.kind} size={20} />
          <span className="drawer-kind-label" style={{ color: meta.color }}>
            {meta.label}
          </span>
          <button
            className="drawer-close"
            onClick={() => setSelected(null)}
            aria-label="Close drawer"
          >
            ×
          </button>
        </div>
        <div className="drawer-meta">
          Frame {idx + 1} / {frames.length} · {fmtAbsTime(span.timestamp)} · {fmtRel(span.timestamp, baseMs)}
          {span.durationMs != null && <> · {span.durationMs} ms</>}
          {span.tokenUsage && (
            <> · {(span.tokenUsage.input + span.tokenUsage.output).toLocaleString()} tokens</>
          )}
        </div>
      </div>
      <div className="drawer-body">
        <NodeBody action={span.action} onNavigateChild={onNavigateChild} />
      </div>
    </aside>
  );
}
