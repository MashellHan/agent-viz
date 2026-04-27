/** TimelineView — virtualized vertical waterfall.
 * Composition: row anatomy [bracket gutter | offset | icon | KIND | summary | duration].
 * Future-row dimming via single CSS class on the canvas root (NOT per-row inline).
 */
import { useEffect, useMemo, useRef } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useActiveFrames, useReplayStore } from './store';
import { computeBracketInfo, MAX_RENDERED_DEPTH } from './bracket';
import { KIND_META, KindIcon } from '../components/KindIcon';
import type { AgentAction } from '../types/agent';

const ROW_HEIGHT_FOR: Record<string, number> = {
  compact: 32,
  default: 48,
  roomy: 72,
};

function fmtOffset(ms: number, baseMs: number): string {
  const d = Math.max(0, Math.floor((ms - baseMs) / 1000));
  const m = Math.floor(d / 60);
  const s = d % 60;
  return `+${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function summarizeAction(a: AgentAction): string {
  switch (a.kind) {
    case 'user_message':
      return (a.isMeta ? '[meta] ' : '') + (a.text ?? '').slice(0, 80);
    case 'assistant_text':
      return (a.text ?? '').slice(0, 80);
    case 'assistant_thinking':
      return `Thinking… (${a.text.length} chars)`;
    case 'file_read':
      return a.filePath;
    case 'file_edit':
      return `${a.filePath}${a.replaceAll ? ' (replace-all)' : ''}`;
    case 'file_write':
      return `${a.filePath}${a.bytesWritten != null ? ` (${a.bytesWritten} B)` : ''}`;
    case 'bash':
      return a.command.slice(0, 100);
    case 'grep':
      return `"${a.pattern}"${a.path ? `  in ${a.path}` : ''}`;
    case 'glob':
      return a.pattern;
    case 'todo_update':
      return `${a.todos.length} todos`;
    case 'web_fetch':
      return a.url;
    case 'web_search':
      return `"${a.query}"`;
    case 'mcp_tool_call':
      return `${a.server} · ${a.tool}  ${a.ok ? '✔' : '✘'}`;
    case 'skill_invoke':
      return a.skillName;
    case 'subagent_dispatch':
      return `${a.agentType}   ↳ ${(a.prompt ?? '').slice(0, 80)}`;
    case 'subagent_return':
      return `${a.ok ? '✔' : '✘'} ${a.resultPreview ?? ''}`;
    case 'hook_fired':
      return a.hookEvent;
    case 'tool_other':
      return `${a.toolName} ${a.ok ? '✔' : '✘'}`;
    case 'unknown':
      return a.reason;
  }
}

export function TimelineView() {
  const frames = useActiveFrames();
  const currentFrame = useReplayStore((s) => s.currentFrame);
  const selectedSpanId = useReplayStore((s) => s.selectedSpanId);
  const setSelected = useReplayStore((s) => s.setSelected);
  const density = useReplayStore((s) => s.density);
  const isPlaying = useReplayStore((s) => s.isPlaying);

  const rowH = ROW_HEIGHT_FOR[density];
  const parentRef = useRef<HTMLDivElement>(null);

  const bracketInfo = useMemo(() => computeBracketInfo(frames), [frames]);
  const baseMs = frames[0]?.timestamp ?? 0;
  const maxDuration = useMemo(() => {
    let m = 0;
    for (const f of frames) m = Math.max(m, f.durationMs ?? 0);
    return m || 1;
  }, [frames]);

  const v = useVirtualizer({
    count: frames.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => rowH,
    overscan: 16,
  });

  // Auto-scroll to playhead while playing.
  useEffect(() => {
    if (!isPlaying) return;
    const el = parentRef.current;
    if (!el) return;
    const target = currentFrame * rowH;
    const top = el.scrollTop;
    const view = el.clientHeight;
    // keep playhead in upper third
    const desired = Math.max(0, target - view / 3);
    if (Math.abs(top - desired) > rowH * 2) {
      el.scrollTop = desired;
    }
  }, [currentFrame, rowH, isPlaying]);

  return (
    <div
      ref={parentRef}
      className="timeline-canvas"
      data-testid="timeline-view"
      data-future-dim="true"
      role="list"
    >
      <div style={{ height: v.getTotalSize(), position: 'relative' }}>
        {v.getVirtualItems().map((it) => {
          const sp = frames[it.index];
          const info = bracketInfo[it.index];
          const isPlayhead = it.index === currentFrame;
          const isFuture = it.index > currentFrame;
          const isSelected = sp.id === selectedSpanId;
          const meta = KIND_META[sp.action.kind];
          const dur = sp.durationMs ?? 0;
          const durPct = Math.min(1, dur / maxDuration);
          const isErr =
            sp.action.kind === 'bash' &&
            sp.action.exitCode != null &&
            sp.action.exitCode !== 0;
          const isWarn = dur > 10_000;
          return (
            <div
              key={sp.id}
              data-testid="timeline-row"
              data-kind={sp.action.kind}
              data-playhead={isPlayhead}
              data-future={isFuture}
              data-selected={isSelected}
              data-frame={it.index}
              className="timeline-row"
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: rowH,
                transform: `translateY(${it.start}px)`,
              }}
              role="listitem"
              aria-current={isPlayhead ? 'true' : undefined}
              aria-label={`Frame ${it.index + 1}, ${meta.label}`}
              onClick={() => setSelected(sp.id)}
            >
              <div className="tr-bracket-gutter">
                {Array.from({ length: Math.min(MAX_RENDERED_DEPTH, info.depth) }, (_, d) => {
                  const isLast = d === info.depth - 1 || d === MAX_RENDERED_DEPTH - 1;
                  const op = 0.7 - d * 0.15;
                  return (
                    <span
                      key={d}
                      className="tr-bracket-rail"
                      data-active="true"
                      style={{ borderLeftColor: `rgba(255, 159, 10, ${Math.max(0.15, op)})` }}
                    >
                      {isLast && info.glyph && (
                        <span className="glyph" style={{ opacity: Math.max(0.3, op) }}>
                          {info.glyph === 'start' ? '╭' : info.glyph === 'end' ? '╰' : '│'}
                        </span>
                      )}
                    </span>
                  );
                })}
              </div>
              <span className="tr-offset">{fmtOffset(sp.timestamp, baseMs)}</span>
              <span className="tr-icon">
                <KindIcon kind={sp.action.kind} />
              </span>
              <span className="tr-kind" style={{ color: meta.color }}>
                {meta.label}
              </span>
              {info.capped && (
                <span className="tr-deeper-chip">↳ +{info.rawDepth - MAX_RENDERED_DEPTH}</span>
              )}
              <span className="tr-summary">{summarizeAction(sp.action)}</span>
              {density !== 'compact' && (
                <span className="tr-duration" aria-hidden="true">
                  <span
                    className="fill"
                    data-error={isErr}
                    data-warn={isWarn && !isErr}
                    style={{ transform: `scaleX(${durPct})` }}
                  />
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

