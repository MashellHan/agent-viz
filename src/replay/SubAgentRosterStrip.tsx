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
  OTHER_ROLE_KEY,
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

  // OTHER bucket — non-canonical agentTypes aggregated into a single
  // synthetic card at the right end of the strip. Hidden when empty so the
  // strip never carries a permanent placeholder.
  const otherStatus = statusByRole.get(OTHER_ROLE_KEY);
  const canonicalSet = useMemo(
    () => new Set(roles.map((r) => r.trim().toLowerCase())),
    [roles],
  );
  const otherAgentTypes = useMemo(() => {
    if (!otherStatus) return '';
    const counts = new Map<string, number>();
    for (const sa of subAgents) {
      const k = sa.agentType.trim().toLowerCase();
      if (k && canonicalSet.has(k)) continue;
      const label = sa.agentType.trim() || 'subagent';
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([t, n]) => (n > 1 ? `${t} ×${n}` : t))
      .join(', ');
  }, [otherStatus, subAgents, canonicalSet]);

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
      {otherStatus && (
        <RoleCard
          key={OTHER_ROLE_KEY}
          role={OTHER_ROLE_KEY}
          displayLabel="OTHER"
          status={otherStatus}
          now={nowMs}
          liveCount={(activeByRole.get(OTHER_ROLE_KEY) ?? []).length}
          onClick={() => onRoleClick(OTHER_ROLE_KEY)}
          tooltipBucket={otherAgentTypes}
        />
      )}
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
  /** Optional override for the visible label; defaults to role.toUpperCase().
   *  Used by the synthetic OTHER aggregator card so the label reads "OTHER"
   *  instead of the synthetic key. */
  displayLabel?: string;
  status: RoleStatus;
  now: number;
  /** inspector-agent-conversation: number of currently-live (active+stuck)
   *  dispatches for this role. When exactly 1, the card click selects that
   *  dispatch in the Inspector. */
  liveCount: number;
  onClick: () => void;
  /** OTHER card: comma-separated list of agent types in the bucket;
   *  surfaced in the title attribute so the user can see what's aggregated. */
  tooltipBucket?: string;
}

const RoleCard = memo(function RoleCard({
  role,
  displayLabel,
  status,
  now,
  liveCount,
  onClick,
  tooltipBucket,
}: RoleCardProps) {
  const action = status.currentAction;
  const meta = action ? KIND_META[action.kind] : null;
  const Icon = meta?.icon;
  const visibleLabel = displayLabel ?? role.toUpperCase();
  const ariaName = displayLabel ? displayLabel.toLowerCase() : role;

  // Q-DEV-5 (resolved YES per Designer recommendation): expose user-visible
  // vocabulary in the aria-label state token so screen-reader output matches
  // the post-fix RoleCard footer copy. Internal selector state names
  // (`recently-finished`, `error`) are kept on the data-state attribute so
  // CSS / e2e selectors continue to work unchanged.
  const ariaState =
    status.state === 'recently-finished'
      ? 'done'
      : status.state === 'error'
        ? 'failed'
        : status.state;
  const ariaLabel = `${ariaName}, ${ariaState}${
    action ? `, ${action.kindLabel} ${action.summary}` : ''
  }`;

  // active card body shows ×N when count >=2 OR when this is the OTHER card
  // and total bucket size is >=2 (helps the user see how many agents are
  // hidden behind the aggregator).
  const showCount = status.state === 'active' && status.count >= 2;
  const countLabel =
    status.count > COUNT_CAP ? `×${COUNT_CAP}+` : `×${status.count}`;

  let footer: string;
  if (status.state === 'active') {
    footer = action ? relTime(action.timestamp, now) : 'now';
  } else if (status.state === 'recently-finished') {
    footer = action ? `finished ${relTime(action.timestamp, now)}` : 'finished';
  } else if (status.state === 'error') {
    footer = action ? `failed ${relTime(action.timestamp, now)}` : 'failed';
  } else {
    footer = status.lastSeenAt ? `idle ${relTime(status.lastSeenAt, now)}` : '—';
  }

  // Tooltip text — explains the no-op for 0 / multi-instance cases so the
  // user understands why nothing happened on click.
  const clickable = liveCount === 1;
  let titleText: string | undefined;
  if (action) titleText = `${action.kindLabel}: ${action.summary}`;
  if (liveCount >= 2) {
    titleText = `${ariaName} has ${liveCount} active instances. Pick one from the cards below to inspect its conversation.`;
  } else if (liveCount === 0 && status.state === 'idle') {
    titleText = `${ariaName} has no active instances yet.`;
  }
  // Designer §Tooltips (Q-DESIGN-1 follow-up): explain why a finished /
  // failed RoleCard is non-clickable and where to inspect the transcript.
  if (liveCount === 0 && status.state === 'recently-finished') {
    titleText = `${ariaName} finished ${
      action ? relTime(action.timestamp, now) : ''
    }. Inspect the agent's transcript via the card list below.`.replace('  ', ' ');
  } else if (liveCount === 0 && status.state === 'error') {
    titleText = `${ariaName} failed ${
      action ? relTime(action.timestamp, now) : ''
    }. Inspect the failed transcript via the card list below.`.replace('  ', ' ');
  }
  if (tooltipBucket) {
    titleText = `${tooltipBucket} — click cards below to inspect.`;
  }

  // Q-DESIGN-1: ✓ / ✕ inset glyph for color-blind disambiguation. Decorative
  // — state already announced via aria-label.
  const dotGlyph =
    status.state === 'recently-finished'
      ? '\u2713'
      : status.state === 'error'
        ? '\u2715'
        : null;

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
        >
          {dotGlyph && (
            <span className="role-card-dot-glyph" aria-hidden>
              {dotGlyph}
            </span>
          )}
        </span>
        <span className="role-card-name t-micro">{visibleLabel}</span>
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
        {status.state === 'active' && !action ? (
          // Defensive (AC7 fallback): active state but currentAction null
          // (data race or empty child session). Still render a non-em-dash
          // body so the active card never reads as "—".
          <span className="role-card-summary t-secondary">working…</span>
        ) : status.state === 'idle' || !action ? (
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
