/**
 * SwimlaneToolbar — view switcher, zoom segmented, density toggle, state
 * filter chips, ●LIVE pill. Iter-1 ships the must-haves; the kind-bucket
 * popover and ⌘E elastic-gap toggle are deferred to follow-up.
 */

import { memo } from 'react';
import { useSwimlaneShallow, useSwimlaneStore } from './store';
import type { SessionState } from '../types/agent';
import { ZOOM_PRESETS, type ZoomPreset, pxPerSecForZoom } from './positioning';

const STATES: SessionState[] = ['live', 'idle', 'waiting', 'ended'];

interface SwimlaneToolbarProps {
  /** Plot pixel width — used by the zoom buttons to pick a sensible pxPerSec. */
  plotWidthPx: number;
  /** Counts of each state across the (unfiltered) session list, for chip labels. */
  stateCounts: Record<SessionState, number>;
}

export const SwimlaneToolbar = memo(function SwimlaneToolbar({
  plotWidthPx,
  stateCounts,
}: SwimlaneToolbarProps) {
  const { view, density, scrubAt, pxPerSec, filter, elasticGap } = useSwimlaneShallow((s) => ({
    view: s.view,
    density: s.density,
    scrubAt: s.scrubAt,
    pxPerSec: s.pxPerSec,
    filter: s.filter,
    elasticGap: s.elasticGap,
  }));
  const setView = useSwimlaneStore((s) => s.setView);
  const setDensity = useSwimlaneStore((s) => s.setDensity);
  const setPxPerSec = useSwimlaneStore((s) => s.setPxPerSec);
  const setScrubAt = useSwimlaneStore((s) => s.setScrubAt);
  const toggleFilterState = useSwimlaneStore((s) => s.toggleFilterState);
  const toggleElasticGap = useSwimlaneStore((s) => s.toggleElasticGap);

  // Pick which zoom preset is closest to the current pxPerSec for highlighting.
  const activeZoom: ZoomPreset = (Object.keys(ZOOM_PRESETS) as ZoomPreset[])
    .reduce<ZoomPreset>((best, z) => {
      const d = Math.abs(pxPerSecForZoom(z, plotWidthPx) - pxPerSec);
      const dBest = Math.abs(pxPerSecForZoom(best, plotWidthPx) - pxPerSec);
      return d < dBest ? z : best;
    }, '10m');

  return (
    <div className="swimlane-toolbar" data-testid="swimlane-toolbar">
      <div className="seg" role="tablist" aria-label="View mode">
        <button
          className={`seg-btn ${view === 'swimlane' ? 'seg-active' : ''}`}
          onClick={() => setView('swimlane')}
          role="tab"
          aria-selected={view === 'swimlane'}
        >
          Swimlane
        </button>
        <button
          className={`seg-btn ${view === 'list' ? 'seg-active' : ''}`}
          onClick={() => setView('list')}
          role="tab"
          aria-selected={view === 'list'}
        >
          List
        </button>
      </div>

      <div className="seg" role="group" aria-label="Zoom">
        {(Object.keys(ZOOM_PRESETS) as ZoomPreset[]).map((z) => (
          <button
            key={z}
            className={`seg-btn ${activeZoom === z ? 'seg-active' : ''}`}
            onClick={() => setPxPerSec(pxPerSecForZoom(z, plotWidthPx))}
          >
            {z}
          </button>
        ))}
      </div>

      <div className="seg" role="group" aria-label="Density">
        {(['compact', 'default', 'roomy'] as const).map((d) => (
          <button
            key={d}
            className={`seg-btn ${density === d ? 'seg-active' : ''}`}
            onClick={() => setDensity(d)}
            title={`Density: ${d}`}
          >
            {d[0].toUpperCase()}
          </button>
        ))}
      </div>

      <div className="filter-chips" role="group" aria-label="State filters">
        {STATES.map((st) => {
          const active = filter.states.has(st);
          return (
            <button
              key={st}
              className={`filter-chip ${active ? 'chip-active' : ''}`}
              data-state={st}
              onClick={() => toggleFilterState(st)}
              aria-pressed={active}
            >
              <span className="chip-dot" style={{ background: `var(--state-${st})` }} />
              {st} · {stateCounts[st] ?? 0}
            </button>
          );
        })}
      </div>

      <div className="toolbar-spacer" />

      <button
        className={`elastic-pill ${elasticGap ? 'elastic-pill-on' : ''}`}
        onClick={() => toggleElasticGap()}
        title="Elastic-gap mode (compress > 30s silences)"
        aria-pressed={elasticGap}
      >
        ⇿ Elastic
        <span className="elastic-pill-kbd">⌘E</span>
      </button>

      <button
        className={`live-pill ${scrubAt === 'live' ? 'live-pill-on' : 'live-pill-off'}`}
        onClick={() => setScrubAt('live')}
        title="Snap to live edge (End / L)"
      >
        <span className="live-pill-dot" />
        LIVE
      </button>
    </div>
  );
});
