/**
 * tests/perf/session-switch.bench.ts — Layer-3 perf guard for the
 * session-switch surface (`session_switch.hydrate`, `session_switch.ipc`).
 *
 * Method: render <App/> with N=10 seeded sessions, force Replay mode (so
 * the hydrate effect actually runs), then programmatically rotate the
 * `selectedId` across all sessions N times. Each rotation triggers the
 * hydrate effect in App.tsx which calls `recordPhase('session_switch.hydrate', ...)`
 * around `getSessionSpans(...)` and emits `session_switch.ipc` directly.
 *
 * We don't dispatch sidebar clicks because the SessionList virtualizer's
 * jsdom geometry is awkward to drive deterministically; instead we set
 * the selection through React state by walking the sidebar's row-render
 * via `userEvent.click` on data-testid='session-row'-like elements. If
 * those test IDs are not present we fall back to dispatching a `keydown`
 * with arrow keys (App handles ↑/↓ navigation in the existing
 * `replay/store.ts` keymap … actually no, sidebar nav is in SessionList).
 *
 * Simpler & more robust: we drive selection by re-mounting App with a
 * different `?session=` URL hint OR by directly invoking
 * `setSelectedId` via a controllable test seam. Since no such seam
 * exists, we use the effect indirectly: switching modes back-and-forth
 * with the seeded ⌘1 doesn't re-fire hydrate. So we explicitly fire
 * `keydown` `ArrowDown` events on the sidebar list element.
 *
 * Actually the cleanest path: SessionList exposes onSelect, the App
 * holds selectedId. We toggle by querying for rendered rows
 * (`[data-session-id]` or `.session-row`) and clicking them.
 */
import { describe, it, vi } from 'vitest';
import { synthesizeCorpus } from '../../scripts/synthesize-corpus';
import { assertWithinBudget } from './_bench-utils';

// All sessions land in the sidebar's "active" tab (lastActivityAt within
// 30 s of now). 2-second spacing keeps 10 sessions inside the window.
const corpus = synthesizeCorpus({
  sessionCount: 10,
  spansPerSession: 30,
  nowMs: Date.now(),
  activitySpacingMs: 2_000,
});

vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn(async (cmd: string, args: { sessionId?: string } = {}) => {
    if (cmd === 'list_sessions') return corpus.sessions;
    if (cmd === 'get_session_spans') {
      const sid = args.sessionId;
      if (sid) return corpus.spansBySession.get(sid) ?? [];
      return [];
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

describe('perf bench: session-switch', () => {
  it('session_switch.hydrate + ipc medians ≤ budget × 1.10', async () => {
    vi.resetModules();
    const { render, act } = await import('@testing-library/react');
    const React = await import('react');
    const { perfStore } = await import('../../src/perf/store');
    const { default: App } = await import('../../src/App');

    const result = render(React.createElement(App));
    // Wait for cold-start + initial hydrate.
    await new Promise((r) => setTimeout(r, 0));
    await new Promise((r) => setTimeout(r, 0));
    await new Promise((r) => setTimeout(r, 0));

    // Find rendered session-row elements. SessionList renders each row
    // with a button whose accessible name includes the session label or id.
    // We grab anything with a data-testid that starts with "session-row-"
    // OR fall back to clickable items in the sidebar.
    const sidebar = result.container.querySelector('aside.left-pane');
    if (!sidebar) throw new Error('Could not locate left-pane sidebar in render');

    // Collect candidate clickable rows. SessionList uses TanStack virtual,
    // and our jsdom setup hard-codes 600x800 row heights so virtualizer
    // mounts everything. Look for any element with role="button" or
    // a data-id attribute matching a session id.
    let rows = Array.from(sidebar.querySelectorAll<HTMLElement>('[data-testid^="session-row"]'));
    if (rows.length === 0) {
      rows = Array.from(sidebar.querySelectorAll<HTMLElement>('[data-session-id]'));
    }
    if (rows.length === 0) {
      // Last-ditch: any focusable button in the sidebar.
      rows = Array.from(sidebar.querySelectorAll<HTMLElement>('button, [role="button"]'));
    }
    if (rows.length < 2) {
      throw new Error(
        `session-switch bench needs ≥ 2 sidebar rows, found ${rows.length}. ` +
          `SessionList markup may have changed; update the row selector.`,
      );
    }

    // Warm-up: click row[1] then row[0] to JIT the hydrate path.
    await act(async () => {
      rows[1].click();
      await new Promise((r) => setTimeout(r, 0));
      rows[0].click();
      await new Promise((r) => setTimeout(r, 0));
    });
    perfStore.reset();

    const N = 5;
    // Click row[i % rows.length] alternating between [1, 0, 2, 0, 3, 0 …]
    // so each hydrate switches AWAY from the cached active session and
    // back to a fresh one (the store's enterReplay short-circuits if you
    // re-select the same session).
    for (let i = 0; i < N; i++) {
      const target = rows[(i + 1) % rows.length];
      await act(async () => {
        target.click();
        await new Promise((r) => setTimeout(r, 0));
        await new Promise((r) => setTimeout(r, 0));
        rows[0].click();
        await new Promise((r) => setTimeout(r, 0));
        await new Promise((r) => setTimeout(r, 0));
      });
    }

    const snap = perfStore.snapshot();
    const hydrate = snap.filter((e) => e.name === 'session_switch.hydrate').map((e) => e.durationMs);
    const ipc = snap.filter((e) => e.name === 'session_switch.ipc').map((e) => e.durationMs);

    if (hydrate.length === 0) {
      throw new Error(
        `No session_switch.hydrate events recorded. ` +
          `Snapshot names: ${snap.map((e) => e.name).join(', ')}`,
      );
    }
    if (ipc.length === 0) {
      throw new Error(
        `No session_switch.ipc events recorded. ` +
          `Snapshot names: ${snap.map((e) => e.name).join(', ')}`,
      );
    }

    assertWithinBudget('session_switch.hydrate', hydrate);
    assertWithinBudget('session_switch.ipc', ipc);

    result.unmount();
  });
});
