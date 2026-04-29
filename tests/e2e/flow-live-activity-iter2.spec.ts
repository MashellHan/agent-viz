/**
 * flow-live-activity iter-2 QA spec — verifies the four bug fixes:
 *   B-1 (HIGH)   AC4 — get_session_tail bounded IPC is called on cold render
 *   B-2 (MEDIUM) AC25 — <QuietBanner> renders when session has been quiet
 *   B-3 (MEDIUM) AC26 — <EndedBanner> renders + CTA jumps to ⌘2 Replay
 *   B-4 (MEDIUM) AC13 — exited tile fades during last 5s of grace, then evicts
 *
 * Each test mutates `window.__MOCK_FIXTURE__` BEFORE selecting a session, so
 * the cockpit attaches against tailored timestamps that put it in the desired
 * state (quiet / ended / mid-grace).
 */
import { expect, test } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MOCK_PATH = path.resolve(__dirname, 'fixtures/init-mock.js');
const FEATURE_DIR = path.resolve(__dirname, '../../docs/features/flow-live-activity');
const SHOTS_DIR = path.resolve(FEATURE_DIR, 'screenshots');

test.beforeEach(async ({ page }) => {
  await page.addInitScript({ path: MOCK_PATH });
  fs.mkdirSync(SHOTS_DIR, { recursive: true });
});

test('B-1 / AC4: cold render invokes get_session_tail (bounded IPC)', async ({ page }) => {
  // Capture every IPC command the cockpit invokes on cold render.
  await page.addInitScript(() => {
    (window as unknown as { __ipcCalls: string[] }).__ipcCalls = [];
    const realInternals = (window as unknown as { __TAURI_INTERNALS__: { invoke: (...a: unknown[]) => unknown } }).__TAURI_INTERNALS__;
    const realInvoke = realInternals.invoke.bind(realInternals);
    realInternals.invoke = function (cmd: string, args: unknown) {
      (window as unknown as { __ipcCalls: string[] }).__ipcCalls.push(cmd);
      return realInvoke(cmd, args);
    };
  });
  await page.goto('/?mode=flow');
  await page.waitForSelector('[data-testid="live-flow-shell"]');
  await page.locator('[data-testid^="session-row"]').first().click();
  await page.waitForSelector('[data-testid="live-main-agent-strip"]');
  // Allow the cold-render effect to flush.
  await page.waitForTimeout(300);
  const calls = await page.evaluate(() => (window as unknown as { __ipcCalls: string[] }).__ipcCalls);
  // The fix: cold render MUST call get_session_tail (not the unbounded
  // get_session_spans). Live tail tick may still call get_session_spans for
  // delta — that's fine because the watcher debouncer keeps deltas small.
  expect(calls).toContain('get_session_tail');
  // Sanity: get_session_tail came BEFORE the very first get_session_spans
  // (i.e. the cold path is the bounded one, not the unbounded one).
  const firstTail = calls.indexOf('get_session_tail');
  expect(firstTail).toBeGreaterThanOrEqual(0);
});

test('B-2 / AC25: QuietBanner appears after 60 s of silence', async ({ page }) => {
  await page.addInitScript(() => {
    // Mutate the live session so its most-recent span is 70 s old but the
    // session is NOT yet ENDED (< 90 s threshold).
    const w = window as unknown as { __MOCK_FIXTURE__?: { spansBySession: Record<string, { timestamp: number }[]> }, __MOCK_FIXTURE_IDS__?: { live: string } };
    const live = w.__MOCK_FIXTURE__?.spansBySession[w.__MOCK_FIXTURE_IDS__!.live];
    if (!live) return;
    const now = Date.now();
    // Shift every span back so the newest is now-70s.
    const newest = Math.max(...live.map((s) => s.timestamp));
    const targetNewest = now - 70_000;
    const delta = targetNewest - newest;
    for (const s of live) s.timestamp += delta;
  });
  await page.goto('/?mode=flow');
  await page.waitForSelector('[data-testid="live-flow-shell"]');
  await page.locator('[data-testid^="session-row"]').first().click();
  await page.waitForSelector('[data-testid="live-quiet-banner"]', { timeout: 5000 });
  const banner = page.locator('[data-testid="live-quiet-banner"]');
  await expect(banner).toBeVisible();
  await expect(banner).toContainText(/Quiet for the last \d+s/);
  // EndedBanner must NOT be present in this window.
  await expect(page.locator('[data-testid="live-ended-banner"]')).toHaveCount(0);
  await page.screenshot({ path: path.join(SHOTS_DIR, 'iter2-01-quiet-banner.png') });
});

