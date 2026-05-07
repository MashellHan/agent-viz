/**
 * SubAgentCard — single sub-agent surface inside the AgentDetail page.
 *
 * Two variants:
 *   - default (124 px+ tall): header row · title · counters · top-3 files
 *     · action row.
 *   - compact (`compact` prop, < 720 px center pane per 02-design § 6):
 *     single-line `[badge] [title] [+files chip] [→]`.
 *
 * Visual treatment:
 *   - STUCK card: soft-orange hairline border + a one-shot 200 ms opacity
 *     0.4 → 1 + 600 ms scale 1.04 → 1 settle on the STUCK transition. The
 *     CSS animation is keyed on `data-status="stuck"` — the keyframes only
 *     play once per status transition because React keys SubAgentCards by
 *     `subAgent.id`. `prefers-reduced-motion` collapses the keyframes to a
 *     1-frame snap (handled in replay.css).
 *   - FAILED: 4 px left-edge red stripe + red status badge.
 *
 * Title-source tooltip: when `titleSource` is supplied (typically by the
 * SubAgentCardList wrapper), the title's `title=` HTML attribute reads
 * `"<title> — <human label>"` to help debug surprise titles. The tooltip
 * vocabulary matches SessionHeader.
 */
import { useState } from 'react';
import type { SubAgentDerived } from './selectors/deriveSubAgents';

export type TitleSource = 'user-message' | 'prompt' | 'ordinal';

const TITLE_SOURCE_LABEL: Record<TitleSource, string> = {
  'user-message': 'From first user message',
  prompt: 'From dispatch prompt',
  ordinal: 'From agent type ordinal',
};

const STATUS_LABEL: Record<SubAgentDerived['status'], string> = {
  active: 'ACTIVE',
  done: 'DONE',
  failed: 'FAILED',
  stuck: 'STUCK',
  idle: 'IDLE',
};

/** Q-DESIGN-1 (subagent-status-and-roster-fix): inset glyph for the DONE /
 *  FAILED badges. Mirrors the RoleCard dot-glyph so the user reads the same
 *  "✓ = finished, ✕ = failed" vocabulary in both surfaces. Decorative —
 *  STATUS_LABEL already announces the state textually. */
const STATUS_GLYPH: Partial<Record<SubAgentDerived['status'], string>> = {
  done: '\u2713',
  failed: '\u2715',
};

interface Props {
  subAgent: SubAgentDerived;
  /** Caller supplies "now" so card-list pages can share a single tick. */
  now: number;
  /** Compact (single-line) variant for narrow center panes. */
  compact?: boolean;
  /** Optional source-of-title for tooltip enrichment. */
  titleSource?: TitleSource;
  /** Click handler for "Open in Replay" — wired by parent. */
  onOpenReplay?: (id: string) => void;
  /** Click on the card body — opens sub-agent conversation in Inspector. */
  onSelect?: (id: string) => void;
  /** Whether this card is the currently selected agent in the Inspector. */
  selected?: boolean;
}

