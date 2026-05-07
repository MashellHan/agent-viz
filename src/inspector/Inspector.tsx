/**
 * Inspector — unified right-column component for Flow / Overview.
 *
 * Replaces the iter-3 dual mount of:
 *   - <StepInspector> inside FlowView.tsx (in-canvas right panel)
 *   - <ReplayDrawerHost> inside App.tsx (.right-pane-host)
 *   - <RightPane>        inside App.tsx (Overview right-pane)
 *
 * Subscribes to `useReplayStore.selection` (single atom; survives ⌘1/⌘3).
 * Resizable / collapsible via store actions; persists per-device under
 * `agent-viz.inspector.{width,collapsed}`.
 *
 * Composition (per docs/features/flow-layout-redesign/02-design.md §3):
 *   header (44 px) → identity card → body (NodeBody) → actions → context peek
 * Reuses iter-3 `step-identity-card`, `step-actions-row`, `step-context-row`
 * styles 1:1 — only the chrome (header bar) is new.
 *
 * inspector-agent-conversation extensions:
 *   - When `selection.kind === 'agent'`, renders a dedicated
 *     <InspectorAgentHeader> (MAIN/SUB badge + agent label + N turns chip)
 *     in place of the generic chrome and routes the body to
 *     <AgentConversationBody chromeless /> in BOTH Flow and Replay modes.
 *   - Resize handle: 8 px hit zone, role=separator with aria-valuemin/max/now,
 *     keyboard ←/→ ±16 px, Shift+←/→ ±64 px, Home/End to min/max, dblclick
 *     resets to default.
 */
import { useCallback, useMemo, useRef } from 'react';
import { MousePointer2, ChevronRight, ChevronLeft, Link2 } from 'lucide-react';
import type { CenterMode } from '../replay/ModeTabs';
import {
  useReplayStore,
  type Selection,
  INSPECTOR_WIDTH_LIMITS,
} from '../replay/store';
import { KIND_META, KIND_META_HEX, KindIcon } from '../components/KindIcon';
import { KbdHint } from '../components/KbdHint';
import NodeBody, { fmtAbsTime, fmtRel } from '../replay/NodeBody';
import { summarizeSpan } from '../replay/flow/FlowNodeDom';
import type { Span, AgentAction } from '../types/agent';
import { kindVerbs } from './kindVerbs';
import { resolveSubtitle } from './subtitle';
import { formatBreadcrumb, BREADCRUMB_SEPARATOR } from './breadcrumb';
import { AgentConversationBody } from './AgentConversationBody';
import './inspector.css';

const RESIZE_STEP_PX = 16;
const RESIZE_LARGE_STEP_PX = 64;

interface InspectorProps {
  mode: CenterMode;
  onNavigateChild?: (childSessionId: string, label: string) => void;
  /** Per-session cwd lookup. Threaded through to AgentConversationBody so
   *  the row-preview formatter can render workspace-relative paths
   *  (Q-DEV-CWD-PROP). Optional — formatter falls back to absolute paths
   *  when unset. */
  sessionCwdById?: Map<string, string>;
}

