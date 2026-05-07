/**
 * formatRowPreview — Inspector-only per-kind row preview.
 *
 * Produces the line-2 (and feeds line-3 via the existing `metaLine` helper
 * in `src/replay/flow/FlowNodeDom.tsx`) content for the right-side
 * Inspector's `<AgentConversationBody>` `ConvoRow` tool branch.
 *
 * Spec: docs/features/inspector-row-detail/00-spec.md
 * Design: docs/features/inspector-row-detail/02-design.md
 *   - Q-DESIGN-1: kind-aware mono vs sans (kind=path|cmd|kv → mono;
 *     kind=prose → sans)
 *   - Q-DESIGN-2: tool_other priority key list
 *   - Q-DEV-FORMATTER-LOCATION: lives here, not in src/replay/selectors
 *   - Q-DEV-SAFE-STRINGIFY: safeStringify catches throws / circular refs
 *   - Q-DEV-CWD-PROP: sessionCwd threaded as prop (formatter stays pure)
 *   - Q-DEV-VALUE-CAP: 200-char defensive cap (raised from spec's 120)
 *
 * The formatter is INTENTIONALLY decoupled from the Flow `summarizeSpan()`
 * (in FlowNodeDom.tsx) — Flow nodes are 96px wide and benefit from the
 * brief formatter; Inspector rows are full-width and benefit from this one.
 */
import type { AgentAction, Span } from '../../types/agent';

/** Defensive cap on the visible `text`. Designer §Truncation raised the
 *  spec's 120 → 200; CSS ellipsis still trims to the actual column width.
 *  `fullText` retains the un-capped string for the `title=` hover. */
export const VALUE_CAP = 200;

/** Per-kind clip lengths (after whitespace collapse). */
const PROMPT_CLIP = 60;
const RESULT_PREVIEW_CLIP = 80;
const PATH_LEFT_ELLIPSIS = 100;
const JSON_ARGS_CLIP = 60;
const JSON_INPUT_CLIP = 80;
const PATTERN_CLIP = 80;
const TODO_ITEM_CLIP = 40;
const HOOK_PAYLOAD_CLIP = 60;

/** Priority list of "salient input keys" for `tool_other` when `toolName`
 *  is empty. First non-empty scalar wins. Matches 02-design §Q-DESIGN-2. */
const TOOL_OTHER_PRIORITY_KEYS = [
  'command',
  'pattern',
  'query',
  'path',
  'filePath',
  'file_path',
  'url',
  'prompt',
  'description',
  'name',
  'text',
  'content',
];

export type RowPreviewKind = 'path' | 'cmd' | 'prose' | 'kv';

export interface RowPreview {
  /** Render hint: mono for path|cmd|kv, sans for prose. */
  kind: RowPreviewKind;
  /** Visible string, capped at VALUE_CAP chars. */
  text: string;
  /** Full uncapped string for `title=` hover; equals `text` when no cap. */
  fullText: string;
  /** Only set when kind === 'kv' (e.g. "command:"). */
  keyPrefix?: string;
}

/** Pure formatter. `sessionCwd` is optional — when present, file paths are
 *  rendered workspace-relative; absolute paths used otherwise. */
export function formatRowPreview(span: Span, sessionCwd?: string): RowPreview {
  const a = span.action;
  const raw = formatRaw(a, sessionCwd);
  return capPreview(raw);
}

