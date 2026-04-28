/**
 * FlowView — animated 4-lane Flow surface.
 *
 * Iter-4 (flow-layout-redesign): the in-canvas <StepInspector> is removed;
 * the unified <Inspector> now mounts in App.tsx's `.right-pane-host` slot
 * and is mode-stable across Flow / Overview. FlowView owns only the
 * canvas + scrub strip + sticky lane-label header.
 *
 *   ┌────────────────────────────────────────────────────┐
 *   │  ScrubMap (full width)                             │
 *   ├────────────────────────────────────────────────────┤
 *   │  flow-canvas-frame                                 │
 *   │   ├─ sticky lane-label header (z=3, AC20)          │
 *   │   └─ FlowCanvas stage                              │
 *   └────────────────────────────────────────────────────┘
 *
 * Iter-2.1 windowed-paint Sev1 fix preserved.
 * Falls back to the baked demo loop when the active session has no frames.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useActiveFrames, useReplayStore } from '../store';
import { buildDemoSpans } from './demoLoop';
import { FlowCanvas } from './FlowCanvas';
import { LaneLabelStrip } from './LaneLabelStrip';
import { MiniTimelineStrip } from './MiniTimelineStrip';
import type { Span } from '../../types/agent';

const FALLBACK_WIDTH = 800;
const FALLBACK_HEIGHT = 480;

export default function FlowView() {
  const realFrames = useActiveFrames();
  const isDemo = realFrames.length === 0;
  const frames = isDemo ? buildDemoSpans() : realFrames;
  const currentFrame = useReplayStore((s) => s.currentFrame);
  const activeSessionId = useReplayStore((s) => s.activeSessionId);
  const setSelection = useReplayStore((s) => s.setSelection);

  // Outer wrap (full width across center column — for ScrubMap).
  const outerRef = useRef<HTMLDivElement | null>(null);
  const [outerW, setOuterW] = useState<number>(FALLBACK_WIDTH);

  // Canvas wrap (just the lane-canvas zone).
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState<{ w: number; h: number }>({
    w: FALLBACK_WIDTH,
    h: FALLBACK_HEIGHT,
  });

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setSize({ w: Math.floor(r.width), h: Math.floor(r.height) });
      }
    }
    const out = outerRef.current;
    if (out) {
      const r2 = out.getBoundingClientRect();
      if (r2.width > 0) setOuterW(Math.floor(r2.width));
    }
  }, []);

  // ResizeObserver — debounced 100 ms (Q-PERF-1) so inspector drag-resize
  // bursts don't trigger per-frame FlowCanvas relayouts.
  useEffect(() => {
    if (typeof ResizeObserver === 'undefined') return;
    const el = wrapRef.current;
    const out = outerRef.current;
    const ros: ResizeObserver[] = [];
    let pendingSize: { w: number; h: number } | null = null;
    let pendingOuter: number | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const flush = () => {
      timer = null;
      if (pendingSize) {
        const { w, h } = pendingSize;
        pendingSize = null;
        setSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
      }
      if (pendingOuter != null) {
        const w = pendingOuter;
        pendingOuter = null;
        setOuterW((prev) => (prev === w ? prev : w));
      }
    };
    const schedule = () => {
      if (timer) return;
      timer = setTimeout(flush, 100);
    };
    if (el) {
      const ro = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const cr = entry.contentRect;
          if (cr.width > 0 && cr.height > 0) {
            pendingSize = { w: Math.floor(cr.width), h: Math.floor(cr.height) };
            schedule();
          }
        }
      });
      ro.observe(el);
      ros.push(ro);
    }
    if (out) {
      const ro = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const w = Math.floor(entry.contentRect.width);
          if (w > 0) {
            pendingOuter = w;
            schedule();
          }
        }
      });
      ro.observe(out);
      ros.push(ro);
    }
    return () => {
      if (timer) clearTimeout(timer);
      ros.forEach((r) => r.disconnect());
    };
  }, []);

  const safeFrame = Math.min(currentFrame, Math.max(0, frames.length - 1));

  const handleSelectSpan = (sp: Span) => {
    if (!activeSessionId) return;
    setSelection({ kind: 'span', sessionId: activeSessionId, spanId: sp.id });
  };

  return (
    <div
      className="flow-view flow-view-iter3"
      data-testid="flow-view"
      data-demo={isDemo}
      ref={outerRef}
    >
      <div className="flow-view-scrubmap" data-testid="flow-view-scrubmap">
        <MiniTimelineStrip
          frames={frames}
          currentFrame={safeFrame}
          width={outerW}
          height={40}
        />
      </div>
      <div className="flow-view-row">
        <section className="flow-canvas-frame" data-testid="flow-canvas-frame">
          <div className="lane-label-strip-sticky">
            <LaneLabelStrip width={size.w} />
          </div>
          <div className="flow-view-canvas-wrap" ref={wrapRef}>
            <FlowCanvas
              frames={frames}
              currentFrame={safeFrame}
              width={size.w}
              height={size.h}
              onSelectSpan={handleSelectSpan}
            />
          </div>
        </section>
      </div>
    </div>
  );
}