export function Inspector({ mode, onNavigateChild, sessionCwdById }: InspectorProps) {
  const selection = useReplayStore((s) => s.selection);
  const collapsed = useReplayStore((s) => s.inspectorCollapsed);
  const width = useReplayStore((s) => s.inspectorWidth);
  const toggleInspector = useReplayStore((s) => s.toggleInspector);
  const setInspectorWidth = useReplayStore((s) => s.setInspectorWidth);
  const breadcrumb = useReplayStore((s) => s.breadcrumb);
  const autoFollow = useReplayStore((s) => s.autoFollow);
  const currentFrame = useReplayStore((s) => s.currentFrame);
  const stepFrame = useReplayStore((s) => s.stepFrame);

  // The active session's frames (resolves selection.spanId → Span).
  const activeSessionId = useReplayStore((s) => s.activeSessionId);
  const frames = useReplayStore((s) => {
    const sid = activeSessionId;
    if (!sid) return EMPTY_FRAMES;
    return s.sessions.get(sid)?.frames ?? EMPTY_FRAMES;
  });

  // Resolve the selected span: prefer explicit span selection. Fall back to
  // currentFrame (auto-follow) ONLY when no explicit selection of any kind
  // is active — D1: agent selection must NOT fall through to currentFrame,
  // otherwise the play tick would yank the inspector back to span detail.
  const span: Span | null = useMemo(() => {
    if (selection?.kind === 'span') {
      return frames.find((f) => f.id === selection.spanId) ?? null;
    }
    if (selection?.kind === 'agent') return null;
    if (mode === 'replay' && autoFollow && frames.length > 0) {
      return frames[Math.min(currentFrame, frames.length - 1)] ?? null;
    }
    return null;
  }, [selection, frames, mode, autoFollow, currentFrame]);

  // Drag-resize handle.
  const dragRef = useRef<{ startX: number; startW: number } | null>(null);
  const onResizeMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      dragRef.current = { startX: e.clientX, startW: width };
      const onMove = (m: MouseEvent) => {
        if (!dragRef.current) return;
        // Inspector is anchored to the right; widen on leftward drag.
        const delta = dragRef.current.startX - m.clientX;
        setInspectorWidth(dragRef.current.startW + delta);
      };
      const onUp = () => {
        dragRef.current = null;
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    },
    [width, setInspectorWidth],
  );

  const onResizeKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      const step = e.shiftKey ? RESIZE_LARGE_STEP_PX : RESIZE_STEP_PX;
      switch (e.key) {
        case 'ArrowLeft':
          e.preventDefault();
          setInspectorWidth(width + step);
          break;
        case 'ArrowRight':
          e.preventDefault();
          setInspectorWidth(width - step);
          break;
        case 'Home':
          e.preventDefault();
          setInspectorWidth(INSPECTOR_WIDTH_LIMITS.min);
          break;
        case 'End':
          e.preventDefault();
          setInspectorWidth(INSPECTOR_WIDTH_LIMITS.max);
          break;
      }
    },
    [width, setInspectorWidth],
  );

  const onResizeDblClick = useCallback(() => {
    setInspectorWidth(INSPECTOR_WIDTH_LIMITS.default);
  }, [setInspectorWidth]);

  // Persist selection when it changes (handled inside setSelection in store).
  // No-op effect kept for future telemetry hooks.

  if (collapsed) {
    return (
      <InspectorRail
        kind={span?.action.kind ?? null}
        ordinal={span ? frames.findIndex((f) => f.id === span.id) + 1 : null}
        onExpand={toggleInspector}
      />
    );
  }

  // Compute header subtitle.
  const span_ordinal = span ? frames.findIndex((f) => f.id === span.id) + 1 : undefined;
  const subtitle = resolveSubtitle({
    mode,
    selection,
    currentOrdinal: span_ordinal,
    total: frames.length || undefined,
    kindLabel: span ? KIND_META[span.action.kind].label : undefined,
    autoFollow,
    sessionLabel: breadcrumb[breadcrumb.length - 1]?.label,
    agentLabel: selection?.kind === 'agent' ? selection.agentId : undefined,
  });

  // Breadcrumb chain — derived from cross-session breadcrumb (top-strip).
  const crumbLabels = breadcrumb.map((c) => c.label);
  const crumbFmt = formatBreadcrumb(crumbLabels);

  const isAgentSelection = selection?.kind === 'agent';

  return (
    <aside
      className="inspector"
      data-testid="inspector"
      data-mode={mode}
      role="complementary"
      aria-label="Inspector"
      style={{ width }}
    >
      <div
        className="inspector-resize"
        data-testid="inspector-resize"
        role="separator"
        aria-orientation="vertical"
        aria-valuemin={INSPECTOR_WIDTH_LIMITS.min}
        aria-valuemax={INSPECTOR_WIDTH_LIMITS.max}
        aria-valuenow={width}
        aria-label="Resize inspector"
        tabIndex={0}
        onMouseDown={onResizeMouseDown}
        onKeyDown={onResizeKeyDown}
        onDoubleClick={onResizeDblClick}
      >
        <div className="inspector-resize-stripe" aria-hidden="true" />
      </div>
      {isAgentSelection ? (
        <InspectorAgentHeader
          selection={selection!}
          onCollapse={toggleInspector}
          parentSessionLabel={breadcrumb[breadcrumb.length - 1]?.label}
        />
      ) : (
        <header className="inspector-header" data-testid="inspector-header">
          <div className="inspector-header-row1">
            <h2 className="inspector-title" data-testid="inspector-title">Inspector</h2>
            {crumbFmt.visible.length > 0 && (
              <nav
                className="inspector-breadcrumb"
                data-testid="inspector-breadcrumb"
                aria-label="Breadcrumb"
                title={crumbFmt.fullChain}
              >
                {crumbFmt.visible.map((label, i) => (
                  <span key={i} className="inspector-crumb">
                    {i > 0 && <span className="inspector-crumb-sep" aria-hidden="true">{BREADCRUMB_SEPARATOR}</span>}
                    <span className="inspector-crumb-label">{label}</span>
                  </span>
                ))}
              </nav>
            )}
            <button
              type="button"
              className="inspector-collapse-btn"
              data-testid="inspector-collapse"
              onClick={toggleInspector}
              title="Collapse inspector (⌘B)"
              aria-label="Collapse inspector"
            >
              <ChevronRight size={16} />
            </button>
          </div>
          <div className="inspector-subtitle t-meta" data-testid="inspector-subtitle">
            {subtitle}
          </div>
        </header>
      )}

      {span ? (
        <InspectorBody
          mode={mode}
          span={span}
          frames={frames}
          ordinal={span_ordinal ?? 1}
          onPrev={() => stepFrame(-1)}
          onNext={() => stepFrame(1)}
          onNavigateChild={onNavigateChild}
        />
      ) : selection?.kind === 'agent' ? (
        <div className="inspector-body inspector-body-convo" data-testid="inspector-body">
          <AgentConversationBody
            sessionId={selection.sessionId}
            agentId={selection.agentId}
            chromeless
            sessionCwd={sessionCwdById?.get(selection.sessionId)}
          />
        </div>
      ) : (
        <InspectorEmpty />
      )}
    </aside>
  );
}

