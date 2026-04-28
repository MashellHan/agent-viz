/**
 * perf-monitoring QA — drives the Vite dev bundle (which is what the Tauri
 * shell loads) with a mocked Tauri IPC. Covers the spec's user-visible AC
 * surface: URL gate, ⌘⇧P toggle, phase rows, threshold colors, copy-JSON,
 * theme legibility, and non-interference with the 3-pane shell / React
 * Flow. Tauri-shell screencaps are produced by a sibling shell script when
 * Lead requests a milestone gate.
 */
import { test, expect, type Page } from '@playwright/test';
import * as path from 'node:path';
import * as fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MOCK_INIT = path.resolve(__dirname, '../fixtures/init-mock.js');
const SCREENSHOT_DIR = path.resolve(
  __dirname,
  '../../../docs/features/perf-monitoring/screenshots',
);

if (!fs.existsSync(SCREENSHOT_DIR)) fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

/**
 * Wires up the Tauri IPC mock AND a mock for `get_perf_buffer` so the HUD's
 * 1 s poll returns deterministic Rust-side rows. Also lets the test seed
 * arbitrary TS-side perf events directly into perfStore via window.
 */
async function bootWithMocks(
  page: Page,
  opts: {
    perf?: 'hud' | null;
    rustEvents?: { name: string; duration_ms: number; recorded_at_ms: number }[];
    failGetPerfBuffer?: boolean;
  } = {},
) {
  await page.addInitScript({ path: MOCK_INIT });

  // Layer the perf-buffer mock AFTER init-mock.js installs the base
  // __TAURI_INTERNALS__. We wrap invoke so list_sessions etc. still work.
  await page.addInitScript(
    ({ rustEvents, failGetPerfBuffer }) => {
      const origInvoke = (window as any).__TAURI_INTERNALS__.invoke;
      (window as any).__PERF_RUST_EVENTS__ = rustEvents;
      (window as any).__PERF_RUST_FAIL__ = failGetPerfBuffer;
      (window as any).__TAURI_INTERNALS__.invoke = (cmd: string, args: any) => {
        if (cmd === 'get_perf_buffer') {
          if ((window as any).__PERF_RUST_FAIL__) {
            return Promise.reject(new Error('mock IPC down'));
          }
          return Promise.resolve((window as any).__PERF_RUST_EVENTS__ ?? []);
        }
        return origInvoke(cmd, args);
      };
    },
    { rustEvents: opts.rustEvents ?? [], failGetPerfBuffer: !!opts.failGetPerfBuffer },
  );

  const url = opts.perf === 'hud' ? '/?perf=hud' : '/';
  await page.goto(url);
  await page.waitForLoadState('domcontentloaded');
  // Sidebar header always renders even with empty sessions.
  await page.locator('.left-header').first().waitFor({ state: 'visible' });
}

/**
 * Inject a TS-side perf event by reaching directly into the perfStore via
 * the recordPhase module. This is how we deterministically exercise the
 * threshold-color logic without actually waiting for cold-start variance.
 */
async function pushTsEvent(page: Page, name: string, durationMs: number) {
  await page.evaluate(
    async ({ n, d }) => {
      const m = await import('/src/perf/recordPhase.ts');
      m.recordPhaseDirect(n, d, 'ts');
    },
    { n: name, d: durationMs },
  );
}

