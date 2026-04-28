/**
 * StepInspector — iter-3 right panel. Replaces CurrentStepPanel for the
 * Flow view. See docs/features/replay-node-graph/02-design.md § 2.
 */
import { useCallback } from 'react';
import type { Span, AgentAction } from '../../types/agent';
import NodeBody from '../NodeBody';
import { KIND_META, KIND_META_HEX, KindIcon } from '../../components/KindIcon';
import { KbdHint } from '../../components/KbdHint';
import { useReplayStore } from '../store';
import { summarizeSpan } from './FlowNodeDom';

interface Props {
  frames: Span[];
  currentFrame: number;
  onNavigateChild?: (childSessionId: string, label: string) => void;
}

export function StepInspector({ frames, currentFrame, onNavigateChild }: Props) {
  const span = frames[currentFrame];
  const stepFrame = useReplayStore((s) => s.stepFrame);
  const onPrev = useCallback(() => stepFrame(-1), [stepFrame]);
  const onNext = useCallback(() => stepFrame(1), [stepFrame]);

  if (!span) return <StepInspectorEmpty />;

  const meta = KIND_META[span.action.kind];
  const hex = KIND_META_HEX[span.action.kind];
  const baseMs = frames[0]?.timestamp ?? 0;
  const tSec = Math.max(0, Math.floor((span.timestamp - baseMs) / 1000));
  const offsetLabel = formatOffset(tSec);
  const prev = currentFrame > 0 ? frames[currentFrame - 1] : null;
  const next = currentFrame < frames.length - 1 ? frames[currentFrame + 1] : null;

  return (
    <aside
      className="step-inspector"
      data-testid="step-inspector"
      data-kind={span.action.kind}
      role="complementary"
      aria-label="Step inspector — narrates the current playback step"
      style={{ ['--current-kind' as never]: hex }}
    >
      <StepInspectorHeader />
      <StepIdentityCard
        span={span}
        ordinal={currentFrame + 1}
        total={frames.length}
        offsetLabel={offsetLabel}
        kindHex={hex}
        kindLabel={meta.label}
      />
      <div className="step-inspector-body" data-testid="step-inspector-body">
        <NodeBody action={span.action} onNavigateChild={onNavigateChild} />
      </div>
      <StepActionsRow action={span.action} onPrev={onPrev} onNext={onNext} />
      <StepContextRow prev={prev} next={next} />
    </aside>
  );
}

export function StepInspectorEmpty() {
  return (
    <aside
      className="step-inspector step-inspector-empty"
      data-testid="step-inspector"
      data-empty="true"
      role="complementary"
      aria-label="Step inspector — empty"
    >
      <StepInspectorHeader />
      <div className="step-inspector-empty-body" data-testid="step-inspector-empty-body">
        <p className="step-inspector-empty-lead">
          This panel narrates whatever step the playhead is on.
        </p>
        <p className="step-inspector-empty-line">
          Hit <KbdHint>Space</KbdHint> to start replay,
          or use <KbdHint>←</KbdHint> / <KbdHint>→</KbdHint> to step manually.
        </p>
        <p className="step-inspector-empty-tip">
          Tip — every step here corresponds to one node on the canvas.
        </p>
      </div>
    </aside>
  );
}

function StepInspectorHeader() {
  return (
    <header className="step-inspector-title-bar" data-testid="step-inspector-title">
      <h2 className="step-inspector-title">STEP INSPECTOR</h2>
      <span className="step-inspector-collapse-hint" aria-hidden="true">
        <KbdHint>{'⌘\\'}</KbdHint>
      </span>
    </header>
  );
}

// ─── identity card / actions / context — filled by Edit below ────────

