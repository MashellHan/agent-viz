/**
 * CurrentStepPanel — 380px right panel in Flow view. Header + reused
 * <NodeBody/> body + footer. Distinct from the iter-1 NodeDetailDrawer
 * (which floats to the right of the entire Replay shell); this panel
 * lives inside the Flow surface and always shows the *playhead* span,
 * not a click-selected one.
 */
import type { Span } from '../../types/agent';
import NodeBody from '../NodeBody';
import { KIND_META, KindIcon } from '../../components/KindIcon';

interface Props {
  frames: Span[];
  currentFrame: number;
  /** Optional callback if the body has a child-session jump. */
  onNavigateChild?: (childSessionId: string, label: string) => void;
}

export function CurrentStepPanel({ frames, currentFrame, onNavigateChild }: Props) {
  const span = frames[currentFrame];
  if (!span) {
    return (
      <aside className="current-step-panel" data-testid="current-step-panel">
        <div className="current-step-empty">No frame selected.</div>
      </aside>
    );
  }
  const meta = KIND_META[span.action.kind];
  const baseMs = frames[0]?.timestamp ?? 0;
  const tSec = Math.max(0, Math.floor((span.timestamp - baseMs) / 1000));

  return (
    <aside
      className="current-step-panel"
      data-testid="current-step-panel"
      data-kind={span.action.kind}
    >
      <header className="current-step-header">
        <KindIcon kind={span.action.kind} size={20} />
        <span className="current-step-kind" style={{ color: meta.color }}>
          {meta.label}
        </span>
        <span className="current-step-frame">
          step {currentFrame + 1} / {frames.length}
        </span>
      </header>
      <div className="current-step-body">
        <NodeBody action={span.action} onNavigateChild={onNavigateChild} />
      </div>
      <footer className="current-step-footer">
        t = +{tSec}s
        {span.durationMs != null && <> · {span.durationMs} ms</>}
        {span.tokenUsage && (
          <> · {(span.tokenUsage.input + span.tokenUsage.output).toLocaleString()} tok</>
        )}
      </footer>
    </aside>
  );
}
