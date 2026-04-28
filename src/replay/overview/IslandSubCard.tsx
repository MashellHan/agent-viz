/**
 * IslandSubCard — sub-agent card variant for the Agent Overview Island.
 *
 * Rendered as a child of `<AgentIsland>` (Pass B, Constellation only).
 * Two variants:
 *   - default (~280×96 in Constellation)
 *   - compact (`compact` prop) — narrower for Cluster grid (Pass C will use)
 *
 * Wraps a Framer Motion `motion.div` with `layout` so the AgentIsland's
 * `<LayoutGroup>` can FLIP-animate position changes via transform-only
 * (Designer § 16: GPU compositing only).
 *
 * NestedPip (`+N nested` grandchild affordance) is a Pass C concern — the
 * `nestedCount` prop is accepted now so Pass C can render it without
 * touching this file's API.
 *
 * Accessibility: focusable button with `aria-label` summarising agent type,
 * status, and current tool (AC32–34). Color is never the sole state signal.
 */
import { motion, useReducedMotion } from 'framer-motion';
import type { CSSProperties } from 'react';
import { KindIcon, KIND_META } from '../../components/KindIcon';
import type {
  CurrentTool,
  OverviewChild,
} from '../selectors/deriveOverviewModel';
import {
  REDUCED_MOTION_TWEEN,
  SPRING_CHILD_ENTER,
  SPRING_CHILD_EXIT,
} from './springs';
import type { SubAgentStatus } from '../selectors/deriveSubAgentStatus';

interface Props {
  child: OverviewChild;
  /** Caller supplies a single tick so all cards in one Island share the same "now". */
  now: number;
  /** Compact variant — narrower for Cluster grid (Pass C). */
  compact?: boolean;
}

const STATUS_LABEL: Record<SubAgentStatus, string> = {
  active: 'ACTIVE',
  done: 'DONE',
  failed: 'FAILED',
  stuck: 'STUCK',
  idle: 'IDLE',
};

function fmtRel(ms: number): string {
  if (ms < 1_000) return `${Math.max(0, ms)}ms`;
  const s = Math.floor(ms / 1_000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  return `${h}h`;
}

function leftEllipsis(path: string, max = 28): string {
  if (path.length <= max) return path;
  return '…' + path.slice(path.length - max + 1);
}

function fmtCurrentTool(tool: CurrentTool | undefined, compact: boolean): string {
  if (!tool) return 'thinking…';
  const label = KIND_META[tool.kind]?.label ?? tool.kind;
  const arg = tool.primaryArg ? leftEllipsis(tool.primaryArg, compact ? 18 : 26) : '';
  return arg ? `${label} · ${arg}` : label;
}

function buildAriaLabel(child: OverviewChild, relAge: string): string {
  const type = child.agentType || 'sub-agent';
  const status = STATUS_LABEL[child.status].toLowerCase();
  const toolPart = child.currentTool
    ? `, ${KIND_META[child.currentTool.kind]?.label.toLowerCase() ?? child.currentTool.kind}${
        child.currentTool.primaryArg ? ' ' + child.currentTool.primaryArg : ''
      }`
    : '';
  return `${type} sub-agent, ${status}${toolPart}, ${relAge} ago`;
}

export function IslandSubCard({ child, now, compact = false }: Props) {
  const reduceMotion = useReducedMotion();
  const relAge = fmtRel(now - child.lastActivity);
  const toolLine = fmtCurrentTool(child.currentTool, compact);
  const fileLine = child.currentFile ? leftEllipsis(child.currentFile, compact ? 22 : 32) : null;
  const transition = reduceMotion ? REDUCED_MOTION_TWEEN : { type: 'spring' as const, ...SPRING_CHILD_ENTER };
  const exitTransition = reduceMotion
    ? REDUCED_MOTION_TWEEN
    : { type: 'spring' as const, ...SPRING_CHILD_EXIT };

  const className = [
    'island-sub-card',
    `island-sub-card-${child.status}`,
    compact ? 'island-sub-card-compact' : null,
  ]
    .filter(Boolean)
    .join(' ');

  // Border-tint by status (color is supplemental — text label always present).
  const style: CSSProperties = {
    // Pure decoration; carries no info not also in the badge label.
    ['--card-status-tint' as string]: statusTint(child.status),
  };

  return (
    <motion.div
      layout
      layoutId={`sub-${child.id}`}
      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.85 }}
      animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.92 }}
      transition={transition}
      // Framer Motion picks `exit` transition automatically when inside <AnimatePresence>.
      // We cannot per-state-set the exit transition, so we annotate via style/data.
      data-exit-transition={JSON.stringify(exitTransition)}
      className={className}
      data-testid="island-sub-card"
      data-status={child.status}
      data-compact={compact ? 'true' : undefined}
      role="button"
      tabIndex={0}
      aria-label={buildAriaLabel(child, relAge)}
      style={style}
    >
      <div className="island-sub-card__header">
        <span className="island-sub-card__type t-mono-sm" data-testid="sub-card-type">
          {child.agentType || 'subagent'}
        </span>
        <span
          className={`badge badge-${child.status}`}
          data-testid="sub-card-status"
          data-status={child.status}
        >
          <span className="t-micro badge-label">{STATUS_LABEL[child.status]}</span>
        </span>
      </div>
      <div
        className="island-sub-card__tool t-meta"
        data-testid="sub-card-tool"
        title={child.currentTool?.primaryArg ?? toolLine}
      >
        {child.currentTool && (
          <KindIcon kind={child.currentTool.kind} size={compact ? 12 : 14} />
        )}
        <span className="island-sub-card__tool-text">{toolLine}</span>
      </div>
      {fileLine && (
        <div
          className="island-sub-card__file t-meta t-secondary file-left-ellipsis"
          data-testid="sub-card-file"
          title={child.currentFile ?? ''}
        >
          {fileLine}
        </div>
      )}
      <div className="island-sub-card__footer t-micro t-secondary">
        <span data-testid="sub-card-files-count">
          {child.filesTouchedCount} {child.filesTouchedCount === 1 ? 'file' : 'files'}
        </span>
        <span aria-hidden="true"> · </span>
        <span data-testid="sub-card-relage">{relAge} ago</span>
      </div>
    </motion.div>
  );
}

function statusTint(status: SubAgentStatus): string {
  switch (status) {
    case 'active':
      return 'var(--state-live)';
    case 'stuck':
      return 'var(--kind-subagent)';
    case 'failed':
      return 'var(--state-error)';
    case 'done':
      return 'var(--text-tertiary)';
    case 'idle':
      return 'var(--state-idle)';
  }
}