const EMPTY_FRAMES: Span[] = [];

/**
 * Dedicated header for `selection.kind === 'agent'`. Replaces the generic
 * "Inspector" chrome with the MAIN/SUB identity badge + agent label +
 * turn-count chip. Row 2 carries the parent session breadcrumb tail and
 * a (hidden-for-now) deep-link copy button. Per D4: no agentviz:// scheme
 * exists yet, so the copy button is suppressed in iter-1.
 */
function InspectorAgentHeader({
  selection,
  onCollapse,
  parentSessionLabel,
}: {
  selection: Extract<Selection, { kind: 'agent' }>;
  onCollapse: () => void;
  parentSessionLabel?: string;
}) {
  const isMain = selection.agentId === 'main';
  // Resolve the agent label and turn count by reading frames from the
  // active session's cache. This avoids a duplicate IPC fetch — the
  // body is the source of truth, but the header gets a quick first paint
  // from whatever spans the store already has.
  const sessionFrames = useReplayStore((s) => {
    return s.sessions.get(selection.sessionId)?.frames ?? EMPTY_FRAMES;
  });
  const { label, count } = useMemo(() => {
    if (isMain) {
      const own = sessionFrames.filter((sp) => !sp.isSidechain);
      return { label: 'Main session', count: own.length };
    }
    const dispatch = sessionFrames.find((sp) => sp.id === selection.agentId);
    let agentType = '';
    let childId: string | undefined;
    if (dispatch && dispatch.action.kind === 'subagent_dispatch') {
      agentType = dispatch.action.agentType ?? '';
      childId = dispatch.action.childSessionId;
    }
    // Header counts what the body would render: dispatch + child-session
    // spans (when available in the parent's frame cache; for sub-agents
    // whose child session lives in a separate cache, this defaults to 1
    // — the dispatch itself — and the body's lazy fetch fills in detail).
    const child = childId
      ? sessionFrames.filter((sp) => sp.sessionId === childId)
      : [];
    const total = (dispatch ? 1 : 0) + child.length;
    return {
      label: agentType ? `subagent · ${agentType}` : 'subagent',
      count: total,
    };
  }, [sessionFrames, selection.agentId, isMain]);

  return (
    <header
      className="inspector-agent-header"
      data-testid="inspector-agent-header"
      data-agent-kind={isMain ? 'main' : 'sub'}
    >
      <div className="inspector-agent-header-row1">
        <span
          className={`inspector-agent-badge inspector-agent-badge-${isMain ? 'main' : 'sub'}`}
          data-testid="inspector-agent-badge"
          aria-label={isMain ? 'Main agent' : 'Sub-agent'}
        >
          {isMain ? 'MAIN AGENT' : 'SUB AGENT'}
        </span>
        <span
          className="inspector-agent-label"
          data-testid="inspector-agent-label"
          title={label}
        >
          {label}
        </span>
        <span
          className="inspector-agent-count t-meta"
          data-testid="inspector-agent-count"
        >
          {count} {count === 1 ? 'turn' : 'turns'}
        </span>
        <button
          type="button"
          className="inspector-collapse-btn"
          data-testid="inspector-collapse"
          onClick={onCollapse}
          title="Collapse inspector (⌘B)"
          aria-label="Collapse inspector"
        >
          <ChevronRight size={16} />
        </button>
      </div>
      <div className="inspector-agent-header-row2">
        <span
          className="inspector-agent-crumb t-meta"
          data-testid="inspector-agent-crumb"
          title={parentSessionLabel ?? ''}
        >
          {parentSessionLabel ?? ''}
        </span>
        {/* D4: agentviz:// scheme not yet defined — copy-link hidden iter-1. */}
        {false && (
          <button
            type="button"
            className="inspector-agent-copy-link"
            aria-label="Copy deep link to this agent"
            title="Copy deep link to this agent"
          >
            <Link2 size={14} />
          </button>
        )}
      </div>
    </header>
  );
}

