/**
 * extractFilesFromSpans — pulls file paths from Edit/Write tool spans.
 *
 * Pass B: Edit/Write only. Bash argv parser (rm/mv/touch/cp/mkdir) is
 * deferred to Pass C per the dispatch brief.
 *
 * Returns deduped paths in first-seen chronological order. The caller is
 * responsible for slicing to top-N for card surfaces.
 */

import type { Span } from '../../types/agent';

export function extractFilesFromSpans(spans: Span[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  // Iterate in chronological order (caller usually pre-sorts; we don't
  // re-sort to avoid an extra allocation for the hot path).
  for (const sp of spans) {
    let path: string | undefined;
    if (sp.action.kind === 'file_edit') path = sp.action.filePath;
    else if (sp.action.kind === 'file_write') path = sp.action.filePath;
    if (!path) continue;
    if (seen.has(path)) continue;
    seen.add(path);
    out.push(path);
  }
  return out;
}
