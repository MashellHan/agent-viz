/** ReplayToolbar — playback + scrubber + speed + view + search + bookmark + live. */
import { Play, Pause, ChevronLeft, ChevronRight, Search, Star } from 'lucide-react';
import { useActiveFrames, useReplayStore } from './store';
import { Scrubber } from './Scrubber';
import { SPEED_PRESETS, type Speed } from './frame';

export function ReplayToolbar() {
  const isPlaying = useReplayStore((s) => s.isPlaying);
  const togglePlay = useReplayStore((s) => s.togglePlay);
  const stepFrame = useReplayStore((s) => s.stepFrame);
  const speed = useReplayStore((s) => s.speed);
  const setSpeed = useReplayStore((s) => s.setSpeed);
  const view = useReplayStore((s) => s.view);
  const setView = useReplayStore((s) => s.setView);
  const openSearch = useReplayStore((s) => s.openSearch);
  const addBookmark = useReplayStore((s) => s.addBookmark);
  const currentFrame = useReplayStore((s) => s.currentFrame);
  const autoFollow = useReplayStore((s) => s.autoFollow);
  const toggleAutoFollow = useReplayStore((s) => s.toggleAutoFollow);
  const frames = useActiveFrames();

  const isLive =
    frames.length > 0 &&
    Date.now() - frames[frames.length - 1].timestamp < 30_000;

  return (
    <div className="replay-toolbar" data-testid="replay-toolbar">
      <div className="rt-group">
        <button
          className="rt-btn"
          onClick={() => stepFrame(-1)}
          aria-label="Step back"
          title="Step back (←)"
        >
          <ChevronLeft size={16} />
        </button>
        <button
          className="rt-btn primary"
          onClick={togglePlay}
          aria-label={isPlaying ? 'Pause' : 'Play'}
          title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
          data-testid="play-pause"
        >
          {isPlaying ? <Pause size={16} /> : <Play size={16} />}
        </button>
        <button
          className="rt-btn"
          onClick={() => stepFrame(1)}
          aria-label="Step forward"
          title="Step forward (→)"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      <Scrubber />

      <div className="speed-pills" role="group" aria-label="Playback speed">
        {SPEED_PRESETS.map((p) => (
          <button
            key={p}
            className={`speed-pill ${speed === p ? 'active' : ''}`}
            onClick={() => setSpeed(p as Speed)}
            data-testid={`speed-${p}`}
          >
            {p}×
          </button>
        ))}
      </div>

      <div className="view-toggle" role="group" aria-label="View mode">
        <button
          className={view === 'flow' ? 'active' : ''}
          onClick={() => setView('flow')}
          data-testid="view-flow"
          title="Flow (F)"
        >
          ⌬ Flow
        </button>
        <button
          className={view === 'timeline' ? 'active' : ''}
          onClick={() => setView('timeline')}
          data-testid="view-timeline"
          title="Timeline (T)"
        >
          ▣ Timeline
        </button>
        <button
          className={view === 'graph' ? 'active' : ''}
          onClick={() => setView('graph')}
          data-testid="view-graph"
          title="Graph (G)"
        >
          ⊡ Graph
        </button>
      </div>

      <button
        className="rt-btn"
        onClick={openSearch}
        aria-label="Search"
        title="Search (/)"
      >
        <Search size={16} />
      </button>
      <button
        className="rt-btn"
        onClick={() => {
          const frame = currentFrame;
          addBookmark(frame, `Frame ${frame + 1}`);
        }}
        aria-label="Bookmark"
        title="Bookmark (B)"
      >
        <Star size={16} />
      </button>

      {isLive && (
        <button
          className={`live-pill ${autoFollow ? 'auto' : ''}`}
          onClick={toggleAutoFollow}
          title="Toggle auto-follow (L)"
          data-testid="live-pill"
        >
          <span className="dot" />
          LIVE — {autoFollow ? 'auto' : 'manual'}
        </button>
      )}
    </div>
  );
}