function formatRaw(a: AgentAction, sessionCwd?: string): RowPreview {
  switch (a.kind) {
    case 'bash': {
      const cmd = (a.command ?? '').replace(/^\s*\$\s*/, '');
      const firstLine = cmd.split('\n').map((l) => l.trim()).find((l) => l.length > 0);
      if (firstLine) return prose('cmd', firstLine);
      const desc = (a.description ?? '').trim();
      if (desc) return prose('cmd', desc);
      return prose('cmd', '(empty bash call)');
    }
    case 'file_read': {
      const path = renderPath(a.filePath, sessionCwd);
      const parts: string[] = [];
      if (a.offset != null) parts.push(`offset ${a.offset}`);
      if (a.limit != null) parts.push(`limit ${a.limit}`);
      const text = parts.length > 0 ? `${path} · ${parts.join(' · ')}` : path;
      return {
        kind: 'path',
        text,
        fullText: a.filePath ?? '',
      };
    }
    case 'file_edit': {
      const path = renderPath(a.filePath, sessionCwd);
      const text = a.replaceAll ? `${path} · replaceAll` : path;
      return {
        kind: 'path',
        text,
        fullText: a.filePath ?? '',
      };
    }
    case 'file_write': {
      const path = renderPath(a.filePath, sessionCwd);
      const text =
        a.bytesWritten != null ? `${path} · ${a.bytesWritten} bytes` : path;
      return {
        kind: 'path',
        text,
        fullText: a.filePath ?? '',
      };
    }
    case 'grep':
    case 'glob': {
      const pat = clip((a.pattern ?? '').replace(/\s+/g, ' '), PATTERN_CLIP);
      if (!pat) return prose('cmd', `(empty ${a.kind})`);
      const text = a.path ? `${pat} in ${a.path}` : pat;
      return prose('cmd', text);
    }
    case 'mcp_tool_call': {
      const head = `${a.server}.${a.tool}`;
      const argsStr =
        a.args == null
          ? ''
          : ` · ${safeStringify(a.args).slice(0, JSON_ARGS_CLIP)}`;
      const errStr = a.ok === false ? ' · ERR' : '';
      return prose('cmd', `${head}${argsStr}${errStr}`);
    }
    case 'skill_invoke': {
      const head = a.skillName || 'skill';
      const argsStr =
        a.args == null
          ? ''
          : ` · args: ${safeStringify(a.args).slice(0, JSON_ARGS_CLIP)}`;
      return prose('cmd', `${head}${argsStr}`);
    }
    case 'subagent_dispatch': {
      const at = (a.agentType ?? '').trim();
      const promptCollapsed = (a.prompt ?? '').replace(/\s+/g, ' ').trim();
      if (at && promptCollapsed) {
        return prose('prose', `${at}: ${clip(promptCollapsed, PROMPT_CLIP)}`);
      }
      if (!at && promptCollapsed) {
        return prose('prose', clip(promptCollapsed, VALUE_CAP));
      }
      if (at && !promptCollapsed) {
        return prose('prose', at);
      }
      return prose('prose', '(no agentType, no prompt)');
    }
    case 'subagent_return': {
      const head = a.ok ? 'returned ok' : 'returned failed';
      const rp = (a.resultPreview ?? '').replace(/\s+/g, ' ').trim();
      const text = rp ? `${head} · "${clip(rp, RESULT_PREVIEW_CLIP)}"` : head;
      return prose('prose', text);
    }
    case 'web_fetch': {
      const url = (a.url ?? '').trim();
      try {
        const u = new URL(url);
        const seg = u.pathname.split('/').filter(Boolean)[0] ?? '';
        const text = seg ? `${u.host}/${seg}` : u.host;
        return {
          kind: 'cmd',
          text: a.ok === false ? `${text} · ERR` : text,
          fullText: url,
        };
      } catch {
        return {
          kind: 'cmd',
          text: a.ok === false ? `${url} · ERR` : url,
          fullText: url,
        };
      }
    }
    case 'web_search': {
      const q = (a.query ?? '').replace(/\s+/g, ' ').trim();
      return prose('prose', q || '(empty query)');
    }
    case 'todo_update': {
      const items = a.todos ?? [];
      const n = items.length;
      if (n === 0) return prose('prose', '0 items');
      const first = clip((items[0]?.content ?? '').replace(/\s+/g, ' '), TODO_ITEM_CLIP);
      const second =
        n >= 2
          ? clip((items[1]?.content ?? '').replace(/\s+/g, ' '), TODO_ITEM_CLIP)
          : '';
      const remainder = n - (second ? 2 : 1);
      const tail = [first, second, remainder > 0 ? `+${remainder} more` : '']
        .filter(Boolean)
        .join(', ');
      return prose('prose', `${n} items: ${tail}`);
    }
    case 'hook_fired': {
      const evt = a.hookEvent || 'hook';
      const hasPayload =
        a.payload != null && !(typeof a.payload === 'object' && Object.keys(a.payload as object).length === 0);
      const text = hasPayload
        ? `${evt} · ${safeStringify(a.payload).slice(0, HOOK_PAYLOAD_CLIP)}`
        : evt;
      return prose('cmd', text);
    }
    case 'tool_other': {
      const tn = (a.toolName ?? '').trim();
      if (tn) {
        // AC8: <toolName> · <json args clip>
        const argsStr =
          a.input == null
            ? ''
            : ` · ${safeStringify(a.input).slice(0, JSON_INPUT_CLIP)}`;
        return prose('cmd', `${tn}${argsStr}`);
      }
      // AC7: priority-key list, NEVER literal "tool"
      const input = a.input;
      if (input && typeof input === 'object' && !Array.isArray(input)) {
        const obj = input as Record<string, unknown>;
        const keys = Object.keys(obj);
        if (keys.length === 0) return prose('prose', '(no input)');
        // 1) priority list: first non-empty scalar
        for (const k of TOOL_OTHER_PRIORITY_KEYS) {
          if (k in obj) {
            const v = obj[k];
            if (isRenderableScalar(v) && String(v).length > 0) {
              return kv(k, v);
            }
          }
        }
        // 2) first key with non-empty scalar value
        for (const k of keys) {
          const v = obj[k];
          if (isRenderableScalar(v) && String(v).length > 0) {
            return kv(k, v);
          }
        }
        // 3) last resort: JSON.stringify the whole input
        return prose('cmd', safeStringify(obj).slice(0, JSON_INPUT_CLIP));
      }
      // input is null / array / scalar — last resort
      return prose('cmd', safeStringify(input).slice(0, JSON_INPUT_CLIP));
    }
    case 'unknown': {
      const head = `${a.rawType || 'unknown'} (unparsed)`;
      const reason = (a.reason ?? '').trim();
      const text = reason ? `${head} — ${reason}` : head;
      return prose('prose', text);
    }
    case 'user_message':
    case 'assistant_text':
    case 'assistant_thinking': {
      // The Inspector renders these via a separate branch; this fallback
      // exists for defensive / dispatch-preview reuse.
      const text = (a.text ?? '').replace(/\s+/g, ' ').trim();
      return prose('prose', text || '(empty)');
    }
    default: {
      // Exhaustiveness guard.
      const _exhaustive: never = a;
      void _exhaustive;
      return prose('prose', '(unknown)');
    }
  }
}

