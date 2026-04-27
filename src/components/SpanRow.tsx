/**
 * SpanRow — variant-aware row primitive. The heart of session-foundation.
 * One component, switch on `kind`, renders the per-variant treatment from
 * docs/features/session-foundation/02-design.md § the 16-variant rendering
 * table.
 *
 * Layout (per design):
 *   [icon]  [HH:MM:SS]  [KIND]   [primary one-line summary]   [meta]
 *           [optional secondary line: args / output / error]
 */

import { useState } from 'react';
import type { AgentAction, Span } from '../types/agent';
import { KIND_META, KindIcon } from './KindIcon';

function fmtTime(ms: number): string {
  if (!ms) return '--:--:--';
  const d = new Date(ms);
  return d.toTimeString().slice(0, 8);
}

function midEllipsize(s: string | null | undefined, max = 60): string {
  // Defensive: parser may emit `filePath: undefined` for malformed entries
  // (observed iter-2 in the wild). Render `(unknown)` instead of crashing
  // the entire React tree — a single bad span must not blank the app.
  if (s == null) return '(unknown)';
  if (s.length <= max) return s;
  const half = Math.floor((max - 1) / 2);
  return s.slice(0, half) + '…' + s.slice(s.length - half);
}

function truncate(s: string | null | undefined, max = 120): string {
  if (s == null) return '';
  if (s.length <= max) return s;
  return s.slice(0, max - 1).trimEnd() + '…';
}

/** One-line summary, per the design table. */
function summarize(a: AgentAction): string {
  switch (a.kind) {
    case 'user_message':
      return (a.isMeta ? '[meta] ' : '') + truncate((a.text ?? '').replace(/\s+/g, ' '));
    case 'assistant_text':
      return truncate((a.text ?? '').replace(/\s+/g, ' '));
    case 'assistant_thinking':
      return `Thinking… (${a.text.length.toLocaleString()} chars)`;
    case 'file_read': {
      const range = a.offset != null && a.limit != null ? `  ${a.offset}–${a.offset + a.limit}` : '';
      return `${midEllipsize(a.filePath)}${range}`;
    }
    case 'file_edit':
      return midEllipsize(a.filePath) + (a.replaceAll ? '  (replace-all)' : '');
    case 'file_write':
      return midEllipsize(a.filePath) + (a.bytesWritten != null ? `  (${a.bytesWritten} B)` : '');
    case 'bash':
      return truncate(a.command);
    case 'grep':
      return `"${a.pattern}"${a.path ? `  in ${a.path}` : ''}${a.matchCount != null ? `  ·  ${a.matchCount} matches` : ''}`;
    case 'glob':
      return `${a.pattern}${a.matchCount != null ? `  ·  ${a.matchCount} matches` : ''}`;
    case 'todo_update': {
      const c = a.todos.filter((t) => t.status === 'completed').length;
      const i = a.todos.filter((t) => t.status === 'in_progress').length;
      const p = a.todos.filter((t) => t.status === 'pending').length;
      return `${a.todos.length} items (${c} ✔ · ${i} → · ${p} ○)`;
    }
    case 'web_fetch':
      return midEllipsize(a.url, 80) + (a.ok ? '  ✔' : '  ✘');
    case 'web_search':
      return `"${a.query}"${a.resultCount != null ? `  ·  ${a.resultCount} results` : ''}`;
    case 'mcp_tool_call':
      return `${a.server} · ${a.tool}  ${a.ok ? '✔' : '✘'}`;
    case 'skill_invoke':
      return a.skillName || '(no skill name)';
    case 'subagent_dispatch':
      return `${a.agentType}   ↳ ${truncate(a.prompt.replace(/\s+/g, ' '), 80)}`;
    case 'subagent_return':
      return `${a.ok ? '✔' : '✘'} ${truncate(a.resultPreview ?? '', 80)}`;
    case 'hook_fired':
      return a.hookEvent;
    case 'tool_other':
      return `${a.toolName} ${a.ok ? '✔' : '✘'}`;
    case 'unknown':
      return a.reason;
  }
}

