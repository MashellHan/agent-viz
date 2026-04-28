/**
 * FlowView — animated 4-lane Flow surface (iter-2). Composes:
 *   <LaneLabelStrip/>  <FlowCanvas/>  <MiniTimelineStrip/>  <CurrentStepPanel/>
 *
 * Iter-2.1: now measures the `.flow-view-canvas-wrap` container with a
 * ResizeObserver and forwards explicit width/height to LaneLabelStrip,
 * FlowCanvas, and MiniTimelineStrip. Previously, all three fell back to
 * their `width=800` defaults, which caused (a) Sev1 — FlowCanvas's
 * height=480 default combined with linear-stack layout requested a
 * gigabyte-scale backing store that WebKit silently dropped, and (b)
 * Sev2-A — LaneLabelStrip's 800px default was narrower than the actual
 * lane region, clipping the rightmost label ("TOOLI…G").
 *
 * Falls back to the baked demo loop when the active session has no frames.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useActiveFrames, useReplayStore } from '../store';
import { buildDemoSpans } from './demoLoop';
import { FlowCanvas } from './FlowCanvas';
import { LaneLabelStrip } from './LaneLabelStrip';
import { MiniTimelineStrip } from './MiniTimelineStrip';
import { CurrentStepPanel } from './CurrentStepPanel';

const FALLBACK_WIDTH = 800;
const FALLBACK_HEIGHT = 480;

export default function FlowView() {
  const realFrames = useActiveFrames();
  const isDemo = realFrames.length === 0;
  const frames = isDemo ? buildDemoSpans() : realFrames;
  const currentFrame = useReplayStore((s) => s.currentFrame);

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState<{ w: number; h: number }>({
    w: FALLBACK_WIDTH,
    h: FALLBACK_HEIGHT,
  });

  // Measure synchronously after layout so first paint already has real dims.
  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      setSize({ w: Math.floor(r.width), h: Math.floor(r.height) });
    }
  }, []);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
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
    return () => ro.disconnect();
  }, []);

  const safeFrame = Math.min(currentFrame, Math.max(0, frames.length - 1));

  return (
    <div className="flow-view" data-testid="flow-view" data-demo={isDemo}>
      <div className="flow-view-stage">
        <LaneLabelStrip width={size.w} />
        <div className="flow-view-canvas-wrap" ref={wrapRef}>
          <FlowCanvas
            frames={frames}
            currentFrame={safeFrame}
            width={size.w}
            height={size.h}
          />
        </div>
        <MiniTimelineStrip frames={frames} currentFrame={safeFrame} width={size.w} />
      </div>
      <CurrentStepPanel frames={frames} currentFrame={safeFrame} />
    </div>
  );
}