function fmtRel(ms: number): string {
  if (ms < 1_000) return `${ms}ms`;
  const s = Math.floor(ms / 1_000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rs = s % 60;
  if (m < 60) return rs > 0 ? `${m}m ${rs}s` : `${m}m`;
  const h = Math.floor(m / 60);
  return `${h}h`;
}

export function SubAgentCard({
  subAgent,
  now,
  compact,
  titleSource,
  onOpenReplay,
  onSelect,
  selected,
}: Props) {
  const { id, title, agentType, ordinal, taskDescription, status, lastActivityAt, filesTouched } =
    subAgent;
  const inactive = Math.max(0, now - lastActivityAt);
  // B4 hotpatch: popover open state for "Why stuck?" affordance.
  const [whyStuckOpen, setWhyStuckOpen] = useState(false);
  const tooltipBase = titleSource ? `${title} — ${TITLE_SOURCE_LABEL[titleSource]}` : title;
  // B3 hotpatch (AC27): when upstream omitted `subagent_type`, render the
  // 1-based dispatch ordinal so cards read "subagent #1", "subagent #2"
  // instead of every card showing the literal "subagent".
  const agentTypeLabel = agentType || `subagent #${ordinal}`;

  const className = [
    'sub-agent-card',
    `sub-agent-card-${status}`,
    compact ? 'sub-agent-card-compact' : null,
    selected ? 'sub-agent-card-selected' : null,
  ]
    .filter(Boolean)
    .join(' ');

  if (compact) {
    return (
      <div
        className={className}
        data-testid="sub-agent-card"
        data-status={status}
        data-selected={selected ? 'true' : 'false'}
        role="article"
        aria-label={`sub-agent ${title}`}
        onClick={() => onSelect?.(id)}
      >
        <span
          className={`badge badge-${status}`}
          data-testid="card-status"
          data-status={status}
        >
          {STATUS_GLYPH[status] && (
            <span className="badge-glyph" aria-hidden>
              {STATUS_GLYPH[status]}
            </span>
          )}
          <span className="t-micro badge-label">{STATUS_LABEL[status]}</span>
        </span>
        <span
          className="sub-agent-card-title t-body"
          data-testid="card-title"
          title={tooltipBase}
        >
          {title}
        </span>
        <span className="sub-agent-card-agent-type t-mono-sm" data-testid="card-agent-type">
          {agentTypeLabel}
        </span>
        {filesTouched.length > 0 && (
          <span className="sub-agent-card-files-chip t-micro t-secondary">
            {filesTouched.length} files
          </span>
        )}
        <button
          type="button"
          className="sub-agent-card-open"
          data-testid="card-open-replay"
          onClick={(e) => {
            e.stopPropagation();
            onOpenReplay?.(id);
          }}
          aria-label="open in replay"
        >
          →
        </button>
      </div>
    );
  }

  const top3 = filesTouched.slice(0, 3);
  const moreCount = Math.max(0, filesTouched.length - 3);

  return (
    <div
      className={className}
      data-testid="sub-agent-card"
      data-status={status}
      data-selected={selected ? 'true' : 'false'}
      role="article"
      aria-label={`sub-agent ${title}`}
      onClick={() => onSelect?.(id)}
    >
      <div className="sub-agent-card-header">
        <span
          className="sub-agent-card-role-pill"
          data-testid="card-agent-type"
          data-role={agentType || 'unknown'}
          title={agentTypeLabel}
        >
          {agentTypeLabel}
        </span>
        <span
          className={`badge badge-${status}`}
          data-testid="card-status"
          data-status={status}
        >
          {STATUS_GLYPH[status] && (
            <span className="badge-glyph" aria-hidden>
              {STATUS_GLYPH[status]}
            </span>
          )}
          <span className="t-micro badge-label">{STATUS_LABEL[status]}</span>
        </span>
        <span className="sub-agent-card-elapsed t-meta t-secondary">
          {fmtRel(inactive)} ago
        </span>
      </div>
      <div
        className="sub-agent-card-title t-body"
        data-testid="card-title"
        title={tooltipBase}
      >
        {title}
      </div>
      {taskDescription && taskDescription !== title && (
        <div className="sub-agent-card-task t-meta t-secondary" data-testid="card-task">
          {taskDescription}
        </div>
      )}
      {status === 'stuck' && (
        <div
          className="sub-agent-card-no-activity t-meta"
          data-testid="card-no-activity"
        >
          <span>NO ACTIVITY {fmtRel(inactive)}</span>
          <button
            type="button"
            className="sub-agent-why-stuck-btn t-micro"
            data-testid="why-stuck-btn"
            aria-expanded={whyStuckOpen}
            aria-label="why is this sub-agent stuck?"
            onClick={() => setWhyStuckOpen((v) => !v)}
          >
            Why stuck?
          </button>
          {whyStuckOpen && (
            <div
              className="sub-agent-why-stuck-popover t-meta"
              data-testid="why-stuck-popover"
              role="tooltip"
            >
              No span activity for {fmtRel(inactive)} while the parent session is still live.
            </div>
          )}
        </div>
      )}
      {top3.length > 0 && (
        <ul className="sub-agent-card-files" data-testid="card-files">
          {top3.map((p) => (
            <li
              key={p}
              className="sub-agent-card-file file-left-ellipsis t-mono-sm"
              data-testid="card-file-row"
              title={p}
            >
              {p}
            </li>
          ))}
          {moreCount > 0 && (
            <li
              className="sub-agent-card-file-more t-micro t-secondary"
              data-testid="card-file-more"
            >
              + {moreCount} more →
            </li>
          )}
        </ul>
      )}
      <div className="sub-agent-card-actions">
        <button
          type="button"
          className="sub-agent-card-open t-meta"
          data-testid="card-open-replay"
          onClick={(e) => {
            e.stopPropagation();
            onOpenReplay?.(id);
          }}
        >
          Open in Replay →
        </button>
      </div>
    </div>
  );
}