function prose(kind: RowPreviewKind, text: string): RowPreview {
  return { kind, text, fullText: text };
}

function kv(key: string, value: unknown): RowPreview {
  // Quote string values for shell-like readability; numbers/booleans bare.
  const valueText = typeof value === 'string' ? `"${value}"` : String(value);
  return {
    kind: 'kv',
    text: valueText,
    fullText: `${key}: ${valueText}`,
    keyPrefix: `${key}:`,
  };
}

function capPreview(p: RowPreview): RowPreview {
  if (p.text.length <= VALUE_CAP) return p;
  return {
    ...p,
    text: p.text.slice(0, VALUE_CAP) + '…',
    // fullText was already set; if it equalled text, keep the un-capped version
    fullText: p.fullText.length >= p.text.length ? p.fullText : p.text,
  };
}

function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  return text.slice(0, max) + '…';
}

function renderPath(filePath: string | undefined, sessionCwd?: string): string {
  const fp = (filePath ?? '').trim();
  if (!fp) return '(no path)';
  let rel = fp;
  if (sessionCwd && fp.startsWith(sessionCwd + '/')) {
    rel = fp.slice(sessionCwd.length + 1);
  } else if (sessionCwd && fp === sessionCwd) {
    rel = '.';
  }
  return leftEllipsis(rel, PATH_LEFT_ELLIPSIS);
}

function leftEllipsis(text: string, max: number): string {
  if (text.length <= max) return text;
  return '…' + text.slice(text.length - (max - 1));
}

function isRenderableScalar(v: unknown): v is string | number | boolean {
  return typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean';
}

/** Q-DEV-SAFE-STRINGIFY: catches throws (circular refs, BigInt, etc.). */
export function safeStringify(value: unknown): string {
  try {
    const seen = new WeakSet();
    return JSON.stringify(value, (_k, v) => {
      if (typeof v === 'bigint') return `${v}n`;
      if (v && typeof v === 'object') {
        if (seen.has(v as object)) return '<unrenderable>';
        seen.add(v as object);
      }
      return v;
    }) ?? '<unrenderable>';
  } catch {
    return '<unrenderable>';
  }
}
