/**
 * FilesTouchedPanel — collapsible inline panel listing all files touched by
 * the current session (main + sub-agents).
 *
 * Pass C of session-agent-detail iter-1.
 *
 * - Renders one row per unique file path, sorted by lastAt desc.
 * - Op chips rendered next to path (left-ellipsized so basename stays
 *   readable).
 * - Reveal-in-Finder button per row uses Tauri `revealItemInDir` if
 *   available; on failure (clamped permissions, web preview) falls back
 *   to navigator.clipboard.writeText() with a 1.5s "Path copied" toast.
 * - Empty state: "No files touched yet."
 *
 * AC33–AC38.
 */

import { useMemo, useState, useCallback } from 'react';
import type { Span } from '../types/agent';
import { aggregateFilesTouched } from './selectors/aggregateFilesTouched';
import { revealItemInDir } from '@tauri-apps/plugin-opener';

interface Props {
  spans: Span[];
  /** ms epoch — used for relative-time labels. */
  now: number;
}

const TOAST_MS = 1500;

function relTime(now: number, ts: number): string {
  const diffSec = Math.max(0, Math.floor((now - ts) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  return `${diffHr}h ago`;
}

export function FilesTouchedPanel({ spans, now }: Props) {
  const rows = useMemo(() => aggregateFilesTouched(spans), [spans]);
  const [toast, setToast] = useState<string | null>(null);

  const onReveal = useCallback(async (path: string) => {
    try {
      await revealItemInDir(path);
    } catch {
      // Fallback: copy path to clipboard + show toast.
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          await navigator.clipboard.writeText(path);
        }
      } catch {
        /* ignore clipboard failures — user simply gets no action. */
      }
      setToast('Path copied');
      window.setTimeout(() => setToast(null), TOAST_MS);
    }
  }, []);

  return (
    <section
      className="files-touched-panel"
      data-testid="files-touched-panel"
      tabIndex={-1}
      aria-label="Files touched"
    >
      <header className="files-touched-header" data-testid="files-touched-header">
        <span className="files-touched-title t-title">FILES TOUCHED</span>
        <span className="files-touched-count t-meta">({rows.length})</span>
      </header>
      {rows.length === 0 ? (
        <div className="files-touched-empty t-meta" data-testid="files-touched-empty">
          No files touched yet.
        </div>
      ) : (
        <ul className="files-touched-list" role="list">
          {rows.map((r) => (
            <li
              key={r.path}
              className="files-touched-row"
              data-testid="files-touched-row"
              data-path={r.path}
            >
              <span
                className="files-touched-path file-left-ellipsis t-mono-sm"
                title={r.path}
              >
                {r.path}
              </span>
              <span className="files-touched-ops">
                {r.ops.map((op) => (
                  <span
                    key={op}
                    className={`files-touched-op files-touched-op-${op}`}
                    data-testid="files-touched-op"
                  >
                    {op}
                  </span>
                ))}
              </span>
              <span className="files-touched-time t-meta t-secondary">
                {relTime(now, r.lastAt)}
              </span>
              <button
                type="button"
                className="files-touched-reveal"
                data-testid="files-touched-reveal"
                onClick={() => onReveal(r.path)}
                aria-label={`Reveal ${r.path} in Finder`}
              >
                ↗
              </button>
            </li>
          ))}
        </ul>
      )}
      {toast && (
        <div className="files-touched-toast" data-testid="files-touched-toast" role="status">
          {toast}
        </div>
      )}
    </section>
  );
}
