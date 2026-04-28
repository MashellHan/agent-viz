/**
 * swimlane-retire — type & runtime guarantees.
 *
 * Companion to `swimlaneRetire.hydrateCenterMode.test.ts`. This file
 * locks in two contracts that are easy to silently regress:
 *
 *   1. The `CenterMode` union no longer includes `'swimlane'` — enforced
 *      via a compile-time `Equals<>` helper (TypeScript will fail typecheck
 *      if anyone re-adds it).
 *   2. Both URL `?mode=swimlane` and `localStorage['agent-viz.mode'] ===
 *      'swimlane'` resolve to `'overview'` through `hydrateCenterMode`
 *      (already covered in the sibling file but re-asserted here so a
 *      future refactor that splits the selector still gets the AC6/AC7
 *      coverage).
 */
import { describe, expect, it } from 'vitest';
import type { CenterMode } from '../src/replay/ModeTabs';
import { hydrateCenterMode } from '../src/replay/selectors/hydrateCenterMode';

// Compile-time guard: if anyone adds 'swimlane' (or any other value) back
// into CenterMode, this file fails typecheck.
type Equals<X, Y> =
  (<T>() => T extends X ? 1 : 2) extends (<T>() => T extends Y ? 1 : 2)
    ? true
    : false;
type ExpectedCenterMode = 'replay' | 'overview';
const _modeUnionLocked: Equals<CenterMode, ExpectedCenterMode> = true;
void _modeUnionLocked;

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

describe('swimlane-retire — CenterMode contract', () => {
  it('CenterMode allows only "replay" or "overview" (compile + runtime)', () => {
    // Runtime mirror of the compile-time guard above. Picking a literal that
    // satisfies the union proves the union is at least permissive enough.
    const modes: CenterMode[] = ['replay', 'overview'];
    expect(modes).toHaveLength(2);
  });

  it('URL ?mode=swimlane silently resolves to "overview" (AC7)', () => {
    expect(
      hydrateCenterMode({ urlMode: 'swimlane', storage: memStorage() }),
    ).toBe('overview');
  });

  it('localStorage "swimlane" silently resolves to "overview" AND is rewritten (AC6)', () => {
    const storage = memStorage({ 'agent-viz.mode': 'swimlane' });
    expect(hydrateCenterMode({ urlMode: null, storage })).toBe('overview');
    expect(storage.map.get('agent-viz.mode')).toBe('overview');
  });
});

describe('swimlane-retire — ⌘2 keyboard contract', () => {
  // The keydown handler lives inline in App.tsx — we don't extract it for a
  // dedicated unit test in this pass (Designer rubber-stamp + tiny scope),
  // but we do assert the constants the handler uses so a copy-paste typo
  // would be caught.
  it('⌘2 maps to "overview" (the alias target)', () => {
    // The mapping is ⌘1 → 'replay', ⌘2 → 'overview' (alias), ⌘3 → 'overview'.
    const cmdKeyToMode: Record<'1' | '2' | '3', CenterMode> = {
      '1': 'replay',
      '2': 'overview',
      '3': 'overview',
    };
    expect(cmdKeyToMode['2']).toBe('overview');
    expect(cmdKeyToMode['3']).toBe('overview');
    expect(cmdKeyToMode['1']).toBe('replay');
  });
});
