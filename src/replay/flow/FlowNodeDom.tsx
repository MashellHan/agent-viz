/**
 * FlowNodeDom — DOM-rendered Flow node (iter-3 visual hotfix).
 *
 * Replaces Canvas2D node painting on the on-screen render path. CSS owns
 * color (resolves `var(...)` natively — fixes the iter-2 silent-fail of
 * `ctx.fillStyle = 'var(--text-body)'`), KindIcon SVG, label, summary text,
 * and state classes via `data-state`. Lane bands stay Canvas2D (no text,
 * no var() needed). The Canvas2D `drawFlowNode` helper in `FlowNode.tsx`
 * is retained for offscreen-render test fixtures and the old test surface.
 *
 * One `<article>` per painted-window span, absolutely positioned over the
 * shared canvas+svg layer. Stable `key={span.id}` keeps React from churning
 * mounts during play.
 */
import { memo } from 'react';
import type { Span } from '../../types/agent';
import { KIND_META, KIND_META_HEX, KindIcon } from '../../components/KindIcon';
import type { FlowNodeState } from './FlowNode';

export interface FlowNodeDomProps {
  span: Span;
  state: FlowNodeState;
  /** x = lane center; y = top of node box. */
  x: number;
  y: number;
  /** Box dimensions (computed by FlowCanvas from lane width). */
  width: number;
  height: number;
  /** Step ordinal (1-indexed for display). */
  ordinal: number;
  /** Selected (independent of state) — adds outline. */
  selected?: boolean;
  /** Click → select span. */
  onClick?: (span: Span) => void;
}

/** Per-kind one-line summary. Truncated by CSS ellipsis at the box width. */
export function summarizeSpan(span: Span): string {
  const a = span.action;
  switch (a.kind) {
    case 'bash':
      return (a.command ?? '').split('\n')[0] || 'bash';
    case 'file_read':
    case 'file_edit':
    case 'file_write':
      return tailPath(a.filePath ?? '');
    case 'mcp_tool_call':
      return `${a.server}/${a.tool}`;
    case 'subagent_dispatch':
      return a.agentType || 'subagent';
    case 'subagent_return':
      return a.ok ? 'return ok' : 'return failed';
    case 'assistant_text':
    case 'user_message':
    case 'assistant_thinking':
      return ((a.text ?? '') as string).replace(/\s+/g, ' ').slice(0, 60);
    case 'grep':
    case 'glob':
      return a.pattern || a.kind;
    case 'web_fetch':
      return a.url || 'fetch';
    case 'web_search':
      return a.query || 'search';
    case 'skill_invoke':
      return a.skillName || 'skill';
    case 'todo_update':
      return `${a.todos?.length ?? 0} todos`;
    case 'hook_fired':
      return a.hookEvent || 'hook';
    case 'tool_other':
      return a.toolName || 'tool';
    case 'unknown':
      return a.rawType || 'unknown';
    default:
      return '';
  }
}

/** Optional 2nd line — meta info for kinds where it pays. */
export function metaLine(span: Span): string | null {
  const a = span.action;
  const dur = span.durationMs != null ? `${span.durationMs} ms` : null;
  switch (a.kind) {
    case 'file_edit':
      return [a.replaceAll ? 'replaceAll' : null, dur].filter(Boolean).join(' · ') || null;
    case 'bash': {
      const ec = a.exitCode != null ? `exit ${a.exitCode}` : null;
      return [ec, dur].filter(Boolean).join(' · ') || null;
    }
    case 'mcp_tool_call':
      return [a.ok ? 'ok' : 'err', dur].filter(Boolean).join(' · ') || null;
    default:
      return dur;
  }
}

function tailPath(p: string): string {
  if (!p) return '';
  const parts = p.split('/');
  return parts.slice(-2).join('/');
}

export const FlowNodeDom = memo(function FlowNodeDom({
  span,
  state,
  x,
  y,
  width,
  height,
  ordinal,
  selected,
  onClick,
}: FlowNodeDomProps) {
  const kind = span.action.kind;
  const meta = KIND_META[kind];
  const hex = KIND_META_HEX[kind];
  const summary = summarizeSpan(span);
  const meta2 = metaLine(span);

  // Inline custom property — CSS gradient + border read it. Belt-and-
  // suspenders fallback (per Designer risk #2): also set background-image
  // explicitly so even webview versions that don't propagate inline custom
  // properties through linear-gradient() still paint a kind-tinted box.
  const style: React.CSSProperties = {
    left: x - width / 2,
    top: y,
    width,
    height,
    // Custom property used by .flow-node css for stripe + border color.
    ['--current-kind' as never]: hex,
    backgroundImage: `linear-gradient(135deg, ${hex}38 0%, ${hex}14 100%)`,
    borderColor: `${hex}99`,
  };

  return (
    <article
      className="flow-node"
      data-testid={`flow-node-${span.id}`}
      data-kind={kind}
      data-state={state}
      data-selected={selected ? 'true' : undefined}
      style={style}
      onClick={onClick ? () => onClick(span) : undefined}
      tabIndex={0}
    >
      <span className="flow-node-stripe" aria-hidden="true" />
      <header className="flow-node-head">
        <KindIcon kind={kind} size={14} />
        <span className="flow-node-label" data-testid="flow-node-label">
          {meta.label}
        </span>
        <span className="flow-node-ordinal" data-testid="flow-node-ordinal">
          · {ordinal}
        </span>
      </header>
      <div className="flow-node-summary" data-testid="flow-node-summary" title={summary}>
        {summary}
      </div>
      {meta2 && (
        <div className="flow-node-meta" data-testid="flow-node-meta">
          {meta2}
        </div>
      )}
    </article>
  );
});