function InspectorEmpty() {
  return (
    <div className="inspector-empty" data-testid="inspector-empty">
      <MousePointer2 size={32} aria-hidden="true" className="inspector-empty-glyph" />
      <p className="inspector-empty-lead t-body">
        Click any node, lane, or agent card to see details.
      </p>
      <p className="inspector-empty-line t-meta">
        Or hit <KbdHint>Space</KbdHint> to play.
      </p>
    </div>
  );
}

function InspectorBody({
  mode,
  span,
  frames,
  ordinal,
  onPrev,
  onNext,
  onNavigateChild,
}: {
  mode: CenterMode;
  span: Span;
  frames: Span[];
  ordinal: number;
  onPrev: () => void;
  onNext: () => void;
  onNavigateChild?: (childSessionId: string, label: string) => void;
}) {
  const meta = KIND_META[span.action.kind];
  const hex = KIND_META_HEX[span.action.kind];
  const baseMs = frames[0]?.timestamp ?? 0;
  const tSec = Math.max(0, Math.floor((span.timestamp - baseMs) / 1000));
  const offsetLabel = formatOffset(tSec);
  const summary = summarizeSpan(span);
  const dur = span.durationMs != null ? `${span.durationMs} ms` : null;
  const ok = summarizeOk(span.action);
  const tail = [dur, ok].filter(Boolean).join(' · ');
  const idx = frames.findIndex((f) => f.id === span.id);
  const prev = idx > 0 ? frames[idx - 1] : null;
  const next = idx >= 0 && idx < frames.length - 1 ? frames[idx + 1] : null;
  const verbs = kindVerbs(span.action);

  return (
    <>
      <section
        className="step-identity-card"
        data-testid="step-identity-card"
        style={{ backgroundColor: `${hex}14`, borderLeftColor: hex }}
      >
        <div className="step-identity-row1">
          <KindIcon kind={span.action.kind} size={16} />
          <span className="step-identity-kind" data-testid="step-identity-kind">
            {meta.label}
          </span>
          <span className="step-identity-ordinal" data-testid="step-identity-ordinal">
            step {ordinal.toLocaleString()} / {frames.length.toLocaleString()}
          </span>
          <span className="step-identity-offset">{offsetLabel}</span>
        </div>
        {summary && (
          <div
            className="step-identity-summary"
            data-testid="step-identity-summary"
            title={summary}
          >
            {summary}
          </div>
        )}
        <div className="step-identity-meta">
          {fmtAbsTime(span.timestamp)} · {fmtRel(span.timestamp, baseMs)}
          {tail && <> · {tail}</>}
        </div>
      </section>
      <div className="inspector-body" data-testid="inspector-body" aria-live="polite">
        <NodeBody action={span.action} onNavigateChild={onNavigateChild} />
      </div>
      <section className="step-actions-row" data-testid="step-actions-row">
        <div className="step-actions-label">ACTIONS</div>
        <div className="step-actions-chips">
          {verbs.map((v) => (
            <button
              key={v.id}
              type="button"
              className="step-action-chip"
              data-testid={`step-action-${v.id}`}
              onClick={v.onClick}
              disabled={v.disabled}
              title={v.tooltip ?? v.label}
            >
              <span className="step-action-icon" aria-hidden="true">{v.icon}</span>
              <span className="step-action-label">{v.label}</span>
            </button>
          ))}
          <span className="step-actions-spacer" />
          {mode === 'replay' && (
            <>
              <button
                type="button"
                className="step-action-step"
                data-testid="step-action-prev"
                aria-label="Previous step"
                onClick={onPrev}
                disabled={!prev}
              >
                ◀
              </button>
              <button
                type="button"
                className="step-action-step"
                data-testid="step-action-next"
                aria-label="Next step"
                onClick={onNext}
                disabled={!next}
              >
                ▶
              </button>
            </>
          )}
        </div>
      </section>
      {mode === 'replay' && (
        <section className="step-context-row" data-testid="step-context-row">
          <div className="step-context-label">CONTEXT</div>
          <div className="step-context-peeks">
            <ContextPeek dir="prev" span={prev} />
            <ContextPeek dir="next" span={next} />
          </div>
        </section>
      )}
    </>
  );
}

