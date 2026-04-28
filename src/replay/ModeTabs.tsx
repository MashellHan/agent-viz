/** ModeTabs — Swimlane / Replay strip atop the center pane.
 *  Replaced by Breadcrumb when a cross-session breadcrumb stack is active. */
import { activeCrumb } from './breadcrumb';
import { useReplayStore } from './store';

export type CenterMode = 'swimlane' | 'replay';

interface Props {
  mode: CenterMode;
  onChange: (m: CenterMode) => void;
}

export function ModeTabs({ mode, onChange }: Props) {
  const breadcrumb = useReplayStore((s) => s.breadcrumb);
  const popBreadcrumb = useReplayStore((s) => s.popBreadcrumb);
  const popToBreadcrumb = useReplayStore((s) => s.popToBreadcrumb);

  if (breadcrumb.length > 1) {
    return (
      <div className="breadcrumb-strip" data-testid="breadcrumb-strip">
        <button className="breadcrumb-back" onClick={popBreadcrumb} aria-label="Back">
          ←
        </button>
        {breadcrumb.map((c, i) => (
          <span key={c.sessionId}>
            <button
              className={`crumb ${i === breadcrumb.length - 1 ? 'active' : ''}`}
              onClick={() => popToBreadcrumb(i)}
            >
              {c.label}
            </button>
            {i < breadcrumb.length - 1 && <span className="crumb-sep">/</span>}
          </span>
        ))}
      </div>
    );
  }

  void activeCrumb;
  return (
    <div className="mode-tabs" data-testid="mode-tabs">
      <button
        className={`mode-tab ${mode === 'replay' ? 'active' : ''}`}
        onClick={() => onChange('replay')}
        data-testid="mode-tab-replay"
        title="Replay (⌘1)"
      >
        Replay
      </button>
      <button
        className={`mode-tab ${mode === 'swimlane' ? 'active' : ''}`}
        onClick={() => onChange('swimlane')}
        data-testid="mode-tab-swimlane"
        title="Swimlane (⌘2)"
      >
        Swimlane
      </button>
    </div>
  );
}
