/** ModeTabs — Flow / Overview strip atop the center pane.
 *  Replaced by Breadcrumb when a cross-session breadcrumb stack is active.
 *  Swimlane tab retired in v0.4.4 (see docs/features/swimlane-retire). */
import { activeCrumb } from './breadcrumb';
import { useReplayStore } from './store';

export type CenterMode = 'replay' | 'overview';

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
        title="Flow (⌘1)"
      >
        Flow
      </button>
      <button
        className={`mode-tab ${mode === 'overview' ? 'active' : ''}`}
        onClick={() => onChange('overview')}
        data-testid="mode-tab-overview"
        title="Overview (⌘2 / ⌘3)"
      >
        Overview
      </button>
    </div>
  );
}