function ContextPeek({ dir, span }: { dir: 'prev' | 'next'; span: Span | null }) {
  if (!span) {
    return (
      <div
        className={`step-context-peek peek-${dir} peek-empty`}
        data-testid={`step-context-${dir}`}
      >
        <span className="peek-arrow">{dir === 'prev' ? '◀' : '▶'}</span>
        <span className="peek-empty-label">{dir === 'prev' ? 'no prev step' : 'no next step'}</span>
      </div>
    );
  }
  const meta = KIND_META[span.action.kind];
  const hex = KIND_META_HEX[span.action.kind];
  const summary = summarizeSpan(span).slice(0, 40);
  return (
    <div className={`step-context-peek peek-${dir}`} data-testid={`step-context-${dir}`}>
      <span className="peek-arrow">{dir === 'prev' ? '◀' : '▶'}</span>
      <span className="peek-kind" style={{ color: hex }}>{meta.label}</span>
      <span className="peek-summary" title={summary}>{summary}</span>
    </div>
  );
}

function InspectorRail({
  kind,
  ordinal,
  onExpand,
}: {
  kind: import('../types/agent').AgentActionKind | null;
  ordinal: number | null;
  onExpand: () => void;
}) {
  return (
    <aside
      className="inspector-rail"
      data-testid="inspector-rail"
      role="complementary"
      aria-label="Inspector (collapsed)"
      onClick={onExpand}
    >
      <button
        type="button"
        className="inspector-rail-expand"
        data-testid="inspector-rail-expand"
        onClick={(e) => {
          e.stopPropagation();
          onExpand();
        }}
        title="Expand inspector (⌘B)"
        aria-label="Expand inspector"
      >
        <ChevronLeft size={16} />
      </button>
      {kind && <div className="inspector-rail-icon"><KindIcon kind={kind} size={16} /></div>}
      {ordinal != null && <div className="inspector-rail-ordinal t-micro">{ordinal}</div>}
      <div className="inspector-rail-spacer" />
      <div className="inspector-rail-kbd t-micro" aria-hidden="true">⌘B</div>
    </aside>
  );
}

function summarizeOk(action: AgentAction): string | null {
  switch (action.kind) {
    case 'bash':
      return action.exitCode === 0 ? 'ok' : action.exitCode != null ? `exit ${action.exitCode}` : null;
    case 'mcp_tool_call':
    case 'web_fetch':
    case 'tool_other':
    case 'subagent_return':
      return action.ok ? 'ok' : 'failed';
    default:
      return null;
  }
}

function formatOffset(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '+0:00';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `+${m}:${String(s).padStart(2, '0')}`;
}

// Re-export Selection type for consumers that import the inspector module.
export type { Selection };
