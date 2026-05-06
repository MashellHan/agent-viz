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
        return <RoleCard key={role} role={role} status={st} now={nowMs} />;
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
}

const RoleCard = memo(function RoleCard({ role, status, now }: RoleCardProps) {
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

  return (
    <div
      className="role-card"
      data-testid="role-card"
      data-role={role}
      data-state={status.state}
      role="status"
      aria-label={ariaLabel}
      title={action ? `${action.kindLabel}: ${action.summary}` : undefined}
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