test.describe('perf-monitoring · PerfHud', () => {
  test('AC9: HUD is NOT in the tree without ?perf=hud', async ({ page }) => {
    await bootWithMocks(page, { perf: null });
    await expect(page.locator('[data-testid="perf-hud"]')).toHaveCount(0);
  });

  test('AC9 + AC10: ?perf=hud mounts HUD bottom-right and shows phase rows', async ({
    page,
  }) => {
    const now = Date.now();
    await bootWithMocks(page, {
      perf: 'hud',
      rustEvents: [
        { name: 'cold_start.scan_root', duration_ms: 1850, recorded_at_ms: now - 4000 },
        { name: 'cold_start.list_sessions', duration_ms: 6, recorded_at_ms: now - 3500 },
      ],
    });

    const hud = page.locator('[data-testid="perf-hud"]');
    await expect(hud).toBeVisible();

    // Spec/design: bottom-right anchored fixed.
    const box = await hud.boundingBox();
    const viewport = page.viewportSize()!;
    expect(box).not.toBeNull();
    expect(box!.x + box!.width).toBeGreaterThan(viewport.width - 30);
    expect(box!.y + box!.height).toBeGreaterThan(viewport.height - 30);

    // Cold-start rows should appear: list_sessions + first_paint are emitted
    // by App.tsx on mount, plus the rust-side events polled in within 1 s.
    await expect(hud.locator('.perf-hud-phase')).toContainText(['cold_start.list_sessions']);

    // Wait for the 1 s poll to ingest the rust-side rows.
    await page.waitForTimeout(1300);
    const phaseTexts = await hud.locator('.perf-hud-phase').allInnerTexts();
    expect(phaseTexts.some((t) => t.includes('cold_start.scan_root'))).toBe(true);
  });

  test('AC: ⌘⇧P toggles HUD visibility (display:none, not unmount)', async ({ page }) => {
    await bootWithMocks(page, { perf: 'hud' });
    const hud = page.locator('[data-testid="perf-hud"]');
    await expect(hud).toBeVisible();

    // Press ⌘⇧P — Playwright maps Meta on macOS chromium project.
    await page.keyboard.press('Meta+Shift+P');
    // Element should still be present in the DOM but hidden.
    await expect(hud).toHaveCount(1);
    await expect(hud).toBeHidden();

    // Press again to reveal.
    await page.keyboard.press('Meta+Shift+P');
    await expect(hud).toBeVisible();
  });

  test('AC: threshold colors flip green→warn→bad based on budget ratio', async ({ page }) => {
    await bootWithMocks(page, { perf: 'hud' });

    // Budgets in perf-budgets.json:
    //   mode_switch.to_replay   p95=30 ms
    // We push three samples that should each land in a different bucket.
    //   12 ms / 30 = 0.40 → good
    //   25 ms / 30 = 0.83 → ok (default fg, no special class beyond perf-hud-ok)
    //   38 ms / 30 = 1.27 → warn
    //   60 ms / 30 = 2.00 → bad
    await pushTsEvent(page, 'mode_switch.to_replay', 12);
    await pushTsEvent(page, 'mode_switch.to_replay', 38);
    await pushTsEvent(page, 'mode_switch.to_replay', 60);

    const hud = page.locator('[data-testid="perf-hud"]');
    const rows = hud.locator('tbody tr.perf-hud-row');
    await expect(rows).toHaveCount(await rows.count()); // settle

    const msCells = hud.locator('td.perf-hud-ms');
    const classes = await msCells.evaluateAll((els) =>
      els.map((e) => (e as HTMLElement).className),
    );
    // Don't pin the exact ordering — assert presence of all three threshold buckets.
    expect(classes.some((c) => c.includes('perf-hud-good'))).toBe(true);
    expect(classes.some((c) => c.includes('perf-hud-warn'))).toBe(true);
    expect(classes.some((c) => c.includes('perf-hud-bad'))).toBe(true);
  });

  test('AC: unbudgeted phase falls back to neutral', async ({ page }) => {
    await bootWithMocks(page, { perf: 'hud' });
    await pushTsEvent(page, 'cold_start.unknownx', 1234);
    const cls = await page
      .locator('td.perf-hud-ms')
      .filter({ hasText: '1234' })
      .first()
      .getAttribute('class');
    expect(cls).toContain('perf-hud-neutral');
  });

  test('AC12: Copy JSON button writes ring buffer to clipboard', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await bootWithMocks(page, { perf: 'hud' });
    await pushTsEvent(page, 'cold_start.scan_root', 1900);
    await pushTsEvent(page, 'session_switch.ipc', 75);

    const btn = page.locator('.perf-hud-copy');
    await btn.click();
    // Glyph swaps to ✓ for ~1 s.
    await expect(btn).toHaveText('✓');

    const clip = await page.evaluate(() => navigator.clipboard.readText());
    const parsed = JSON.parse(clip);
    expect(Array.isArray(parsed)).toBe(true);
    expect(parsed.some((e: any) => e.name === 'cold_start.scan_root')).toBe(true);
    expect(parsed.some((e: any) => e.name === 'session_switch.ipc')).toBe(true);
  });

  test('IPC failure shows "IPC down" without breaking TS-side display', async ({
    page,
  }) => {
    await bootWithMocks(page, { perf: 'hud', failGetPerfBuffer: true });
    await pushTsEvent(page, 'cold_start.scan_root', 1900);
    // Wait for first poll to fail.
    await page.waitForTimeout(1300);
    const ipcDown = page.locator('.perf-hud-ipcdown');
    await expect(ipcDown).toBeVisible();
    await expect(ipcDown).toHaveText('IPC down');
    // TS rows still render.
    await expect(page.locator('.perf-hud-phase')).toContainText(['cold_start.scan_root']);
  });

  test('Empty buffer renders a ghost "(no events recorded yet)" row', async ({ page }) => {
    // Boot without ?perf=hud first so list_sessions doesn't auto-record. Then
    // we won't be able to push any events, but neither will the App. Use a
    // pristine boot via /?perf=hud&__nopush=1 (no special handling, just
    // shows the natural fallback when the very first poll happens before any
    // App effect lands).
    await bootWithMocks(page, { perf: 'hud' });
    // The App's mount-effect fires `cold_start.first_paint` immediately, so
    // the empty-state happens only for a single tick. Reset the store and
    // re-check.
    await page.evaluate(async () => {
      const m = await import('/src/perf/store.ts');
      m.perfStore.reset();
    });
    await expect(page.locator('.perf-hud-empty')).toBeVisible();
    await expect(page.locator('.perf-hud-empty')).toContainText('no events recorded yet');
  });

  test('HUD does not interfere with 3-pane shell layout', async ({ page }) => {
    await bootWithMocks(page, { perf: 'hud' });
    // The three primary panes from App.tsx remain reachable.
    await expect(page.locator('aside.left-pane')).toBeVisible();
    await expect(page.locator('main.center-pane')).toBeVisible();
    await expect(page.locator('aside.right-pane-host')).toBeVisible();

    // HUD is on top of everything.
    const hud = page.locator('[data-testid="perf-hud"]');
    const z = await hud.evaluate((e) => getComputedStyle(e).zIndex);
    expect(Number(z)).toBeGreaterThanOrEqual(9000);
  });

  test('HUD is legible in light theme too', async ({ page }) => {
    await bootWithMocks(page, { perf: 'hud' });
    // Force light theme via the data-theme attribute the app writes.
    await page.evaluate(() =>
      document.documentElement.setAttribute('data-theme', 'light'),
    );
    await pushTsEvent(page, 'cold_start.scan_root', 1900);
    const fg = await page
      .locator('[data-testid="perf-hud"]')
      .evaluate((e) => getComputedStyle(e).color);
    // Light theme fg is dark (#1b1c1f); rgb(27, 28, 31).
    expect(fg).toMatch(/rgb\(2[0-9], 2[0-9], 3[0-9]\)/);
  });

  // -----------------------------------------------------------------
  // Hero / showcase artifacts. These are not assertions; they exist so
  // the docs folder has fresh visual evidence on every QA run.
  // -----------------------------------------------------------------

  test('SHOWCASE: hero screenshots + recording', async ({ page }) => {
    const now = Date.now();
    await bootWithMocks(page, {
      perf: 'hud',
      rustEvents: [
        { name: 'cold_start.scan_root', duration_ms: 1820, recorded_at_ms: now - 8000 },
        { name: 'cold_start.list_sessions', duration_ms: 7, recorded_at_ms: now - 7000 },
      ],
    });

    // Seed an interesting mix of phases: comfortably-under, near-budget,
    // and over-budget so the screenshot demonstrates threshold colors.
    await pushTsEvent(page, 'session_switch.hydrate', 90);
    await pushTsEvent(page, 'session_switch.ipc', 70);
    await pushTsEvent(page, 'mode_switch.to_replay', 18);
    await pushTsEvent(page, 'mode_switch.to_overview', 24);
    await pushTsEvent(page, 'replay.enter', 95);
    await page.waitForTimeout(1300); // let the rust poll merge in

    // 1) HUD visible, dark theme (default).
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '01-hud-dark-typical.png'),
      fullPage: false,
    });

    // 2) HUD with a deliberate regression to demonstrate red threshold.
    await pushTsEvent(page, 'session_switch.hydrate', 1620); // 1620/250 = 6.5x
    await pushTsEvent(page, 'session_switch.ipc', 1430); // way over 200 budget
    await page.waitForTimeout(150);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '02-hud-regression-flagged.png'),
      fullPage: false,
    });

    // 3) Toggle hidden via ⌘⇧P; HUD should disappear but app remain.
    await page.keyboard.press('Meta+Shift+P');
    await page.waitForTimeout(100);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '03-hud-hidden-via-cmdshiftp.png'),
      fullPage: false,
    });

    // 4) Light theme HUD.
    await page.keyboard.press('Meta+Shift+P'); // re-show
    await page.evaluate(() =>
      document.documentElement.setAttribute('data-theme', 'light'),
    );
    await page.waitForTimeout(100);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '04-hud-light-theme.png'),
      fullPage: false,
    });

    // 5) Mode-switch flow recording — drive ⌘1 → ⌘3 → ⌘1.
    await page.evaluate(() =>
      document.documentElement.setAttribute('data-theme', 'dark'),
    );
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press('Meta+3');
      await page.waitForTimeout(250);
      await page.keyboard.press('Meta+1');
      await page.waitForTimeout(250);
    }
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '05-hud-after-mode-switches.png'),
      fullPage: false,
    });
  });
});
