/** ModeTabs — Flow / Replay / Overview strip atop the center pane.
 *
 * flow-live-activity v1: ⌘1 Flow = new live cockpit; ⌘2 Replay = the
 * full-history surface that previously occupied ⌘1; ⌘3 Overview unchanged.
 *
 * Replaced by Breadcrumb when a cross-session breadcrumb stack is active.
 */
import { activeCrumb } from './breadcrumb';
import { useReplayStore } from './store';

export type CenterMode = 'flow' | 'replay' | 'overview';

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
        className={`mode-tab ${mode === 'flow' ? 'active' : ''}`}
        onClick={() => onChange('flow')}
        data-testid="mode-tab-flow"
        title="Flow · live (⌘1)"
      >
        Flow
      </button>
      <button
        className={`mode-tab ${mode === 'replay' ? 'active' : ''}`}
        onClick={() => onChange('replay')}
        data-testid="mode-tab-replay"
        title="Replay · full session (⌘2)"
      >
        Replay
      </button>
      <button
        className={`mode-tab ${mode === 'overview' ? 'active' : ''}`}
        onClick={() => onChange('overview')}
        data-testid="mode-tab-overview"
        title="Overview (⌘3)"
      >
        Overview
      </button>
    </div>
  );
}
