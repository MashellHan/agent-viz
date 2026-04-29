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
 */
import { useCallback, useMemo, useRef } from 'react';
import { MousePointer2, ChevronRight, ChevronLeft } from 'lucide-react';
import type { CenterMode } from '../replay/ModeTabs';
import {
  useReplayStore,
  type Selection,
} from '../replay/store';
import { KIND_META, KIND_META_HEX, KindIcon } from '../components/KindIcon';
import { KbdHint } from '../components/KbdHint';
import NodeBody, { fmtAbsTime, fmtRel } from '../replay/NodeBody';
import { summarizeSpan } from '../replay/flow/FlowNodeDom';
import type { Span, AgentAction } from '../types/agent';
import { kindVerbs } from './kindVerbs';
import { resolveSubtitle } from './subtitle';
import { formatBreadcrumb, BREADCRUMB_SEPARATOR } from './breadcrumb';
import { liveBodyFor } from './liveBodies';
import './inspector.css';

interface InspectorProps {
  mode: CenterMode;
  onNavigateChild?: (childSessionId: string, label: string) => void;
}

export function Inspector({ mode, onNavigateChild }: InspectorProps) {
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

  // Resolve the selected span: prefer explicit selection, fall back to
  // currentFrame (auto-follow) when in Flow mode and nothing was clicked.
  const span: Span | null = useMemo(() => {
    if (selection?.kind === 'span') {
      return frames.find((f) => f.id === selection.spanId) ?? null;
    }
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
        onMouseDown={onResizeMouseDown}
      />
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
        <div className="inspector-body" data-testid="inspector-body" aria-live="polite">
          {liveBodyFor(selection.agentId)}
        </div>
      ) : (
        <InspectorEmpty />
      )}
    </aside>
  );
}

const EMPTY_FRAMES: Span[] = [];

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
