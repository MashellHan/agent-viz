/**
 * Build a per-frame searchable string index. Built once on session load; a
 * search is a string-includes / regex scan over the index, NOT a re-walk of
 * spans.
 */

import type { AgentAction, Span } from '../types/agent';

export function searchableTextForAction(a: AgentAction): string {
  switch (a.kind) {
    case 'user_message':
    case 'assistant_text':
    case 'assistant_thinking':
      return a.text;
    case 'file_read':
    case 'file_edit':
    case 'file_write':
      return [
        a.filePath,
        a.kind === 'file_edit' ? (a.diff ?? '') : '',
        a.kind === 'file_edit' ? (a.oldString ?? '') : '',
        a.kind === 'file_edit' ? (a.newString ?? '') : '',
      ].join(' ');
    case 'bash':
      return [
        a.command ?? '',
        a.description ?? '',
        a.stdout ?? '',
        a.stderr ?? '',
      ].join(' ');
    case 'grep':
      return `${a.pattern} ${a.path ?? ''}`;
    case 'glob':
      return `${a.pattern} ${a.path ?? ''}`;
    case 'todo_update':
      return a.todos.map((t) => `${t.content} ${t.activeForm ?? ''}`).join(' ');
    case 'web_fetch':
      return a.url;
    case 'web_search':
      return a.query;
    case 'mcp_tool_call':
      return [
        a.server,
        a.tool,
        safeJson(a.args),
        safeJson(a.result),
      ].join(' ');
    case 'skill_invoke':
      return `${a.skillName} ${safeJson(a.args)}`;
    case 'subagent_dispatch':
      return `${a.agentType} ${a.prompt}`;
    case 'subagent_return':
      return a.resultPreview ?? '';
    case 'hook_fired':
      return `${a.hookEvent} ${safeJson(a.payload)}`;
    case 'tool_other':
      return `${a.toolName} ${safeJson(a.input)} ${safeJson(a.output)}`;
    case 'unknown':
      return `${a.reason} ${a.rawType}`;
  }
}

function safeJson(v: unknown): string {
  if (v == null) return '';
  try {
    return JSON.stringify(v);
  } catch {
    return String(v);
  }
}

export interface SearchIndex {
  /** Lowercased haystack per frame index. */
  texts: string[];
}

export function buildSearchIndex(frames: Span[]): SearchIndex {
  const texts = frames.map((sp) => searchableTextForAction(sp.action).toLowerCase());
  return { texts };
}

export interface SearchOptions {
  caseSensitive?: boolean;
  regex?: boolean;
}

/** Returns the frame indices matching `query`. Empty query → []. */
export function searchFrames(
  index: SearchIndex,
  frames: Span[],
  query: string,
  opts: SearchOptions = {},
): number[] {
  if (!query) return [];
  if (opts.regex) {
    let re: RegExp;
    try {
      re = new RegExp(query, opts.caseSensitive ? '' : 'i');
    } catch {
      return [];
    }
    const out: number[] = [];
    for (let i = 0; i < frames.length; i++) {
      const hay = opts.caseSensitive
        ? searchableTextForAction(frames[i].action)
        : index.texts[i];
      if (re.test(hay)) out.push(i);
    }
    return out;
  }
  const needle = opts.caseSensitive ? query : query.toLowerCase();
  const out: number[] = [];
  for (let i = 0; i < frames.length; i++) {
    const hay = opts.caseSensitive
      ? searchableTextForAction(frames[i].action)
      : index.texts[i];
    if (hay.includes(needle)) out.push(i);
  }
  return out;
}
