/**
 * IslandMainCard — main-agent card for the Agent Overview Island.
 *
 * 1.25× the linear size of `<IslandSubCard>` (Designer § 4 — visual
 * hierarchy via size + position + edge convergence). Always rendered when
 * a session is selected, even with zero spans (AC7).
 *
 * Stable layoutId="main" so topology swaps (different selectedSessionId)
 * don't dismount it (AC28).
 */
import { motion, useReducedMotion } from 'framer-motion';
import { KindIcon, KIND_META } from '../../components/KindIcon';
import type {
  CurrentTool,
  OverviewMainAgent,
} from '../selectors/deriveOverviewModel';
import { REDUCED_MOTION_TWEEN, SPRING_TOPOLOGY_SWAP } from './springs';

interface Props {
  main: OverviewMainAgent;
  /** Single shared "now" supplied by the Island. */
  now: number;
}

function fmtFreshness(freshness: number | undefined): string {
  if (freshness === undefined) return 'no activity yet';
  if (freshness < 1_000) return `updated ${freshness}ms ago`;
  const s = freshness / 1_000;
  if (s < 60) return `updated ${s.toFixed(1)} s ago`;
  const m = Math.floor(s / 60);
  return `updated ${m}m ago`;
}

function leftEllipsis(p: string, max = 36): string {
  if (p.length <= max) return p;
  return '…' + p.slice(p.length - max + 1);
}

function fmtMsg(msg: string | undefined, max = 120): string | null {
  if (!msg) return null;
  const trimmed = msg.replace(/\s+/g, ' ').trim();
  if (!trimmed) return null;
  if (trimmed.length <= max) return trimmed;
  return trimmed.slice(0, max - 1) + '…';
}

function fmtCurrentTool(tool: CurrentTool | undefined): string {
  if (!tool) return 'thinking…';
  const label = KIND_META[tool.kind]?.label ?? tool.kind;
  return tool.primaryArg ? `${label} · ${leftEllipsis(tool.primaryArg, 32)}` : label;
}

export function IslandMainCard({ main, now }: Props) {
  const reduceMotion = useReducedMotion();
  // `now` may not be needed for any cadence here (freshness already
  // pre-computed by the selector at derive-time), but we accept it so the
  // Island can rebroadcast a single shared tick (Designer § 16: one timer
  // total, not one per card).
  void now;
  const transition = reduceMotion
    ? REDUCED_MOTION_TWEEN
    : { type: 'spring' as const, ...SPRING_TOPOLOGY_SWAP };
  const tool = main.currentTool;
  const intent = fmtMsg(main.lastUserMsg, 120);
  const file = main.currentFile ? leftEllipsis(main.currentFile, 36) : null;
  const isToolActive = !!tool && tool.startedAt > 0;

  return (
    <motion.div
      layout
      layoutId="main"
      transition={transition}
      className="island-main-card"
      data-testid="island-main-card"
      data-tool-active={isToolActive ? 'true' : 'false'}
      role="button"
      tabIndex={0}
      aria-label={`main agent, ${tool ? KIND_META[tool.kind]?.label.toLowerCase() : 'thinking'}`}
    >
      <div className="island-main-card__header">
        <span className="island-main-card__kind t-micro" data-testid="main-card-kind">
          MAIN
        </span>
        <span aria-hidden="true" className="island-main-card__sep">
          ·
        </span>
        <span className="island-main-card__model t-mono-sm" data-testid="main-card-model">
          sonnet-4
        </span>
      </div>
      <div
        className={`island-main-card__tool t-body ${isToolActive ? 'is-active' : ''}`}
        data-testid="main-card-tool"
        title={tool?.primaryArg ?? fmtCurrentTool(tool)}
      >
        {tool && <KindIcon kind={tool.kind} size={14} />}
        <span className="island-main-card__tool-text">{fmtCurrentTool(tool)}</span>
        {isToolActive && (
          <span className="island-main-card__tool-pulse" aria-hidden="true" />
        )}
      </div>
      {file && (
        <div
          className="island-main-card__file t-meta t-secondary file-left-ellipsis"
          data-testid="main-card-file"
          title={main.currentFile ?? ''}
        >
          {file}
        </div>
      )}
      {intent && (
        <div
          className="island-main-card__msg t-meta t-secondary"
          data-testid="main-card-last-msg"
          title={main.lastUserMsg ?? ''}
        >
          you: “{intent}”
        </div>
      )}
      <div
        className="island-main-card__freshness t-micro t-tertiary"
        data-testid="main-card-freshness"
      >
        {fmtFreshness(main.freshness)}
      </div>
    </motion.div>
  );
}