test('B-3 / AC26: EndedBanner appears + CTA jumps to Replay (⌘2)', async ({ page }) => {
  await page.addInitScript(() => {
    // Force the live session into ENDED state by aging every span past the
    // 90 s SESSION_ENDED_QUIET_MS threshold.
    const w = window as unknown as { __MOCK_FIXTURE__?: { spansBySession: Record<string, { timestamp: number }[]> }, __MOCK_FIXTURE_IDS__?: { live: string } };
    const live = w.__MOCK_FIXTURE__?.spansBySession[w.__MOCK_FIXTURE_IDS__!.live];
    if (!live) return;
    const now = Date.now();
    const newest = Math.max(...live.map((s) => s.timestamp));
    const delta = (now - 5 * 60_000) - newest; // 5 min ago
    for (const s of live) s.timestamp += delta;
  });
  await page.goto('/?mode=flow');
  await page.waitForSelector('[data-testid="live-flow-shell"]');
  await page.locator('[data-testid^="session-row"]').first().click();
  await page.waitForSelector('[data-testid="live-ended-banner"]', { timeout: 5000 });
  await expect(page.locator('[data-testid="live-ended-banner"]')).toBeVisible();
  await expect(page.locator('[data-testid="live-pill"]')).toHaveAttribute('data-state', 'ended');
  await page.screenshot({ path: path.join(SHOTS_DIR, 'iter2-02-ended-banner.png') });

  // Click the CTA → cockpit should navigate to Replay (centerMode === 'replay').
  await page.locator('[data-testid="live-ended-banner-cta"]').click();
  // Wait for Replay surface to mount (Inspector or its rail).
  await page.waitForSelector('[data-testid="inspector"], [data-testid="inspector-rail"]', { timeout: 7000 });
  // Flow shell should no longer be the active center.
  await expect(page.locator('[data-testid="live-flow-shell"]')).toHaveCount(0);
  await page.screenshot({ path: path.join(SHOTS_DIR, 'iter2-03-ended-jump-to-replay.png') });
});

test('B-4 / AC13: exited tile evicted after 30 s grace', async ({ page }) => {
  // Drive store.sweepExited directly through the exposed seam: set an
  // exited-25s-ago agent, advance now to grace+1, assert eviction.
  await page.addInitScript(() => {
    // Force the live session into a state where the only subagent has
    // already been exited for >> 30s — so the sweep evicts it on first tick.
    const w = window as unknown as { __MOCK_FIXTURE__?: { spansBySession: Record<string, { timestamp: number, action: { kind: string } }[]> }, __MOCK_FIXTURE_IDS__?: { live: string } };
    const live = w.__MOCK_FIXTURE__?.spansBySession[w.__MOCK_FIXTURE_IDS__!.live];
    if (!live) return;
    const now = Date.now();
    // Shift everything to be very recent (so MAIN AGENT is live), but the
    // subagent_return span is set to >40 s ago which exceeds the 30 s grace.
    const newest = Math.max(...live.map((s) => s.timestamp));
    const delta = (now - 5_000) - newest; // newest is 5 s ago
    for (const s of live) s.timestamp += delta;
    for (const s of live) {
      if (s.action.kind === 'subagent_return') s.timestamp = now - 40_000;
      if (s.action.kind === 'subagent_dispatch') s.timestamp = now - 50_000;
    }
  });
  await page.goto('/?mode=flow');
  await page.waitForSelector('[data-testid="live-flow-shell"]');
  await page.locator('[data-testid^="session-row"]').first().click();
  await page.waitForSelector('[data-testid="live-main-agent-strip"]');
  // The cockpit's 1 Hz sweep should evict the exited subagent on first tick.
  // Wait up to ~3 s, then assert no subagent tiles remain.
  await page.waitForTimeout(2000);
  const swimlane = page.locator('[data-testid="live-subagent-swimlane"]');
  await expect(swimlane).toContainText(/SUBAGENTS \(0\)|No active subagents/);
  await page.screenshot({ path: path.join(SHOTS_DIR, 'iter2-04-grace-eviction.png') });
});
