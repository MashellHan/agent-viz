/**
 * SubAgentRosterStrip — fixed 5-card status board for the canonical agent
 * roster. Always rendered; the cards' state derives from the live
 * sub-agent set via `deriveRoleStatus`.
 *
 * Memoized at the card level so an unrelated rollup field change does not
 * re-render every card (perf requirement #5 in dev brief).
 *
 * Spec/design refs:
 *   - docs/features/replay-page-refactor-v2/00-spec.md §B2 (AC9–AC15)
 *   - docs/features/replay-page-refactor-v2/02-design.md §B2
 */
import { memo, useMemo } from 'react';
import type { SubAgentDerived } from './selectors/deriveSubAgents';
import {
  deriveRoleStatus,
  type RoleStatus,
} from './selectors/deriveRoleStatus';
import { deriveRoleToActiveDispatch } from './selectors/deriveRoleToActiveDispatch';
import { useReplayStore } from './store';
import { KIND_META } from '../components/KindIcon';
import { relTime } from './selectors/relTime';

interface Props {
  roles: string[];
  subAgents: SubAgentDerived[];
  /** Override "now" for deterministic tests / replay scrubbing. */
  now?: number;
}

const COUNT_CAP = 9;

export function SubAgentRosterStrip({ roles, subAgents, now }: Props) {
  const nowMs = now ?? Date.now();
  const statusByRole = useMemo(
    () => deriveRoleStatus(roles, subAgents, nowMs),
    [roles, subAgents, nowMs],
  );
  // inspector-agent-conversation B2/AC11: clicking a role with exactly one
  // active dispatch sets the agent selection so the Inspector flips to that
  // sub-agent's transcript. 0 or ≥2 active instances → no-op (multi-instance
  // picker is the inspector-conversation-superpowers follow-up).
  const activeByRole = useMemo(
    () => deriveRoleToActiveDispatch(roles, subAgents),
    [roles, subAgents],
  );
  const setSelection = useReplayStore((s) => s.setSelection);
  const onRoleClick = (role: string) => {
    const ids = activeByRole.get(role) ?? [];
    if (ids.length !== 1) return;
    const id = ids[0];
    const sa = subAgents.find((s) => s.id === id);
    if (!sa) return;
    const sessionId = sa.spans[0]?.sessionId ?? id;
    setSelection({ kind: 'agent', sessionId, agentId: id });
  };

  return (
    <section
      className="sub-agent-roster-strip"
      data-testid="sub-agent-roster-strip"
      role="region"
      aria-label="Agent roster"
      aria-live="polite"
      aria-atomic="false"
    >
      {roles.map((role) => {
        const st = statusByRole.get(role) ?? FALLBACK_IDLE;
        const liveCount = (activeByRole.get(role) ?? []).length;
        return (
          <RoleCard
            key={role}
            role={role}
            status={st}
            now={nowMs}
            liveCount={liveCount}
            onClick={() => onRoleClick(role)}
          />
        );
      })}
    </section>
  );
}

const FALLBACK_IDLE: RoleStatus = {
  state: 'idle',
  count: 0,
  lastSeenAt: null,
  currentAction: null,
  errorSummary: null,
};

interface RoleCardProps {
  role: string;
  status: RoleStatus;
  now: number;
  /** inspector-agent-conversation: number of currently-live (active+stuck)
   *  dispatches for this role. When exactly 1, the card click selects that
   *  dispatch in the Inspector. */
  liveCount: number;
  onClick: () => void;
}

const RoleCard = memo(function RoleCard({ role, status, now, liveCount, onClick }: RoleCardProps) {
  const action = status.currentAction;
  const meta = action ? KIND_META[action.kind] : null;
  const Icon = meta?.icon;

  const ariaLabel = `${role}, ${status.state}${
    action ? `, ${action.kindLabel} ${action.summary}` : ''
  }`;

  const showCount = status.state === 'active' && status.count >= 2;
  const countLabel =
    status.count > COUNT_CAP ? `×${COUNT_CAP}+` : `×${status.count}`;

  let footer: string;
  if (status.state === 'active') {
    footer = action ? relTime(action.timestamp, now) : 'now';
  } else if (status.state === 'recently-finished') {
    footer = action ? `finished ${relTime(action.timestamp, now)}` : 'finished';
  } else if (status.state === 'error') {
    footer = action ? relTime(action.timestamp, now) : 'failed';
  } else {
    footer = status.lastSeenAt ? `idle ${relTime(status.lastSeenAt, now)}` : '—';
  }

  // Tooltip text — explains the no-op for 0 / multi-instance cases so the
  // user understands why nothing happened on click.
  const clickable = liveCount === 1;
  let titleText: string | undefined;
  if (action) titleText = `${action.kindLabel}: ${action.summary}`;
  if (liveCount >= 2) {
    titleText = `${role} has ${liveCount} active instances. Pick one from the cards below to inspect its conversation.`;
  } else if (liveCount === 0 && status.state === 'idle') {
    titleText = `${role} has no active instances yet.`;
  }

  return (
    <div
      className="role-card"
      data-testid="role-card"
      data-role={role}
      data-state={status.state}
      data-clickable={clickable ? 'true' : 'false'}
      role={clickable ? 'button' : 'status'}
      tabIndex={clickable ? 0 : undefined}
      aria-label={ariaLabel}
      title={titleText}
      onClick={onClick}
      onKeyDown={(e) => {
        if (clickable && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
    >
      <header className="role-card-header">
        <span
          className="role-card-dot"
          data-state={status.state}
          aria-hidden
        />
        <span className="role-card-name t-micro">{role.toUpperCase()}</span>
        {showCount && (
          <span
            className="role-card-count-badge t-micro"
            data-testid="role-card-count-badge"
          >
            {countLabel}
          </span>
        )}
      </header>
      <div className="role-card-body t-meta">
        {status.state === 'idle' || !action ? (
          <span className="role-card-em-dash t-tertiary" aria-hidden>
            —
          </span>
        ) : status.state === 'error' ? (
          <span className="role-card-error">
            failed: {status.errorSummary || action.summary || '—'}
          </span>
        ) : (
          <>
            {Icon && (
              <Icon size={12} color={meta!.color} aria-hidden strokeWidth={1.5} />
            )}
            <span
              className="role-card-kind"
              style={{ color: meta!.color }}
              data-kind={action.kind}
            >
              {action.kindLabel}
            </span>
            {action.summary && (
              <span className="role-card-summary"> → {action.summary}</span>
            )}
          </>
        )}
      </div>
      <footer className="role-card-footer t-micro t-tertiary">{footer}</footer>
    </div>
  );
});
