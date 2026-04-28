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

export function deriveTitle(session: Session, spans: Span[]): DerivedTitle {
  // 1. First non-meta user_message
  let firstMsg: { ts: number; text: string } | null = null;
  for (const sp of spans) {
    if (sp.action.kind !== 'user_message') continue;
    if (sp.action.isMeta) continue;
    const cleaned = clean(sp.action.text);
    if (!cleaned) continue;
    if (!firstMsg || sp.timestamp < firstMsg.ts) {
      firstMsg = { ts: sp.timestamp, text: cleaned };
    }
  }
  if (firstMsg) {
    return { title: truncate(firstMsg.text), source: 'user-message' };
  }

  // 2. cwd basename
  const base = basename(session.cwd ?? '');
  if (base) {
    return { title: base, source: 'cwd' };
  }

  // 3. Short id
  return { title: shortId(session.id), source: 'id' };
}