function ExpandedBody({ action }: { action: AgentAction }) {
  switch (action.kind) {
    case 'user_message':
    case 'assistant_text':
      return <pre className="span-expanded-prose">{action.text}</pre>;
    case 'assistant_thinking':
      return <pre className="span-expanded-prose dim">{action.text}</pre>;
    case 'bash': {
      const stdout = action.stdout ?? '';
      const stderr = action.stderr ?? '';
      return (
        <div className="span-expanded-mono">
          <div className="span-cmd">$ {action.command}</div>
          {stdout && <pre className="span-stdout">{stdout}</pre>}
          {stderr && <pre className="span-stderr">{stderr}</pre>}
        </div>
      );
    }
    case 'file_edit':
      return (
        <div className="span-expanded-mono">
          {action.oldString && <pre className="span-diff-old">- {action.oldString}</pre>}
          {action.newString && <pre className="span-diff-new">+ {action.newString}</pre>}
        </div>
      );
    case 'todo_update':
      return (
        <ul className="span-todos">
          {action.todos.map((t, i) => (
            <li key={i} className={`todo-${t.status}`}>
              <span className="todo-mark">
                {t.status === 'completed' ? '✔' : t.status === 'in_progress' ? '→' : '○'}
              </span>
              <span>{t.status === 'in_progress' && t.activeForm ? t.activeForm : t.content}</span>
            </li>
          ))}
        </ul>
      );
    case 'mcp_tool_call':
      return (
        <div className="span-expanded-mono">
          <div className="span-json-label">args</div>
          <pre className="span-json">{JSON.stringify(action.args, null, 2)}</pre>
          {action.result != null && (
            <>
              <div className="span-json-label">result</div>
              <pre className="span-json">{JSON.stringify(action.result, null, 2)}</pre>
            </>
          )}
        </div>
      );
    case 'skill_invoke':
      return <pre className="span-json">{JSON.stringify(action.args, null, 2)}</pre>;
    case 'subagent_dispatch':
      return <pre className="span-expanded-prose">{action.prompt}</pre>;
    case 'subagent_return':
      return <pre className="span-expanded-prose">{action.resultPreview ?? ''}</pre>;
    case 'hook_fired':
      return <pre className="span-json">{JSON.stringify(action.payload, null, 2)}</pre>;
    case 'tool_other':
      return (
        <div className="span-expanded-mono">
          <div className="span-json-label">input</div>
          <pre className="span-json">{JSON.stringify(action.input, null, 2)}</pre>
          {action.output != null && (
            <>
              <div className="span-json-label">output</div>
              <pre className="span-json">{JSON.stringify(action.output, null, 2)}</pre>
            </>
          )}
        </div>
      );
    case 'unknown':
      return (
        <div className="span-expanded-mono">
          <div className="span-json-label">raw type: {action.rawType}</div>
        </div>
      );
    default:
      return null;
  }
}

export function SpanRow({ span }: { span: Span }) {
  const [expanded, setExpanded] = useState(false);
  const meta = KIND_META[span.action.kind];
  return (
    <div
      className={`span-row ${expanded ? 'expanded' : ''} ${span.isSidechain ? 'sidechain' : ''}`}
      onClick={() => setExpanded((e) => !e)}
      role="option"
      aria-selected={expanded}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          setExpanded((x) => !x);
        }
      }}
      data-kind={span.action.kind}
    >
      <div className="span-icon">
        <KindIcon kind={span.action.kind} />
      </div>
      <div className="span-time t-mono-sm">{fmtTime(span.timestamp)}</div>
      <div className="span-kind t-micro" style={{ color: meta.color }}>
        {meta.label}
      </div>
      <div className="span-summary t-body">{summarize(span.action)}</div>
      <div className="span-meta t-meta">
        {span.durationMs != null && <span>{span.durationMs}ms</span>}
      </div>
      {expanded && (
        <div className="span-body">
          <ExpandedBody action={span.action} />
        </div>
      )}
    </div>
  );
}
