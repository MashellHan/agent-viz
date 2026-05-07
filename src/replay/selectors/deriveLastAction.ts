/**
 * deriveLastAction — picks the most recent "visible" span on the main
 * agent's timeline and emits the breadcrumb model rendered by
 * MainAgentStrip:
 *
 *   LAST  [icon] <kindLabel> → <summary> · <relTime>
 *
 * "Visible" excludes:
 *   - assistant_thinking (private reasoning, not user-perceivable)
 *   - unknown / tool_other (no canonical kind label)
 *   - meta user_messages (system noise like cwd dumps)
 *   - sidechain spans (those belong to sub-agents, not the parent)
 *
 * Per-kind summary rules mirror 02-design § Q-DESIGN-3:
 *   - bash → first 60 chars of argv (whitespace normalised, leading $ stripped)
 *   - file_edit / file_write / file_read → workspace-relative path,
 *     left-ellipsised to 48 chars
 *   - grep / glob → pattern (left-ellipsised to 48)
 *   - subagent_dispatch → agentType (or `subagent` fallback)
 *   - mcp_tool_call → "<server>.<tool>"
 *   - skill_invoke → skillName
 *   - web_fetch / web_search → host + first path segment, ellipsised
 *   - assistant_text / user_message → first 60 chars, single line
 *   - subagent_return → "ok" or "failed"
 *   - hook_fired → hookEvent
 *   - todo_update → "<n> items"
 */
import type { AgentAction, AgentActionKind, Span } from '../../types/agent';
import { KIND_META } from '../../components/KindIcon';

export interface LastAction {
  kind: AgentActionKind;
  /** Human kind label (uppercase per KIND_META.label, e.g. BASH, EDIT). */
  kindLabel: string;
  /** Per-kind summary; may be empty for kinds that have no useful summary. */
  summary: string;
  /** Span timestamp for relTime rendering by the consumer. */
  timestamp: number;
  /** Raw span id, useful for deep-link / Tooltip enrichment. */
  spanId: string;
}

const SUMMARY_MAX = 60;
const PATH_MAX = 48;

const HIDDEN_KINDS: ReadonlySet<AgentActionKind> = new Set([
  'assistant_thinking',
  'unknown',
  'tool_other',
]);

function isVisible(sp: Span): boolean {
  if (sp.isSidechain) return false;
  const k = sp.action.kind;
  if (HIDDEN_KINDS.has(k)) return false;
  if (k === 'user_message' && sp.action.isMeta) return false;
  return true;
}

function clip(text: string, max = SUMMARY_MAX): string {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  return t.slice(0, max) + '…';
}

function leftEllipsis(text: string, max = PATH_MAX): string {
  if (text.length <= max) return text;
  return '…' + text.slice(text.length - (max - 1));
}

function summarize(action: AgentAction): string {
  switch (action.kind) {
    case 'bash': {
      let cmd = action.command ?? '';
      cmd = cmd.replace(/^\s*\$\s*/, '');
      return clip(cmd);
    }
    case 'file_edit':
    case 'file_write':
    case 'file_read':
      return leftEllipsis(action.filePath ?? '');
    case 'grep':
    case 'glob':
      return leftEllipsis(action.pattern ?? '');
    case 'subagent_dispatch':
      return action.agentType?.trim() || 'subagent';
    case 'subagent_return':
      return action.ok ? 'ok' : 'failed';
    case 'mcp_tool_call':
      return `${action.server}.${action.tool}`;
    case 'skill_invoke':
      return action.skillName ?? '';
    case 'web_fetch': {
      try {
        const u = new URL(action.url);
        const seg = u.pathname.split('/').filter(Boolean)[0] ?? '';
        return clip(seg ? `${u.host}/${seg}` : u.host);
      } catch {
        return clip(action.url ?? '');
      }
    }
    case 'web_search':
      return clip(action.query ?? '');
    case 'assistant_text':
    case 'user_message': {
      const txt = (action.text ?? '')
        .replace(/\[Image:\s*source:[^\]]*\]/gi, '[Image]')
        .replace(/\[Image\s*#\d+\]/gi, '[Image]');
      return clip(txt);
    }
    case 'hook_fired':
      return action.hookEvent ?? '';
    case 'todo_update':
      return `${action.todos.length} item${action.todos.length === 1 ? '' : 's'}`;
    default:
      return '';
  }
}

export function deriveLastAction(spans: Span[]): LastAction | null {
  let chosen: Span | null = null;
  for (const sp of spans) {
    if (!isVisible(sp)) continue;
    if (!chosen || sp.timestamp > chosen.timestamp) chosen = sp;
  }
  if (!chosen) return null;
  const meta = KIND_META[chosen.action.kind];
  return {
    kind: chosen.action.kind,
    kindLabel: meta?.label ?? chosen.action.kind.toUpperCase(),
    summary: summarize(chosen.action),
    timestamp: chosen.timestamp,
    spanId: chosen.id,
  };
}
