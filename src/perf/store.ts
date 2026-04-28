/**
 * perf-monitoring Layer-1 store.
 *
 * Bounded ring-buffer of recent PerfEvents plus a tiny subscribe mechanism
 * so PerfHud (and tests) can observe the stream without re-allocating.
 *
 * Capacity is fixed at 256 (spec AC5). Events older than the cap are
 * silently overwritten in place — the buffer never grows, never shrinks.
 *
 * Phase-naming convention (Q-DEV-5, locked): `<surface>.<step>` where
 * `<surface>` ∈ {cold_start, mode_switch, session_switch, replay,
 * hydrate}, and `<step>` is a short snake_case suffix. The full string
 * is capped at 24 chars (Designer's risk note in 02-design.md §2.3).
 */

export type PerfSource = 'ts' | 'rust';

export interface PerfEvent {
  /** Monotonically increasing id assigned at emit time. Stable across UI re-renders. */
  id: number;
  /** Phase name in `<surface>.<step>` form. Capped at 24 chars. */
  name: string;
  /** Wall-clock duration in milliseconds. */
  durationMs: number;
  /** Time the event was recorded (ms since epoch). */
  recordedAt: number;
  /** Origin of the measurement. */
  source: PerfSource;
}

export const PERF_BUFFER_CAPACITY = 256;
export const PERF_PHASE_NAME_MAX = 24;

type Listener = () => void;

/**
 * Truncate a phase name to the locked-down 24-char ceiling. Prefer left-side
 * preservation since the surface prefix is the most informative part.
 * (The HUD also left-truncates visually for table cells; this is a hard cap
 * for the stored data.)
 */
export function clampPhaseName(name: string): string {
  if (name.length <= PERF_PHASE_NAME_MAX) return name;
  return name.slice(0, PERF_PHASE_NAME_MAX);
}

class PerfStore {
  // Pre-allocated slots — once we've pushed CAPACITY events, we re-use the
  // existing object's fields rather than allocating fresh objects. This
  // keeps the hot path zero-alloc after warm-up (spec AC5).
  private slots: PerfEvent[] = [];
  private writeIndex = 0;
  private filled = false;
  private nextId = 1;
  private listeners = new Set<Listener>();
  // Cached snapshot for useSyncExternalStore stability.
  private cachedSnapshot: PerfEvent[] | null = null;
  private cachedVersion = 0;

  /** Total events observed since process start. */
  get totalCount(): number {
    return this.nextId - 1;
  }

  push(name: string, durationMs: number, source: PerfSource = 'ts'): PerfEvent {
    const safeName = clampPhaseName(name);
    const recordedAt = Date.now();
    let slot: PerfEvent;
    if (this.slots.length < PERF_BUFFER_CAPACITY) {
      slot = {
        id: this.nextId++,
        name: safeName,
        durationMs,
        recordedAt,
        source,
      };
      this.slots.push(slot);
      this.writeIndex = this.slots.length % PERF_BUFFER_CAPACITY;
      if (this.slots.length === PERF_BUFFER_CAPACITY) this.filled = true;
    } else {
      slot = this.slots[this.writeIndex];
      slot.id = this.nextId++;
      slot.name = safeName;
      slot.durationMs = durationMs;
      slot.recordedAt = recordedAt;
      slot.source = source;
      this.writeIndex = (this.writeIndex + 1) % PERF_BUFFER_CAPACITY;
    }
    this.cachedSnapshot = null;
    this.cachedVersion++;
    for (const l of this.listeners) l();
    return slot;
  }

  /**
   * Returns a fresh array of events in chronological order (oldest →
   * newest). Cached between writes so React's useSyncExternalStore sees a
   * stable identity.
   */
  snapshot(): PerfEvent[] {
    if (this.cachedSnapshot) return this.cachedSnapshot;
    if (!this.filled) {
      this.cachedSnapshot = this.slots.slice();
    } else {
      const out: PerfEvent[] = new Array(PERF_BUFFER_CAPACITY);
      for (let i = 0; i < PERF_BUFFER_CAPACITY; i++) {
        out[i] = this.slots[(this.writeIndex + i) % PERF_BUFFER_CAPACITY];
      }
      this.cachedSnapshot = out;
    }
    return this.cachedSnapshot;
  }

  /** Most-recent N events, newest first. */
  latest(n: number): PerfEvent[] {
    const snap = this.snapshot();
    if (n >= snap.length) return snap.slice().reverse();
    return snap.slice(snap.length - n).reverse();
  }

  subscribe(cb: Listener): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  /** Test helper. Drops all events; preserves listeners. */
  reset(): void {
    this.slots = [];
    this.writeIndex = 0;
    this.filled = false;
    this.nextId = 1;
    this.cachedSnapshot = null;
    this.cachedVersion++;
    for (const l of this.listeners) l();
  }

  get version(): number {
    return this.cachedVersion;
  }
}

export const perfStore = new PerfStore();
