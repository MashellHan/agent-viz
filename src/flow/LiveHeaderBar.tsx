/**
 * <LiveHeaderBar> — top-right LIVE / Pause / +N-new control cluster.
 *
 * Datadog Live Tail vocabulary (spec § 4.5):
 *   - `LIVE` pulse-dot when actively tailing.
 *   - `PAUSED · T-Xs` when frozen (X = seconds since pause, rAF-driven).
 *   - `+N new` chip appears 200ms-fade-in / 1.6s-hold / 200ms-fade-out on
 *     resume when the queue had pending spans.
 *
 * Spacebar toggle is wired by `<LiveFlowShell>` at the container level so
 * focus on any cockpit child still triggers it (AC9).
 */
import { useEffect, useRef, useState } from 'react';
import { useLiveFlowStore } from './store';

export function LiveHeaderBar({ ended = false }: { ended?: boolean } = {}) {
  const paused = useLiveFlowStore((s) => s.paused);
  const togglePause = useLiveFlowStore((s) => s.togglePause);
  const pausedQueueLen = useLiveFlowStore((s) => s.pausedQueue.length);
  const attached = useLiveFlowStore((s) => s.attachedSessionId);

  // T-Xs ticker — only mutates a ref-held DOM node text, no React re-render
  // (R-DEV-1: avoid re-render storms from second-tick UIs).
  const offsetRef = useRef<HTMLSpanElement>(null);
  const pausedAtRef = useRef<number | null>(null);
  useEffect(() => {
    if (!paused) {
      pausedAtRef.current = null;
      if (offsetRef.current) offsetRef.current.textContent = '';
      return;
    }
    pausedAtRef.current = Date.now();
    let raf = 0;
    const tick = () => {
      if (offsetRef.current && pausedAtRef.current != null) {
        const dt = Math.max(0, Math.floor((Date.now() - pausedAtRef.current) / 1000));
        offsetRef.current.textContent = ` · T-${dt}s`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [paused]);

  // +N new chip — appears with the count of drained spans on resume.
  const [chipCount, setChipCount] = useState(0);
  const lastPausedRef = useRef(paused);
  const lastQueueRef = useRef(pausedQueueLen);
  useEffect(() => {
    if (lastPausedRef.current && !paused && lastQueueRef.current > 0) {
      setChipCount(lastQueueRef.current);
      const t = window.setTimeout(() => setChipCount(0), 2000);
      return () => window.clearTimeout(t);
    }
    lastPausedRef.current = paused;
    lastQueueRef.current = pausedQueueLen;
  }, [paused, pausedQueueLen]);

  if (!attached) return null;

  // AC26 — when the session has ended, the LIVE pill becomes a static
  // "ENDED" pill and the Pause/Resume control hides (nothing to pause).
  if (ended) {
    return (
      <div className="live-header-bar" data-testid="live-header-bar">
        <span
          className="live-pill live-pill-ended"
          data-testid="live-pill"
          data-state="ended"
          aria-live="polite"
        >
          <span className="live-pill-glyph" aria-hidden="true">■</span>
          <span className="live-pill-label">ENDED</span>
        </span>
      </div>
    );
  }

  return (
    <div className="live-header-bar" data-testid="live-header-bar">
      <span
        className={`live-pill live-pill-${paused ? 'paused' : 'tailing'}`}
        data-testid="live-pill"
        data-state={paused ? 'paused' : 'tailing'}
        aria-live="polite"
      >
        <span className="live-pill-glyph" aria-hidden="true">
          {paused ? '▣' : '●'}
        </span>
        <span className="live-pill-label">{paused ? 'PAUSED' : 'LIVE'}</span>
        {paused && <span ref={offsetRef} className="live-pill-offset" />}
      </span>
      <button
        type="button"
        className="live-pause-btn"
        data-testid="live-pause-btn"
        onClick={togglePause}
        aria-label={paused ? 'Resume live tail' : 'Pause live tail'}
      >
        {paused ? 'Resume' : 'Pause'}
      </button>
      {chipCount > 0 && (
        <span
          className="live-newchip"
          data-testid="live-newchip"
          aria-live="polite"
        >
          +{chipCount} new ↩
        </span>
      )}
    </div>
  );
}
