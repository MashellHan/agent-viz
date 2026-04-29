/**
 * Mode hydration / migration helper for `App.tsx` center-mode initializer.
 *
 * Encapsulates the URL-param + localStorage read **and** the silent
 * `swimlane` → `overview` migration shipped with the `swimlane-retire`
 * feature (see `docs/features/swimlane-retire/00-spec.md`). Keeping this
 * pure makes the migration unit-testable without rendering React.
 *
 * Inputs are explicit so tests can drive the resolver without touching
 * `window` / `localStorage`.
 */
import type { CenterMode } from '../ModeTabs';

/** Shape narrowed to just what we read from localStorage. */
export interface ModeStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const MODE_KEY = 'agent-viz.mode';

function coerce(raw: string | null | undefined): CenterMode | null {
  if (raw === 'flow' || raw === 'replay' || raw === 'overview') return raw;
  // Silent migration from the retired swimlane mode.
  if (raw === 'swimlane') return 'overview';
  return null;
}

export interface HydrateModeArgs {
  /** `?mode=…` URL parameter value (or null). */
  urlMode: string | null;
  /** localStorage adapter (or null when unavailable). */
  storage: ModeStorage | null;
}

/**
 * Resolve the initial center-mode at app boot.
 *
 *  1. URL `?mode=` wins (lets QA/screenshot tooling pin a mode).
 *  2. localStorage falls back next.
 *  3. Both branches silently migrate `'swimlane'` → `'overview'`.
 *  4. As a side-effect: when the persisted localStorage value is the legacy
 *     `'swimlane'` string, it is overwritten with `'overview'` so muscle-
 *     memory restarts don't keep tripping the migration each boot
 *     (AC6, swimlane-retire).
 *  5. Default is `'replay'` (the canonical landing surface).
 */
export function hydrateCenterMode({ urlMode, storage }: HydrateModeArgs): CenterMode {
  const fromUrl = coerce(urlMode);
  if (fromUrl) return fromUrl;
  if (storage) {
    const saved = storage.getItem(MODE_KEY);
    const fromStorage = coerce(saved);
    // One-time migration: persist the new value so the swimlane string
    // never re-appears on subsequent boots.
    if (saved === 'swimlane') {
      try {
        storage.setItem(MODE_KEY, 'overview');
      } catch {
        /* quota / disabled — ignore */
      }
    }
    if (fromStorage) return fromStorage;
  }
  return 'replay';
}
