/**
 * iter-3 sub-lane real-corpus visual proof.
 *
 * Loads `/tmp/iter3-fixture.json` (produced by the `cargo test --ignored
 * dump_eyeguard_parent_with_subagents` diagnostic) which contains a real
 * Claude Code session that was reconstructed by the iter-3 backend
 * sidechain join — i.e. spans from `<sid>/subagents/agent-*.jsonl` were
 * routed into the parent session.
 *
 * The spec mocks Tauri IPC to return that single session and forces the
 * Swimlane's `liveEdgeMs` to a time when the SubLane should be open, then
 * screenshots the bracketed sub-lane. This is what proves the data plane
 * fix actually surfaces visually on real corpus shape.
 */
import { test, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE_PATH = '/tmp/iter3-fixture.json';
const SHOTS_DIR = path.resolve(
  __dirname,
  '../../docs/features/swimlane-live-view/screenshots',
);

test('iter-3 sub-lane visible on real-corpus session', async ({ page }) => {
  test.skip(!fs.existsSync(FIXTURE_PATH), `missing fixture ${FIXTURE_PATH}`);
  const fixture = JSON.parse(fs.readFileSync(FIXTURE_PATH, 'utf8'));

  // Inject Tauri IPC mock BEFORE the app boots. We want the swimlane to
  // see exactly one session containing the merged sidechain spans.
  await page.addInitScript((data) => {
    const session = data.session;
    const spans = data.spans;
    const liveEdgeMs = data.liveEdgeMs;
    const listeners = new Map();
    // Pin Date.now so SubLane derivation evaluates to "open" against the
    // fixture's last sub-agent dispatch (otherwise wall-clock has moved on
    // and the lane auto-collapses).
    const realNow = Date.now;
    Date.now = () => liveEdgeMs;
    // Performance.now is used by rAF — leave it alone.

    // @ts-expect-error window injection
    window.__TAURI_INTERNALS__ = {
      invoke: async (cmd, args) => {
        if (cmd === 'list_sessions') return [session];
        if (cmd === 'get_session_spans') return spans;
        if (cmd === 'get_recent_spans') return { [session.id]: spans };
        if (cmd === 'rescan') return [1, 1];
        return null;
      },
      transformCallback: (cb) => cb,
    };
    // Tauri event subsystem: provide a no-op listen() that registers in
    // the internal listeners map. We don't need to emit anything — the
    // initial paint is enough for the sub-lane.
    // @ts-expect-error window injection
    window.__TAURI_EVENT_PLUGIN_INTERNALS__ = {
      unregisterListener: () => {},
    };
    const origAddEventListener = window.addEventListener;
    // expose for debugging
    // @ts-expect-error
    window.__ITER3_FIXTURE__ = { session, spans, liveEdgeMs, realNow: realNow() };
  }, fixture);

  await page.goto('/');

  // Sub-lane element should be present and visible.
  const sublane = page.locator('[data-testid="sublane"]').first();
  await expect(sublane).toBeVisible({ timeout: 5000 });
  await expect(sublane).toContainText(/spans/);

  // Save the hero screenshot at the path the brief asks for.
  fs.mkdirSync(SHOTS_DIR, { recursive: true });
  const dest = path.join(SHOTS_DIR, 'iter3-sublane-real-corpus.png');
  await page.screenshot({ path: dest, fullPage: false });
  // eslint-disable-next-line no-console
  console.log('iter3 screenshot →', dest);
});
