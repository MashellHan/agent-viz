/**
 * Tests for the `swimlane-retire` mode-hydration migration. Verifies the
 * AC6 (`localStorage` migration) and AC7 (`?mode=swimlane` URL coercion)
 * acceptance criteria from `docs/features/swimlane-retire/00-spec.md`.
 */
import { describe, expect, it } from 'vitest';
import { hydrateCenterMode } from '../src/replay/selectors/hydrateCenterMode';

function memStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem: (k: string) => (map.has(k) ? (map.get(k) as string) : null),
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
}

describe('hydrateCenterMode — swimlane-retire migration', () => {
  it('URL ?mode=replay → "replay"', () => {
    expect(
      hydrateCenterMode({ urlMode: 'replay', storage: memStorage() }),
    ).toBe('replay');
  });

  it('URL ?mode=overview → "overview"', () => {
    expect(
      hydrateCenterMode({ urlMode: 'overview', storage: memStorage() }),
    ).toBe('overview');
  });

  it('URL ?mode=swimlane silently coerces to "overview" (AC7)', () => {
    expect(
      hydrateCenterMode({ urlMode: 'swimlane', storage: memStorage() }),
    ).toBe('overview');
  });

  it('localStorage "swimlane" hydrates as "overview" AND rewrites the value (AC6)', () => {
    const storage = memStorage({ 'agent-viz.mode': 'swimlane' });
    const mode = hydrateCenterMode({ urlMode: null, storage });
    expect(mode).toBe('overview');
    // Migration is persisted so subsequent boots are clean.
    expect(storage.map.get('agent-viz.mode')).toBe('overview');
  });

  it('localStorage "replay" stays "replay" and is not rewritten', () => {
    const storage = memStorage({ 'agent-viz.mode': 'replay' });
    expect(hydrateCenterMode({ urlMode: null, storage })).toBe('replay');
    expect(storage.map.get('agent-viz.mode')).toBe('replay');
  });

  it('localStorage "overview" stays "overview"', () => {
    const storage = memStorage({ 'agent-viz.mode': 'overview' });
    expect(hydrateCenterMode({ urlMode: null, storage })).toBe('overview');
  });

  it('no URL, no storage value → default "replay"', () => {
    expect(
      hydrateCenterMode({ urlMode: null, storage: memStorage() }),
    ).toBe('replay');
  });

  it('no storage adapter → default "replay"', () => {
    expect(
      hydrateCenterMode({ urlMode: null, storage: null }),
    ).toBe('replay');
  });

  it('garbage URL value falls through to default', () => {
    expect(
      hydrateCenterMode({ urlMode: 'banana', storage: memStorage() }),
    ).toBe('replay');
  });
});
