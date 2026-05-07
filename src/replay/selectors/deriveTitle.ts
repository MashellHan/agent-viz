/**
 * deriveTitle — pure helper resolving a session (or sub-agent) display title.
 *
 * Priority (per 00-spec § Title derivation):
 *   1. First non-meta `user_message` text (trimmed, ≤80 chars, single-line).
 *      Leading "> " quote markers stripped. Multiline collapsed to single line.
 *   2. cwd basename of the session.
 *   3. Short id (first 8 chars after the last "/").
 *
 * Sub-agents reuse the same shape: pass the dispatching `Task`/`Agent`
 * span's `prompt` argv via a minimal Session-shaped wrapper, or call the
 * sibling `deriveSubAgentTitle` (Pass B).
 */

import type { Session, Span } from '../../types/agent';

export type TitleSource = 'user-message' | 'cwd' | 'id';

export interface DerivedTitle {
  title: string;
  source: TitleSource;
}

const MAX_LEN = 80;

function clean(text: string): string {
  // Collapse internal whitespace runs (incl. newlines) to single spaces.
  let t = text.replace(/\s+/g, ' ').trim();
  // Strip leading "> " markdown quote markers.
  while (t.startsWith('> ')) t = t.slice(2).trimStart();
  // Abbreviate Claude Code image markers — the long cache path /
  // numbered placeholder both collapse to a compact "[Image]" token.
  t = t.replace(/\[Image:\s*source:[^\]]*\]/gi, '[Image]');
  t = t.replace(/\[Image\s*#\d+\]/gi, '[Image]');
  return t;
}

function truncate(text: string): string {
  if (text.length <= MAX_LEN) return text;
  return text.slice(0, MAX_LEN) + '…';
}

function basename(path: string): string {
  if (!path) return '';
  const parts = path.split('/').filter(Boolean);
  return parts[parts.length - 1] ?? '';
}

function shortId(id: string): string {
  if (!id) return '';
  const tail = id.split('/').pop() ?? id;
  return tail.slice(0, 8);
}

/**
 * Claude Code injects several system-flavored blobs into the conversation
 * as `user_message` without setting `isMeta`. They make terrible session
 * titles ("<task-notification>…"). Heuristic: starts with a known wrapper
 * tag, or is a tool-result caveat preamble.
 */
const SYSTEM_TAG_RE = /^<(task-notification|system-reminder|command-name|command-message|command-args|user-prompt-submit-hook|local-command-stdout|bash-input|bash-stdout|bash-stderr|ide_selection|ide_opened_file|stdin)\b/i;

function isSystemInjected(text: string): boolean {
  if (SYSTEM_TAG_RE.test(text)) return true;
  // Tool-result caveats: "Caveat: The messages below were generated…"
  if (/^caveat:\s+the messages below were generated/i.test(text)) return true;
  // Empty interrupted markers / API hiccups.
  if (/^\[?request interrupted by user/i.test(text)) return true;
  return false;
}

export function deriveTitle(session: Session, spans: Span[]): DerivedTitle {
  // 1. Latest non-meta, non-sidechain user_message.
  //    Sidechain spans are subagent prompts (Task tool dispatches) — they
  //    are not the user's main thread, so they shouldn't title the session.
  let latestMsg: { ts: number; text: string } | null = null;
  for (const sp of spans) {
    if (sp.action.kind !== 'user_message') continue;
    if (sp.action.isMeta) continue;
    if (sp.isSidechain) continue;
    const cleaned = clean(sp.action.text);
    if (!cleaned) continue;
    // Skip the sidecar `[Image: source: …]` cache marker that Claude Code
    // emits as a separate user span at the same timestamp as the real
    // message. After clean() it collapses to just "[Image]" — useless
    // as a title on its own; the sibling text span carries the prompt.
    if (cleaned === '[Image]') continue;
    // Skip Claude Code system-injected wrappers that arrive as user_message
    // but aren't real user input: <task-notification>, <system-reminder>,
    // <command-name>, <user-prompt-submit-hook>, tool-result caveats, etc.
    if (isSystemInjected(cleaned)) continue;
    if (!latestMsg || sp.timestamp > latestMsg.ts) {
      latestMsg = { ts: sp.timestamp, text: cleaned };
    }
  }
  if (latestMsg) {
    return { title: truncate(latestMsg.text), source: 'user-message' };
  }

  // 2. cwd basename
  const base = basename(session.cwd ?? '');
  if (base) {
    return { title: base, source: 'cwd' };
  }

  // 3. Short id
  return { title: shortId(session.id), source: 'id' };
}
