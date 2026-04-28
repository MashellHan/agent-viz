/**
 * useFlowCamera — minimal pan-only camera state for FlowCanvas.
 *
 * Per design: no zoom; pan tweens 200ms cubic-out. While a sub-agent band
 * is opening (400ms), `jumpTo` calls are deferred so the user perceives a
 * single coordinated reveal rather than a pan racing the band-open.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

export interface FlowCameraOpts {
  /** Initial pan x (default 0). */
  initialX?: number;
  /** Tween duration in ms (default 200). */
  durationMs?: number;
  /** Defer jumpTo calls during a band-open animation window (ms). */
  deferMs?: number;
}

export function useFlowCamera(opts: FlowCameraOpts = {}) {
  const { initialX = 0, durationMs = 200, deferMs = 400 } = opts;
  const [panX, setPanX] = useState(initialX);
  const fromRef = useRef(initialX);
  const toRef = useRef(initialX);
  const startedAtRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const deferringRef = useRef(false);
  const queuedRef = useRef<number | null>(null);

  const tick = useCallback((now: number) => {
    const startedAt = startedAtRef.current;
    if (startedAt == null) return;
    const t = Math.min(1, (now - startedAt) / durationMs);
    // Cubic ease-out: 1 - (1-t)^3
    const eased = 1 - Math.pow(1 - t, 3);
    const x = fromRef.current + (toRef.current - fromRef.current) * eased;
    setPanX(x);
    if (t < 1) {
      rafRef.current = requestAnimationFrame(tick);
    } else {
      startedAtRef.current = null;
      rafRef.current = null;
    }
  }, [durationMs]);

  const jumpTo = useCallback((x: number) => {
    if (deferringRef.current) {
      queuedRef.current = x;
      return;
    }
    fromRef.current = panX;
    toRef.current = x;
    startedAtRef.current = performance.now();
    if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(tick);
  }, [panX, tick]);

  const reset = useCallback(() => {
    if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    startedAtRef.current = null;
    rafRef.current = null;
    setPanX(initialX);
    fromRef.current = initialX;
    toRef.current = initialX;
  }, [initialX]);

  /** Open a defer window — jumpTo() is queued during the window. */
  const beginDefer = useCallback(() => {
    deferringRef.current = true;
    queuedRef.current = null;
    setTimeout(() => {
      deferringRef.current = false;
      const q = queuedRef.current;
      queuedRef.current = null;
      if (q != null) jumpTo(q);
    }, deferMs);
  }, [deferMs, jumpTo]);

  useEffect(() => {
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return { panX, jumpTo, reset, beginDefer };
}
