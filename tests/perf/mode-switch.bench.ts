/**
 * tests/perf/mode-switch.bench.ts — Layer-3 perf guard for the mode-switch
 * surface (`mode_switch.to_replay`, `mode_switch.to_overview`).
 *
 * Method: render <App/> once with the synthesized corpus, then fire the
 * ⌘1 / ⌘3 keyboard shortcuts N=5 times each. Each `recordPhaseSync` call
 * the App makes around `setCenterMode` lands a perf event in the store;
 * we read the durations back and assert the median is within budget × 1.10.
 *
 * Toggle pattern: ⌘1 → Replay, ⌘3 → Overview, repeat. We measure the time
 * the React re-render takes (including child-tree memoization). Whatever
 * the keystroke handler synchronously runs is what shows up in the budget.
 *
 * Why this matters: mode-switch is the most-frequently exercised cross-
 * surface transition (Designer §0). A 30 ms regression here is keyboard-
 * lag-perceptible.
 */
import { describe, it, vi } from 'vitest';
import { synthesizeCorpus } from '../../scripts/synthesize-corpus';
import { assertWithinBudget } from './_bench-utils';

// Keep the corpus tiny so the per-render cost doesn't dominate the
// keystroke timing we actually care about.
const corpus = synthesizeCorpus({ sessionCount: 5, spansPerSession: 20 });

vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn(async (cmd: string) => {
    if (cmd === 'list_sessions') return corpus.sessions;
    if (cmd === 'get_session_spans') {
      // Return spans for the first session so Replay-mode hydrate has data.
      return corpus.spansBySession.get(corpus.sessions[0].id) ?? [];
    }
    if (cmd === 'get_recent_spans') return {};
    if (cmd === 'get_perf_buffer') return [];
    if (cmd === 'rescan') return [corpus.sessions.length, 0];
    return null;
  }),
}));
vi.mock('@tauri-apps/api/event', () => ({
  listen: vi.fn(async () => () => {}),
}));

function dispatchKey(key: string): void {
  // App.tsx wires keydown on `window`. ⌘ is `metaKey`. Plain '1' / '3' keys
  // route to the mode-switch handlers (ctrl is also accepted by the App).
  window.dispatchEvent(
    new KeyboardEvent('keydown', { key, metaKey: true, bubbles: true, cancelable: true }),
  );
}

describe('perf bench: mode-switch', () => {
  it('mode_switch.to_replay + to_overview medians ≤ budget × 1.10', async () => {
    vi.resetModules();
    const { render, act } = await import('@testing-library/react');
    const React = await import('react');
    const { perfStore } = await import('../../src/perf/store');
    const { default: App } = await import('../../src/App');

    const result = render(React.createElement(App));
    // Wait for cold-start to settle.
    await new Promise((r) => setTimeout(r, 0));
    await new Promise((r) => setTimeout(r, 0));

    // Warm-up: one round of ⌘3 → ⌘1 to JIT the toggle path. Then reset the
    // store so the warm-up samples don't pollute the measurement.
    await act(async () => {
      dispatchKey('3');
      await new Promise((r) => setTimeout(r, 0));
      dispatchKey('1');
      await new Promise((r) => setTimeout(r, 0));
    });
    perfStore.reset();

    // Measured rounds. We alternate ⌘3, ⌘1 so each surface gets N samples.
    const N = 5;
    for (let i = 0; i < N; i++) {
      await act(async () => {
        dispatchKey('3');
        await new Promise((r) => setTimeout(r, 0));
        dispatchKey('1');
        await new Promise((r) => setTimeout(r, 0));
      });
    }

    const snap = perfStore.snapshot();
    const toReplay = snap.filter((e) => e.name === 'mode_switch.to_replay').map((e) => e.durationMs);
    const toOverview = snap
      .filter((e) => e.name === 'mode_switch.to_overview')
      .map((e) => e.durationMs);

    if (toReplay.length === 0) {
      throw new Error('No mode_switch.to_replay events recorded');
    }
    if (toOverview.length === 0) {
      throw new Error('No mode_switch.to_overview events recorded');
    }

    assertWithinBudget('mode_switch.to_replay', toReplay);
    assertWithinBudget('mode_switch.to_overview', toOverview);

    result.unmount();
  });
});
