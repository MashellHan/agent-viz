/**
 * FlowView — animated 4-lane Flow surface (iter-3 layout redesign).
 *
 * Iter-3 composition (replaces iter-2 stack):
 *   ┌────────────────────────────────────────────────────┐
 *   │  ScrubMap (full width across center + inspector)   │  ← MOVED to top
 *   ├──────────────────────────────────┬─────────────────┤
 *   │  flow-canvas-frame               │ StepInspector   │
 *   │   ├─ lane labels header (28px)   │   (380px)       │
 *   │   └─ FlowCanvas stage            │                 │
 *   └──────────────────────────────────┴─────────────────┘
 *
 * Iter-2.1 windowed-paint Sev1 fix is preserved (FlowCanvas still caps
 * canvas height via MAX_CANVAS_HEIGHT_PX).
 *
 * Iter-3 swaps:
 *   - <CurrentStepPanel> → <StepInspector>  (titled, kind-tinted, verb-rich)
 *   - <MiniTimelineStrip> placement: bottom-only-under-canvas → top, full
 *     width across center + inspector zones
 *   - <LaneLabelStrip> orphaned above canvas → absorbed as the header row
 *     of `.flow-canvas-frame`
 *
 * Falls back to the baked demo loop when the active session has no frames.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useActiveFrames, useReplayStore } from '../store';
import { buildDemoSpans } from './demoLoop';
import { FlowCanvas } from './FlowCanvas';
import { LaneLabelStrip } from './LaneLabelStrip';
import { MiniTimelineStrip } from './MiniTimelineStrip';
import { StepInspector } from './StepInspector';

const FALLBACK_WIDTH = 800;
const FALLBACK_HEIGHT = 480;

export default function FlowView() {
  const realFrames = useActiveFrames();
  const isDemo = realFrames.length === 0;
  const frames = isDemo ? buildDemoSpans() : realFrames;
  const currentFrame = useReplayStore((s) => s.currentFrame);

  // Outer wrap (full width across center column + inspector — for ScrubMap).
  const outerRef = useRef<HTMLDivElement | null>(null);
  const [outerW, setOuterW] = useState<number>(FALLBACK_WIDTH);

  // Canvas wrap (just the lane-canvas zone, excludes inspector).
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

  useEffect(() => {
    if (typeof ResizeObserver === 'undefined') return;
    const el = wrapRef.current;
    const out = outerRef.current;
    const ros: ResizeObserver[] = [];
    if (el) {
      const ro = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const cr = entry.contentRect;
          if (cr.width > 0 && cr.height > 0) {
            setSize((prev) => {
              const w = Math.floor(cr.width);
              const h = Math.floor(cr.height);
              if (prev.w === w && prev.h === h) return prev;
              return { w, h };
            });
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
          if (w > 0) setOuterW((prev) => (prev === w ? prev : w));
        }
      });
      ro.observe(out);
      ros.push(ro);
    }
    return () => ros.forEach((r) => r.disconnect());
  }, []);

  const safeFrame = Math.min(currentFrame, Math.max(0, frames.length - 1));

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
          <LaneLabelStrip width={size.w} />
          <div className="flow-view-canvas-wrap" ref={wrapRef}>
            <FlowCanvas
              frames={frames}
              currentFrame={safeFrame}
              width={size.w}
              height={size.h}
            />
          </div>
        </section>
        <StepInspector frames={frames} currentFrame={safeFrame} />
      </div>
    </div>
  );
}
