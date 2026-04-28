/**
 * PerfHud — Layer-2 always-on-top dev overlay.
 *
 * Mounts only when the URL has `?perf=hud` (App.tsx enforces). Subscribes
 * to perfStore for TS-side events. Polls the Rust side via
 * `invoke('get_perf_buffer')` every 1 s and merges into the same view.
 *
 * Visibility is also toggled by ⌘⇧P (parent App handles the keystroke and
 * sets sessionStorage; this component reads that flag). The component
 * hides via display:none rather than unmounting so React state survives.
 *
 * Design tokens are defined inline in `perfHud.css` (NOT pulled from the
 * design system) per Designer §5: the HUD is a deliberately off-system
 * surface signaling "instrument, not chrome".
 */

import { useEffect, useState, useSyncExternalStore } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { perfStore, type PerfEvent } from './store';
import { getBudget } from './budgets';
import { recordPhaseDirect } from './recordPhase';
import './perfHud.css';

const POLL_MS = 1000;
const VISIBLE_ROWS = 10;

interface RustPerfEvent {
  name: string;
  duration_ms: number;
  recorded_at_ms: number;
}

function thresholdClass(durationMs: number, name: string): string {
  const b = getBudget(name);
  if (!b || b.p95_ms <= 0) return 'perf-hud-neutral';
  const r = durationMs / b.p95_ms;
  if (r <= 0.7) return 'perf-hud-good';
  if (r <= 1.0) return 'perf-hud-ok';
  if (r <= 1.5) return 'perf-hud-warn';
  return 'perf-hud-bad';
}

function deltaPct(durationMs: number, name: string): string | null {
  const b = getBudget(name);
  if (!b || b.p95_ms <= 0) return null;
  const pct = ((durationMs - b.p95_ms) / b.p95_ms) * 100;
  const sign = pct >= 0 ? '+' : '';
  return `${sign}${pct.toFixed(0)}%`;
}

function subscribePerf(cb: () => void) {
  return perfStore.subscribe(cb);
}
function getSnapshot() {
  return perfStore.version;
}

export interface PerfHudProps {
  hidden?: boolean;
}

export function PerfHud({ hidden = false }: PerfHudProps) {
  // Track perfStore version so React re-renders on every push.
  useSyncExternalStore(subscribePerf, getSnapshot, getSnapshot);
  const [ipcDown, setIpcDown] = useState(false);
  const [copied, setCopied] = useState(false);

  // Poll Rust side every 1 s, merge into perfStore as 'rust'-source events.
  useEffect(() => {
    let lastSeenRustId = 0;
    let cancelled = false;
    const tick = async () => {
      try {
        const rows = await invoke<RustPerfEvent[]>('get_perf_buffer');
        if (cancelled) return;
        setIpcDown(false);
        // Naive de-dup: rust-side ids are not exposed; use recorded_at_ms +
        // name as a coarse key. Since the Rust ring is also bounded and we
        // poll once per second, duplicates are rare and harmless to skip.
        for (const row of rows) {
          const key = row.recorded_at_ms;
          if (key <= lastSeenRustId) continue;
          recordPhaseDirect(row.name, row.duration_ms, 'rust');
          lastSeenRustId = key;
        }
      } catch {
        if (!cancelled) setIpcDown(true);
      }
    };
    void tick();
    const id = window.setInterval(() => {
      void tick();
    }, POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, []);

  const events = perfStore.latest(VISIBLE_ROWS);
  const total = perfStore.totalCount;

  const onCopy = async () => {
    try {
      const all = perfStore.snapshot();
      await navigator.clipboard.writeText(JSON.stringify(all, null, 2));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1000);
    } catch {
      /* clipboard denied — silent */
    }
  };

  return (
    <section
      role="region"
      aria-label="Performance heads-up display"
      className="perf-hud"
      data-testid="perf-hud"
      style={hidden ? { display: 'none' } : undefined}
    >
      <header className="perf-hud-header">
        <span className="perf-hud-label">PERF</span>
        <span className="perf-hud-sep">·</span>
        <span className="perf-hud-count">{total} events</span>
        <span className="perf-hud-sep">·</span>
        <span className="perf-hud-kbd">⌘⇧P</span>
        {ipcDown && <span className="perf-hud-bad perf-hud-ipcdown">IPC down</span>}
        <span className="perf-hud-spacer" />
        <button
          type="button"
          className="perf-hud-copy"
          aria-label="Copy perf ring buffer to clipboard"
          onClick={onCopy}
          title="Copy ring buffer to clipboard"
        >
          {copied ? '✓' : '⎘'}
        </button>
      </header>
      <table className="perf-hud-table">
        <thead className="perf-hud-sr">
          <tr>
            <th>phase</th>
            <th>ms</th>
            <th>delta</th>
          </tr>
        </thead>
        <tbody>
          {events.length === 0 ? (
            <tr>
              <td colSpan={3} className="perf-hud-empty">
                (no events recorded yet)
              </td>
            </tr>
          ) : (
            events.map((ev) => <PerfHudRow key={ev.id} event={ev} />)
          )}
        </tbody>
      </table>
    </section>
  );
}

function PerfHudRow({ event }: { event: PerfEvent }) {
  const cls = thresholdClass(event.durationMs, event.name);
  const delta = deltaPct(event.durationMs, event.name);
  return (
    <tr className="perf-hud-row" title={`${event.name} — ${event.durationMs.toFixed(2)} ms`}>
      <td className="perf-hud-phase">{event.name}</td>
      <td className={`perf-hud-ms ${cls}`}>{event.durationMs.toFixed(1)}</td>
      <td className={`perf-hud-delta ${delta && delta.startsWith('-') ? 'perf-hud-good' : cls}`}>
        {delta ?? '—'}
      </td>
    </tr>
  );
}
