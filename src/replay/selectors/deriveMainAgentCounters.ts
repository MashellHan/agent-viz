/**
 * deriveMainAgentCounters — pure helper that aggregates the four numbers
 * shown in the redesigned MainAgentStrip metadata row:
 *
 *   <spans> spans · <files> files · <tokens> tok · started <relTime>
 *
 * `tokens` collapses input + output + cacheRead + cacheCreate from every
 * span's `tokenUsage`. Files are deduped Edit/Write/file_write paths; we
 * intentionally do not double-count `file_read` (matches the SubAgentCard
 * + extractFilesFromSpans contract — files = files *touched*, not viewed).
 *
 * The relative-time string for `started` is rendered by the component using
 * `relTime(session.startedAt)`; this selector returns the raw timestamp so
 * tests stay deterministic.
 */
import type { Session, Span } from '../../types/agent';

export interface MainAgentCounters {
  spans: number;
  files: number;
  tokens: number;
  startedAt: number;
}

export function deriveMainAgentCounters(
  session: Session,
  spans: Span[],
): MainAgentCounters {
  let tokens = 0;
  const fileSet = new Set<string>();
  for (const sp of spans) {
    const tu = sp.tokenUsage;
    if (tu) {
      tokens += tu.input + tu.output + tu.cacheRead + tu.cacheCreate;
    }
    const k = sp.action.kind;
    if (k === 'file_edit' || k === 'file_write') {
      // `file_read` deliberately excluded — see header comment.
      const path = sp.action.filePath;
      if (path) fileSet.add(path);
    }
  }
  return {
    spans: spans.length,
    files: fileSet.size,
    tokens,
    startedAt: session.startedAt,
  };
}

/**
 * formatTokens — compact "12.4k" / "1.2m" presentation. < 1000 tokens
 * shows the raw integer to preserve trust in tiny sessions.
 */
export function formatTokens(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return '0';
  if (n < 1_000) return String(n);
  if (n < 1_000_000) {
    const k = n / 1_000;
    // 1 decimal when < 10k; otherwise round (12.4k vs 124k).
    return k < 10 ? `${k.toFixed(1)}k` : `${Math.round(k)}k`;
  }
  const m = n / 1_000_000;
  return m < 10 ? `${m.toFixed(1)}m` : `${Math.round(m)}m`;
}
