/**
 * MainAgentStrip — 72 px panel summarizing the parent agent's intent.
 *
 * Pass A renders: MAIN AGENT label · status chip (echoing sidebar tab) ·
 * task line (first non-meta user_message, ≤120 chars; em-dash fallback).
 *
 * Pass B will add: spans / files / tokens counters and the
 * "last-tool_use OR last-user_message" recency rule (AC19).
 */
import type { Session, Span } from '../types/agent';
import { deriveSidebarTab, type SidebarTab } from './selectors/deriveSidebarTab';

const TAB_LABEL: Record<SidebarTab, string> = {
  active: 'ACTIVE',
  idle: 'IDLE',
  ended: 'ENDED',
};

const INTENT_MAX = 120;

function deriveTaskLine(spans: Span[]): string {
  // First non-meta user_message in chronological order.
  let chosen: { ts: number; text: string } | null = null;
  for (const sp of spans) {
    if (sp.action.kind !== 'user_message') continue;
    if (sp.action.isMeta) continue;
    const cleaned = sp.action.text.replace(/\s+/g, ' ').trim();
    if (!cleaned) continue;
    if (!chosen || sp.timestamp < chosen.ts) {
      chosen = { ts: sp.timestamp, text: cleaned };
    }
  }
  if (!chosen) return '';
  const t = chosen.text;
  return t.length <= INTENT_MAX ? t : t.slice(0, INTENT_MAX) + '…';
}

function cwdBasename(cwd: string): string {
  if (!cwd) return '';
  const trimmed = cwd.replace(/\/+$/, '');
  const idx = trimmed.lastIndexOf('/');
  return idx >= 0 ? trimmed.slice(idx + 1) : trimmed;
}

interface Props {
  session: Session;
  spans: Span[];
}

export function MainAgentStrip({ session, spans }: Props) {
  const tab = deriveSidebarTab(session);
  // B2 hotpatch: when first user_message is whitespace-only (or absent),
  // fall back to cwd basename rather than rendering an em-dash.
  const taskLine = deriveTaskLine(spans);
  const intent = taskLine || cwdBasename(session.cwd) || '—';

  return (
    <section className="main-agent-strip" data-testid="main-agent-strip">
      <div className="main-agent-strip-row1">
        <span className="main-agent-label t-micro">MAIN AGENT</span>
        <span
          className={`main-agent-status badge badge-${tab}`}
          data-testid="main-agent-status"
          data-tab={tab}
          aria-label={`main agent ${tab}`}
        >
          <span className="t-micro badge-label">{TAB_LABEL[tab]}</span>
        </span>
      </div>
      <div
        className="main-agent-intent t-body"
        data-testid="main-agent-intent"
        title={intent === '—' ? undefined : intent}
      >
        {intent}
      </div>
    </section>
  );
}
