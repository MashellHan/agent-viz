/**
 * <QuietBanner> — cockpit-level "no recent activity" affordance (AC25).
 *
 * Spec § 4.7 + design § 7 row 2: when the attached session has been quiet
 * for ≥ 60 s, render a single inline banner above the swimlane:
 *
 *   "Quiet for the last 60 s. Last activity: <KindIcon> <kind> <path> · Xs ago."
 *
 * Tiles continue to render in their last-known state — the banner is the
 * cockpit-level signal, complementing the per-tile `idle (last activity Xs
 * ago)` text.
 */
import { KIND_META } from '../components/KindIcon';
import type { Span } from '../types/agent';

interface Props {
  /** Wall-clock ms when the most-recent agent activity arrived. */
  lastActivityAt: number;
  /** Wall-clock now (drives the relative-time suffix). Tested seam. */
  now: number;
  /** The most-recent materialized span — used to render the
   *  "<kind> <path>" detail. May be null if the cockpit has no spans. */
  lastSpan: Span | null;
}

function fmtRel(ms: number): string {
  const sec = Math.max(0, Math.floor(ms / 1000));
  if (sec < 60) return `${sec}s ago`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ${sec % 60}s ago`;
  const hr = Math.floor(min / 60);
  return `${hr}h ${min % 60}m ago`;
}

function detailPath(span: Span): string {
  const a = span.action;
  switch (a.kind) {
    case 'file_read':
    case 'file_edit':
    case 'file_write':
      return a.filePath;
    case 'glob':
    case 'grep':
      return a.pattern ?? '';
    case 'bash':
      return (a.command ?? '').slice(0, 60);
    default:
      return '';
  }
}

export function QuietBanner({ lastActivityAt, now, lastSpan }: Props) {
  const ageMs = Math.max(0, now - lastActivityAt);
  const ageSec = Math.max(60, Math.floor(ageMs / 1000));
  const kindLabel = lastSpan ? KIND_META[lastSpan.action.kind]?.label ?? lastSpan.action.kind : null;
  const path = lastSpan ? detailPath(lastSpan) : '';

  return (
    <div
      className="live-quiet-banner"
      data-testid="live-quiet-banner"
      role="status"
      aria-live="polite"
    >
      <span className="live-quiet-banner-headline t-meta">
        Quiet for the last {ageSec}s.
      </span>
      {lastSpan && kindLabel && (
        <span className="live-quiet-banner-detail t-meta t-secondary">
          {' '}Last activity: <strong>{kindLabel}</strong>
          {path && (
            <>
              {' '}on <code>{path}</code>
            </>
          )}{' '}
          · {fmtRel(ageMs)}.
        </span>
      )}
    </div>
  );
}
