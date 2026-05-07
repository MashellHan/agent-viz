/**
 * RollupRecoveryNotice — 32 px inline notice that appears under the
 * SubAgentRollup chip row when the active filter resolves to 0 cards
 * but the parent has subagents in other buckets.
 *
 * Behavior (per 02-design § Auto-recovery):
 *   - Mount → wait `--motion-standard` (200 ms) → call `onShowAll`.
 *     The implicit timer can be cancelled by the user clicking
 *     "[ Show all ]" (which triggers `onShowAll` immediately).
 *   - aria-live=polite so screen readers announce once.
 *   - prefers-reduced-motion: still 200 ms reset (the layout reflow
 *     is the meaning); CSS clamps the fade to 1 frame.
 */
import { useEffect, useRef } from 'react';

const RECOVERY_DELAY_MS = 200;

export type RollupBucket = 'active' | 'done' | 'failed' | 'stuck' | 'idle';

const COPY: Record<RollupBucket, string> = {
  active: 'No sub-agents are active right now.',
  done: 'No sub-agents are done right now.',
  failed: 'No sub-agents have failed right now.',
  stuck: 'No sub-agents are stuck right now.',
  idle: 'No sub-agents are idle right now.',
};

interface Props {
  bucket: RollupBucket;
  onShowAll: () => void;
}

export function RollupRecoveryNotice({ bucket, onShowAll }: Props) {
  const handlerRef = useRef(onShowAll);
  handlerRef.current = onShowAll;

  useEffect(() => {
    const id = window.setTimeout(() => {
      handlerRef.current();
    }, RECOVERY_DELAY_MS);
    return () => window.clearTimeout(id);
    // Re-arm the timer when the bucket label changes (user clicked a
    // *different* empty bucket within the debounce window — designer
    // explicitly called this out in OPEN-QUESTIONS.md).
  }, [bucket]);

  return (
    <div
      className="rollup-empty-recovery"
      data-testid="rollup-empty-recovery"
      data-bucket={bucket}
      role="status"
      aria-live="polite"
    >
      <span className="rollup-empty-recovery-copy t-meta t-secondary">
        {COPY[bucket]}
      </span>
      <button
        type="button"
        className="rollup-empty-recovery-cta t-micro"
        data-testid="rollup-empty-recovery-cta"
        onClick={onShowAll}
      >
        Show all
      </button>
    </div>
  );
}

export const __TEST_ONLY__ = { RECOVERY_DELAY_MS };
