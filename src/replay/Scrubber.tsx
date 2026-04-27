/** Scrubber — wall-clock track + diamond head + bookmark stars. */
import { useRef } from 'react';
import { useReplayStore, useActiveFrames } from './store';

export function Scrubber() {
  const ref = useRef<HTMLDivElement>(null);
  const frames = useActiveFrames();
  const currentFrame = useReplayStore((s) => s.currentFrame);
  const setCurrentFrame = useReplayStore((s) => s.setCurrentFrame);
  const sid = useReplayStore((s) => s.activeSessionId);
  const bookmarks = useReplayStore((s) => (sid ? s.bookmarks.get(sid) ?? [] : []));

  const total = frames.length;
  const pct = total > 1 ? currentFrame / (total - 1) : 0;

  const handle = (e: React.MouseEvent) => {
    const el = ref.current;
    if (!el || total === 0) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, x / rect.width));
    setCurrentFrame(Math.round(ratio * (total - 1)));
  };

  return (
    <div
      ref={ref}
      className="scrubber"
      role="slider"
      aria-valuemin={0}
      aria-valuemax={Math.max(0, total - 1)}
      aria-valuenow={currentFrame}
      onMouseDown={handle}
      onClick={handle}
      data-testid="scrubber"
    >
      <div className="scrubber-track">
        <div className="scrubber-fill" style={{ width: `${pct * 100}%` }} />
        <div className="scrubber-head" style={{ left: `${pct * 100}%` }} />
        {bookmarks.map((b) => (
          <div
            key={b.frame}
            className="scrubber-bookmark"
            style={{ left: `${total > 1 ? (b.frame / (total - 1)) * 100 : 0}%` }}
            title={b.label}
          />
        ))}
      </div>
    </div>
  );
}
