/**
 * Installs a mock implementation of Tauri's `__TAURI_INTERNALS__` so the
 * Vite dev server can serve the real React bundle and the IPC layer at
 * `src/ipc/sessions.ts` resolves to fixture data.
 *
 * This file is loaded into the page via Playwright's `page.addInitScript`
 * BEFORE any of the app code runs.
 */

import { makeFixture, FIXTURE_IDS } from './sessions';

declare global {
  interface Window {
    __TAURI_INTERNALS__: any;
    __MOCK_FIXTURE__: ReturnType<typeof makeFixture>;
    __MOCK_EMIT__: (event: string, payload?: unknown) => void;
    __MOCK_SET_SESSIONS__: (sessions: any[]) => void;
  }
}

export function installMock() {
  // Anchor "now" in the page so the badges line up regardless of host clock drift.
  const now = Date.now();
  const fixture = makeFixture(now);
  window.__MOCK_FIXTURE__ = fixture;

  // Listener registry so we can simulate `session-updated` / `session-list-changed`
  // pushes at runtime if a test wants to.
  const listeners = new Map<string, Set<(e: any) => void>>();
  let nextHandlerId = 1;
  const handlers = new Map<number, (e: any) => void>();

  window.__MOCK_EMIT__ = (event: string, payload?: unknown) => {
    const set = listeners.get(event);
    if (!set) return;
    for (const cb of set) cb({ event, id: 0, payload });
  };
  window.__MOCK_SET_SESSIONS__ = (sessions: any[]) => {
    fixture.sessions = sessions;
    window.__MOCK_EMIT__('session-list-changed', null);
  };

  window.__TAURI_INTERNALS__ = {
    transformCallback(cb: (e: any) => void, _once = false) {
      const id = nextHandlerId++;
      handlers.set(id, cb);
      return id;
    },
    unregisterCallback(id: number) {
      handlers.delete(id);
    },
    invoke(cmd: string, args: any) {
      switch (cmd) {
        case 'list_sessions':
          return Promise.resolve(fixture.sessions);
        case 'get_session_spans': {
          const sid = args?.sessionId ?? args?.session_id;
          const spans = fixture.spansBySession[sid] ?? [];
          if (typeof args?.since === 'number') {
            return Promise.resolve(spans.filter((s) => s.timestamp >= args.since));
          }
          return Promise.resolve(spans);
        }
        case 'rescan':
          return Promise.resolve([fixture.sessions.length, fixture.sessions.length]);
        case 'plugin:event|listen': {
          // The Tauri JS event API funnels through this command.
          const { event, handler } = args;
          if (!listeners.has(event)) listeners.set(event, new Set());
          // `handler` here is the numeric id returned by transformCallback.
          const cb = handlers.get(handler);
          if (cb) listeners.get(event)!.add(cb);
          // Return a numeric event id; the real API uses it to unlisten.
          return Promise.resolve(handler);
        }
        case 'plugin:event|unlisten': {
          // Best-effort: drop everything (test scope is short).
          listeners.clear();
          return Promise.resolve();
        }
        default:
          // Unknown command — return undefined so the app sees a no-op.
          // eslint-disable-next-line no-console
          console.warn('[mock] unhandled tauri command', cmd, args);
          return Promise.resolve(undefined);
      }
    },
    convertFileSrc(p: string) { return p; },
    metadata: { plugins: {} },
  };
}

export { FIXTURE_IDS };