function StepIdentityCard({
  span,
  ordinal,
  total,
  offsetLabel,
  kindHex,
  kindLabel,
}: {
  span: Span;
  ordinal: number;
  total: number;
  offsetLabel: string;
  kindHex: string;
  kindLabel: string;
}) {
  const summary = summarizeSpan(span);
  const dur = span.durationMs != null ? `${span.durationMs} ms` : null;
  const ok = summarizeOk(span.action);
  const tail = [dur, ok].filter(Boolean).join(' · ');
  return (
    <section
      className="step-identity-card"
      data-testid="step-identity-card"
      style={{ backgroundColor: `${kindHex}14`, borderLeftColor: kindHex }}
    >
      <div className="step-identity-row1">
        <KindIcon kind={span.action.kind} size={16} />
        <span className="step-identity-kind" data-testid="step-identity-kind">{kindLabel}</span>
        <span className="step-identity-ordinal" data-testid="step-identity-ordinal">
          step {ordinal.toLocaleString()} / {total.toLocaleString()}
        </span>
        <span className="step-identity-offset">{offsetLabel}</span>
      </div>
      {summary && (
        <div className="step-identity-summary" data-testid="step-identity-summary" title={summary}>
          {summary}
        </div>
      )}
      {tail && <div className="step-identity-meta">{tail}</div>}
    </section>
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
interface VerbChip {
  id: string;
  label: string;
  icon: string;
  onClick?: () => void;
  disabled?: boolean;
  tooltip?: string;
}

function StepActionsRow({
  action,
  onPrev,
  onNext,
}: {
  action: AgentAction;
  onPrev: () => void;
  onNext: () => void;
}) {
  const verbs = kindVerbs(action);
  return (
    <section className="step-actions-row" data-testid="step-actions-row">
      <div className="step-actions-label">ACTIONS</div>
      <div className="step-actions-chips">
        {verbs.length === 0 ? (
          <span className="step-actions-empty" data-testid="step-actions-none">
            (no kind-specific actions)
          </span>
        ) : (
          verbs.map((v) => (
            <button
              key={v.label}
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
          ))
        )}
        <span className="step-actions-spacer" />
        <button
          type="button"
          className="step-action-step"
          data-testid="step-action-prev"
          aria-label="Previous step"
          onClick={onPrev}
        >
          ◀
        </button>
        <button
          type="button"
          className="step-action-step"
          data-testid="step-action-next"
          aria-label="Next step"
          onClick={onNext}
        >
          ▶
        </button>
      </div>
    </section>
  );
}
function copyToClipboard(text: string) {
  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    void navigator.clipboard.writeText(text).catch(() => {});
  }
}

function safeStringify(v: unknown): string {
  try { return JSON.stringify(v, null, 2); } catch { return String(v); }
}

function kindVerbs(action: AgentAction): VerbChip[] {
  switch (action.kind) {
    case 'file_read':
    case 'file_edit':
    case 'file_write':
      return [
        { id: 'open-finder', label: 'Open in Finder', icon: '↗', onClick: () => copyToClipboard(action.filePath ?? '') },
        { id: 'copy-path', label: 'Copy path', icon: '📋', onClick: () => copyToClipboard(action.filePath ?? '') },
      ];
    case 'bash':
      return [
        { id: 'copy-cmd', label: 'Copy command', icon: '📋', onClick: () => copyToClipboard(action.command ?? '') },
        ...(action.stdout
          ? [{ id: 'copy-stdout', label: 'Copy stdout', icon: '📋', onClick: () => copyToClipboard(action.stdout ?? '') } as VerbChip]
          : []),
      ];
    case 'mcp_tool_call':
      return [
        { id: 'copy-args', label: 'Copy args', icon: '📋', onClick: () => copyToClipboard(safeStringify(action.args)) },
        { id: 'copy-result', label: 'Copy result', icon: '📋', onClick: () => copyToClipboard(safeStringify(action.result)) },
      ];
    case 'subagent_dispatch':
      return [
        {
          id: 'open-child', label: 'Open child session', icon: '↪',
          disabled: !action.childSessionId,
          tooltip: action.childSessionId ? 'Open the child session as a new replay' : 'Child session not in index',
        },
        { id: 'copy-prompt', label: 'Copy prompt', icon: '📋', onClick: () => copyToClipboard(action.prompt ?? '') },
      ];
    case 'subagent_return':
      return [{ id: 'jump-dispatch', label: 'Jump to dispatch', icon: '↑' }];
    case 'assistant_text':
    case 'assistant_thinking':
    case 'user_message':
      return [{ id: 'copy-text', label: 'Copy text', icon: '📋', onClick: () => copyToClipboard(action.text ?? '') }];
    case 'web_fetch':
      return action.url
        ? [{ id: 'open-url', label: 'Open URL', icon: '↗', onClick: () => copyToClipboard(action.url) }]
        : [];
    case 'skill_invoke':
      return [{ id: 'copy-skill', label: 'Copy skill name', icon: '📋', onClick: () => copyToClipboard(action.skillName ?? '') }];
    default:
      return [];
  }
}

function StepContextRow({ prev, next }: { prev: Span | null; next: Span | null }) {
  return (
    <section className="step-context-row" data-testid="step-context-row">
      <div className="step-context-label">CONTEXT</div>
      <div className="step-context-peeks">
        <ContextPeek dir="prev" span={prev} />
        <ContextPeek dir="next" span={next} />
      </div>
    </section>
  );
}

function ContextPeek({ dir, span }: { dir: 'prev' | 'next'; span: Span | null }) {
  if (!span) {
    return (
      <div className={`step-context-peek peek-${dir} peek-empty`} data-testid={`step-context-${dir}`}>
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

// ─── helpers ─────────────────────────────────────────────────────────

function formatOffset(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '+0:00 from start';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `+${m}:${String(s).padStart(2, '0')} from start`;
}

// (helpers below are exercised by the populated identity card / actions
// row / context row sections.)
