/**
 * SessionHeader — sticky header for the Agent Detail page.
 *
 * Renders: derived title (with title-source data attribute + tooltip),
 * status chip echoing the sidebar bucket (active/idle/ended), and a
 * meta line with cwd. Token / model / duration fields are out-of-scope
 * for Pass A (tracked in 02-design § 3) and will be wired in Pass B.
 *
 * Spec ACs (partial Pass A): AC16 (title + status + cwd), AC17 (1-frame
 * re-render via React's normal update path; the parent passes fresh spans).
 */
import type { Session, Span } from '../types/agent';
import { deriveTitle, type DerivedTitle } from './selectors/deriveTitle';
import { deriveSidebarTab, type SidebarTab } from './selectors/deriveSidebarTab';

const TITLE_SOURCE_LABEL: Record<DerivedTitle['source'], string> = {
  'user-message': 'From first user message',
  cwd: 'From cwd basename',
  id: 'From session id',
};

const TAB_LABEL: Record<SidebarTab, string> = {
  active: 'ACTIVE',
  idle: 'IDLE',
  ended: 'ENDED',
};

interface Props {
  session: Session;
  spans: Span[];
}

export function SessionHeader({ session, spans }: Props) {
  const derived = deriveTitle(session, spans);
  const tab = deriveSidebarTab(session);
  const tooltip = `${derived.title} — ${TITLE_SOURCE_LABEL[derived.source]}`;

  return (
    <header className="session-header" data-testid="session-header">
      <div className="session-header-row1">
        <span
          className="session-header-title t-title"
          data-title-source={derived.source}
          title={tooltip}
        >
          {derived.title}
        </span>
        <span
          className={`session-header-status badge badge-${tab}`}
          data-testid="session-header-status"
          data-tab={tab}
          aria-label={`session ${tab}`}
        >
          <span className="t-micro badge-label">{TAB_LABEL[tab]}</span>
        </span>
      </div>
      <div className="session-header-row2 t-meta t-secondary">
        <span className="session-header-cwd">{session.cwd || '(no cwd)'}</span>
        {session.gitBranch && <> · {session.gitBranch}</>}
      </div>
    </header>
  );
}
